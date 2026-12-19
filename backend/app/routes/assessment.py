"""
Assessment & Teach-Back HTTP Routes (`backend.app.routes.assessment`)
=====================================================================

Overview
--------
Exposes the six core REST endpoints for the **What Got Lost?** AI teach-back
evaluation pipeline:

- `GET /api/topics`: Lists curated seed topics (`topic_id`, `topic_name`,
  `level`, `concept_count`).
- `GET /api/topics/{topic_id}`: Returns the full `ReferenceModel` rubric for a
  seed topic.
- `POST /api/topics/custom`: Generates an AI `ReferenceModel` for a custom study
  topic via Gemini structured output.
- `POST /api/evaluate`: Evaluates a learner's text and/or audio teach-back
  explanation (`multipart/form-data`) and returns `EvaluationResponse`.
- `POST /api/diagnose-followup`: Evaluates a learner's text and/or audio answer
  to a diagnostic probe (`multipart/form-data`) and returns
  `FollowUpEvaluationResponse`.
- `POST /api/compare`: Deterministically compares initial vs. revised
  `ConceptEvaluation` lists in Python and synthesizes `overall_feedback` via
  Gemini, returning `ComparisonResponse`.

Error Semantics (No Fake Fallbacks)
-----------------------------------
- `400 Bad Request`: Empty student input, empty `topic_name` / `topic_id`,
  invalid `custom_reference_json`, invalid `previous_status`, or unknown
  `concept_id`.
- `404 Not Found`: Unknown seed `topic_id` when no `custom_reference_json` is
  supplied.
- `502 Bad Gateway` / `503 Service Unavailable`: Missing/placeholder
  `GEMINI_API_KEY` (`503`), upstream rate-limit/outage (`503`), or Gemini API /
  structured-output validation failure (`502`). Never fabricates mock AI data.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool

from ..data.seed_topics import get_seed_topic, list_seed_topics
from ..logging_utils import log_call
from ..schemas.assessment import (
    CompareRequest,
    ComparisonResponse,
    CustomTopicRequest,
    EvaluationResponse,
    FollowUpEvaluationResponse,
    ReferenceModel,
    TopicSummary,
)
from ..services.gemini_service import (
    GeminiNotConfiguredError,
    GeminiUpstreamError,
    InvalidAssessmentInputError,
    compare_explanations,
    evaluate_explanation,
    evaluate_followup,
    generate_reference_model,
)

router = APIRouter(tags=["assessment"])


@log_call
def _resolve_reference_model(
    topic_id: str,
    custom_reference_json: Optional[str] = None,
) -> ReferenceModel:
    """Resolve a `ReferenceModel` from `custom_reference_json` or curated seed topics.

    Raises HTTP 400 for empty `topic_id` or invalid `custom_reference_json`, and
    HTTP 404 when `topic_id` is not found among curated seed topics.
    """
    cleaned_topic_id = (topic_id or "").strip()
    if not cleaned_topic_id and not (custom_reference_json and custom_reference_json.strip()):
        raise HTTPException(status_code=400, detail="topic_id must not be empty.")

    if custom_reference_json and custom_reference_json.strip():
        try:
            custom_model = ReferenceModel.model_validate_json(custom_reference_json)
            return custom_model
        except ValidationError as val_err:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid custom_reference_json payload: {val_err}",
            ) from val_err

    seed_model = get_seed_topic(cleaned_topic_id)
    if seed_model is None:
        raise HTTPException(
            status_code=404,
            detail=(
                f"Unknown seed topic '{cleaned_topic_id}'. "
                "Call GET /api/topics for seed IDs or supply custom_reference_json."
            ),
        )
    return seed_model


@log_call
async def _read_optional_upload(
    audio_file: Optional[UploadFile],
) -> tuple[Optional[bytes], Optional[str]]:
    """Read raw audio bytes and MIME type from an optional FastAPI `UploadFile`."""
    if audio_file is None:
        return None, None
    raw_bytes = await audio_file.read()
    if not raw_bytes:
        return None, audio_file.content_type
    return raw_bytes, audio_file.content_type


def _raise_http_for_service_error(err: Exception) -> None:
    """Translate domain/service exceptions into clean FastAPI `HTTPException` responses."""
    if isinstance(err, InvalidAssessmentInputError):
        raise HTTPException(status_code=400, detail=str(err)) from err
    if isinstance(err, GeminiNotConfiguredError):
        raise HTTPException(status_code=503, detail=str(err)) from err
    if isinstance(err, GeminiUpstreamError):
        raise HTTPException(status_code=err.status_code, detail=str(err)) from err
    raise HTTPException(
        status_code=502,
        detail=f"Unexpected assessment pipeline failure: {err}",
    ) from err


@router.get(
    "/topics",
    response_model=list[TopicSummary],
    summary="List available curated seed topics",
)
@log_call
async def get_topics() -> list[TopicSummary]:
    """Return lightweight metadata (id, name, level, concept_count) for all seed topics."""
    return list_seed_topics()


@router.get(
    "/topics/{topic_id}",
    response_model=ReferenceModel,
    summary="Get full ReferenceModel rubric for a seed topic",
)
@log_call
async def get_topic_by_id(topic_id: str) -> ReferenceModel:
    """Return the full curated `ReferenceModel` for `topic_id`, or HTTP 404 if not found."""
    return _resolve_reference_model(topic_id=topic_id)


@router.post(
    "/topics/custom",
    response_model=ReferenceModel,
    summary="Generate a ReferenceModel for a custom study topic via Gemini",
)
@log_call
async def create_custom_topic(payload: CustomTopicRequest) -> ReferenceModel:
    """Generate and return an AI-constructed `ReferenceModel` for a custom topic."""
    if not payload.topic_name or not payload.topic_name.strip():
        raise HTTPException(status_code=400, detail="topic_name must not be empty.")

    try:
        return await run_in_threadpool(
            generate_reference_model,
            payload.topic_name,
            payload.level,
        )
    except Exception as err:
        _raise_http_for_service_error(err)
        raise  # pragma: no cover


@router.post(
    "/evaluate",
    response_model=EvaluationResponse,
    summary="Evaluate a learner's text and/or audio teach-back explanation",
)
@log_call
async def post_evaluate_explanation(
    topic_id: str = Form(..., description="Seed topic ID or custom topic_id."),
    text_input: Optional[str] = Form(
        default=None,
        description="Optional text explanation submitted by the learner.",
    ),
    audio_file: Optional[UploadFile] = File(
        default=None,
        description="Optional voice explanation audio clip (webm, wav, mp3, ogg, m4a).",
    ),
    custom_reference_json: Optional[str] = Form(
        default=None,
        description="Optional serialized ReferenceModel JSON when evaluating a custom topic.",
    ),
) -> EvaluationResponse:
    """Evaluate a multimodal or text explanation against the topic's ReferenceModel."""
    reference = _resolve_reference_model(
        topic_id=topic_id,
        custom_reference_json=custom_reference_json,
    )
    audio_bytes, audio_mime = await _read_optional_upload(audio_file)

    cleaned_text = text_input.strip() if text_input else ""
    if not cleaned_text and not audio_bytes:
        raise HTTPException(
            status_code=400,
            detail="Empty explanation input: provide non-empty text_input or a non-empty audio_file.",
        )

    try:
        return await run_in_threadpool(
            evaluate_explanation,
            reference,
            cleaned_text or None,
            audio_bytes,
            audio_mime,
        )
    except Exception as err:
        _raise_http_for_service_error(err)
        raise  # pragma: no cover


@router.post(
    "/diagnose-followup",
    response_model=FollowUpEvaluationResponse,
    summary="Evaluate a learner's text and/or audio answer to a diagnostic probe",
)
@log_call
async def post_diagnose_followup(
    topic_id: str = Form(..., description="Seed topic ID or custom topic_id."),
    concept_id: str = Form(..., description="Target concept ID being probed."),
    question: str = Form(..., description="Diagnostic question posed to the learner."),
    previous_status: str = Form(
        ...,
        description="ConceptStatus prior to this diagnostic follow-up.",
    ),
    text_input: Optional[str] = Form(
        default=None,
        description="Optional text answer to the diagnostic question.",
    ),
    audio_file: Optional[UploadFile] = File(
        default=None,
        description="Optional voice answer audio clip.",
    ),
    custom_reference_json: Optional[str] = Form(
        default=None,
        description="Optional serialized ReferenceModel JSON when evaluating a custom topic.",
    ),
) -> FollowUpEvaluationResponse:
    """Evaluate a targeted diagnostic follow-up answer and return updated ConceptStatus."""
    reference = _resolve_reference_model(
        topic_id=topic_id,
        custom_reference_json=custom_reference_json,
    )
    audio_bytes, audio_mime = await _read_optional_upload(audio_file)

    cleaned_text = text_input.strip() if text_input else ""
    if not cleaned_text and not audio_bytes:
        raise HTTPException(
            status_code=400,
            detail="Empty follow-up input: provide non-empty text_input or a non-empty audio_file.",
        )
    if not question or not question.strip():
        raise HTTPException(
            status_code=400,
            detail="Diagnostic question must not be empty.",
        )

    try:
        return await run_in_threadpool(
            evaluate_followup,
            reference,
            concept_id,
            question,
            previous_status,
            cleaned_text or None,
            audio_bytes,
            audio_mime,
        )
    except Exception as err:
        _raise_http_for_service_error(err)
        raise  # pragma: no cover


@router.post(
    "/compare",
    response_model=ComparisonResponse,
    summary="Deterministically compare initial and revised concept evaluations",
)
@log_call
async def post_compare_explanations(payload: CompareRequest) -> ComparisonResponse:
    """Compute deterministic status diffs in Python and synthesize `overall_feedback` via Gemini."""
    if not payload.initial_evaluations or not payload.revised_evaluations:
        raise HTTPException(
            status_code=400,
            detail="Both initial_evaluations and revised_evaluations must be non-empty lists.",
        )

    reference = _resolve_reference_model(
        topic_id=payload.topic_id,
        custom_reference_json=payload.custom_reference_json,
    )

    try:
        return await run_in_threadpool(
            compare_explanations,
            reference,
            payload.initial_evaluations,
            payload.revised_evaluations,
            payload.initial_transcript,
            payload.revised_transcript,
        )
    except Exception as err:
        _raise_http_for_service_error(err)
        raise  # pragma: no cover
