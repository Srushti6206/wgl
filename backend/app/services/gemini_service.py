"""
Gemini Interactions API Service (`backend.app.services.gemini_service`)
=======================================================================

Overview
--------
Encapsulates all Google GenAI SDK (`google-genai >= 3.8.0`) calls for the
**What Got Lost?** teach-back evaluation pipeline using `client.interactions.create`
and Pydantic JSON Schema constrained decoding. Reads `GEMINI_MODEL` and
`GEMINI_API_KEY` from centralized configuration (`backend.app.config`) and
records every request/response via `log_genai_call` (`backend.app.logging_utils`)
with inline audio base64 data stripped and API keys completely excluded.

Implemented Pipeline Operations
-------------------------------
1. `generate_reference_model(topic_name, level)`:
   Generates a structured `ReferenceModel` rubric for custom user-entered topics.
2. `evaluate_explanation(reference, text_input, audio_bytes, audio_mime_type)`:
   Evaluates text and/or raw audio teach-back explanations across English,
   Hinglish, Hindi, Marathi, and code-switched speech with strict `evidence_quote`
   grounding and `<student_input>` prompt-injection isolation.
3. `evaluate_followup(reference, concept_id, question, previous_status, answer_text, audio_bytes, audio_mime_type)`:
   Evaluates a targeted Socratic diagnostic response, transitioning `updated_status`
   to `"recovered"` whenever conceptual understanding is demonstrated—even in
   informal language without formal terminology.
4. `compare_explanations(reference, initial_evals, revised_evals)`:
   Computes per-concept transitions and aggregate recovery counts **deterministically
   in Python** (`comparison.py`), invoking Gemini strictly for the supportive
   `overall_feedback` narrative.
"""

from __future__ import annotations

import base64
from typing import Any, Optional, TypeVar

from google import genai
from google.genai import errors as genai_errors
from pydantic import BaseModel, ValidationError

from ..config import (
    DEFAULT_ACADEMIC_LEVEL,
    DEFAULT_AUDIO_MIME_TYPE,
    MAX_AUDIO_UPLOAD_BYTES,
    SUPPORTED_AUDIO_MIME_TYPES,
    get_settings,
    is_gemini_key_configured,
)
from ..logging_utils import log_call, log_genai_call
from ..schemas.assessment import (
    ComparisonFeedbackOnlySchema,
    ComparisonResponse,
    ConceptEvaluation,
    ConceptStatus,
    EvaluationResponse,
    FollowUpEvaluationResponse,
    ReferenceConcept,
    ReferenceModel,
)
from .comparison import compute_deterministic_comparison
from .prompts import (
    build_comparison_feedback_prompts,
    build_evaluation_prompts,
    build_followup_prompts,
    build_reference_generation_prompts,
)

SchemaT = TypeVar("SchemaT", bound=BaseModel)


class AssessmentError(Exception):
    """Base domain exception for assessment pipeline errors."""


class InvalidAssessmentInputError(AssessmentError):
    """Raised when caller input fails validation (maps to HTTP 400)."""


class GeminiNotConfiguredError(AssessmentError):
    """Raised when GEMINI_API_KEY is missing or still a placeholder (maps to HTTP 503)."""


class GeminiUpstreamError(AssessmentError):
    """Raised when the Gemini Interactions API fails or returns unparseable output (maps to HTTP 502/503)."""

    def __init__(self, message: str, *, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


@log_call
def normalize_audio_mime_type(mime_type: Optional[str]) -> str:
    """Normalize browser/client audio MIME headers (e.g. `audio/webm;codecs=opus` -> `audio/webm`)."""
    if not mime_type or not mime_type.strip():
        return DEFAULT_AUDIO_MIME_TYPE

    raw = mime_type.strip().lower()
    base_mime = raw.split(";", 1)[0].strip()

    if base_mime == "audio/x-wav":
        return "audio/wav"
    if base_mime == "audio/mp4":
        return "audio/m4a"
    if base_mime == "audio/l16":
        return raw if ";rate=" in raw else "audio/l16;rate=16000"
    if base_mime not in SUPPORTED_AUDIO_MIME_TYPES:
        raise InvalidAssessmentInputError(
            f"Unsupported audio MIME type '{mime_type}'. Supported formats include wav, mp3, webm, ogg, m4a, flac, aac, opus."
        )
    return base_mime


@log_call
def _build_multimodal_input(
    user_prompt: str,
    audio_bytes: Optional[bytes],
    audio_mime_type: Optional[str],
) -> Any:
    """Construct an Interactions API `input` payload for text-only or text+audio submissions."""
    if not audio_bytes:
        return user_prompt

    if len(audio_bytes) > MAX_AUDIO_UPLOAD_BYTES:
        raise InvalidAssessmentInputError(
            f"Audio file size ({len(audio_bytes)} bytes) exceeds the {MAX_AUDIO_UPLOAD_BYTES}-byte inline limit."
        )

    normalized_mime = normalize_audio_mime_type(audio_mime_type)
    encoded_audio = base64.b64encode(audio_bytes).decode("utf-8")
    return [
        {"type": "text", "text": user_prompt},
        {
            "type": "audio",
            "data": encoded_audio,
            "mime_type": normalized_mime,
        },
    ]


@log_call
def _invoke_structured_gemini(
    *,
    system_instruction: str,
    input_payload: Any,
    schema_model: type[SchemaT],
) -> SchemaT:
    """Execute a single `client.interactions.create` call with Pydantic structured JSON validation.

    Logs full request/response parameters safely via `log_genai_call` (stripping inline
    audio data and redacting secrets) and raises explicit `GeminiNotConfiguredError` or
    `GeminiUpstreamError` without ever fabricating fallback AI responses.
    """
    settings = get_settings()
    if not is_gemini_key_configured(settings):
        raise GeminiNotConfiguredError(
            "GEMINI_API_KEY is missing or set to a placeholder in backend/.env. "
            "Configure a valid Gemini API key to run live AI evaluations."
        )

    target_model = settings.gemini_model
    response_format_config: dict[str, Any] = {
        "type": "text",
        "mime_type": "application/json",
        "schema": schema_model.model_json_schema(),
    }
    logged_config = {
        "system_instruction": system_instruction,
        "response_format": response_format_config,
    }

    client = genai.Client(api_key=settings.gemini_api_key.get_secret_value())

    try:
        interaction = client.interactions.create(
            model=target_model,
            system_instruction=system_instruction,
            input=input_payload,
            response_format=response_format_config,
        )
        raw_output_text = (interaction.output_text or "").strip()

        log_genai_call(
            model=target_model,
            prompt=input_payload,
            config=logged_config,
            output=raw_output_text,
        )

        if not raw_output_text:
            raise GeminiUpstreamError(
                f"Gemini model '{target_model}' returned an empty output_text.",
                status_code=502,
            )

        return schema_model.model_validate_json(raw_output_text)

    except GeminiUpstreamError:
        raise
    except genai_errors.APIError as api_err:
        upstream_code = getattr(api_err, "code", None)
        error_detail = f"Gemini API error (code={upstream_code}, model={target_model}): {api_err}"
        log_genai_call(
            model=target_model,
            prompt=input_payload,
            config=logged_config,
            output=None,
            error=error_detail,
        )
        mapped_http_status = 503 if upstream_code in (429, 500, 503, 504) else 502
        raise GeminiUpstreamError(error_detail, status_code=mapped_http_status) from api_err
    except ValidationError as val_err:
        error_detail = (
            f"Gemini output failed Pydantic validation for {schema_model.__name__}: {val_err}"
        )
        log_genai_call(
            model=target_model,
            prompt=input_payload,
            config=logged_config,
            output=None,
            error=error_detail,
        )
        raise GeminiUpstreamError(error_detail, status_code=502) from val_err
    except Exception as unexpected_err:
        error_detail = (
            f"Unexpected error calling Gemini model '{target_model}': "
            f"{type(unexpected_err).__name__}: {unexpected_err}"
        )
        log_genai_call(
            model=target_model,
            prompt=input_payload,
            config=logged_config,
            output=None,
            error=error_detail,
        )
        raise GeminiUpstreamError(error_detail, status_code=502) from unexpected_err


@log_call
def generate_reference_model(
    topic_name: str,
    level: str = DEFAULT_ACADEMIC_LEVEL,
) -> ReferenceModel:
    """Generate a structured `ReferenceModel` rubric via Gemini for a custom non-seed topic."""
    cleaned_topic = (topic_name or "").strip()
    cleaned_level = (level or DEFAULT_ACADEMIC_LEVEL).strip() or DEFAULT_ACADEMIC_LEVEL

    if not cleaned_topic:
        raise InvalidAssessmentInputError("topic_name must not be empty.")

    system_instruction, user_prompt = build_reference_generation_prompts(
        topic_name=cleaned_topic,
        level=cleaned_level,
    )
    generated = _invoke_structured_gemini(
        system_instruction=system_instruction,
        input_payload=user_prompt,
        schema_model=ReferenceModel,
    )
    generated.source = "ai_generated"
    generated.level = cleaned_level
    return generated


@log_call
def evaluate_explanation(
    reference: ReferenceModel,
    text_input: Optional[str] = None,
    audio_bytes: Optional[bytes] = None,
    audio_mime_type: Optional[str] = None,
) -> EvaluationResponse:
    """Evaluate a learner's text and/or voice explanation against a ReferenceModel rubric."""
    cleaned_text = text_input.strip() if text_input else None
    has_audio = bool(audio_bytes and len(audio_bytes) > 0)

    if not cleaned_text and not has_audio:
        raise InvalidAssessmentInputError(
            "Provide non-empty text_input or a non-empty audio recording to evaluate."
        )

    system_instruction, user_prompt = build_evaluation_prompts(
        reference=reference,
        text_input=cleaned_text,
        has_audio=has_audio,
    )
    input_payload = _build_multimodal_input(
        user_prompt=user_prompt,
        audio_bytes=audio_bytes if has_audio else None,
        audio_mime_type=audio_mime_type,
    )

    result = _invoke_structured_gemini(
        system_instruction=system_instruction,
        input_payload=input_payload,
        schema_model=EvaluationResponse,
    )
    result.topic_id = reference.topic_id
    return result


@log_call
def _find_reference_concept(reference: ReferenceModel, concept_id: str) -> ReferenceConcept:
    """Find a concept inside `reference.concepts` by `concept_id` or raise `InvalidAssessmentInputError`."""
    target_id = (concept_id or "").strip()
    for concept in reference.concepts:
        if concept.id == target_id:
            return concept
    raise InvalidAssessmentInputError(
        f"Concept '{concept_id}' does not exist in topic '{reference.topic_id}'."
    )


@log_call
def evaluate_followup(
    reference: ReferenceModel,
    concept_id: str,
    question: str,
    previous_status: str,
    answer_text: Optional[str] = None,
    audio_bytes: Optional[bytes] = None,
    audio_mime_type: Optional[str] = None,
) -> FollowUpEvaluationResponse:
    """Evaluate a learner's text or voice answer to a targeted diagnostic follow-up question."""
    cleaned_answer = answer_text.strip() if answer_text else None
    cleaned_question = (question or "").strip()
    has_audio = bool(audio_bytes and len(audio_bytes) > 0)

    if not cleaned_question:
        raise InvalidAssessmentInputError("Diagnostic question must not be empty.")
    if not cleaned_answer and not has_audio:
        raise InvalidAssessmentInputError(
            "Provide non-empty follow-up answer text or a non-empty audio recording."
        )

    try:
        prev_status_enum = ConceptStatus(previous_status.strip().lower())
    except ValueError as err:
        raise InvalidAssessmentInputError(
            f"Invalid previous_status '{previous_status}'. Must be one of {[s.value for s in ConceptStatus]}."
        ) from err

    target_concept = _find_reference_concept(reference, concept_id)

    system_instruction, user_prompt = build_followup_prompts(
        reference=reference,
        concept=target_concept,
        question=cleaned_question,
        previous_status=prev_status_enum,
        answer_text=cleaned_answer,
        has_audio=has_audio,
    )
    input_payload = _build_multimodal_input(
        user_prompt=user_prompt,
        audio_bytes=audio_bytes if has_audio else None,
        audio_mime_type=audio_mime_type,
    )

    result = _invoke_structured_gemini(
        system_instruction=system_instruction,
        input_payload=input_payload,
        schema_model=FollowUpEvaluationResponse,
    )
    result.concept_id = target_concept.id
    result.previous_status = prev_status_enum
    return result


@log_call
def compare_explanations(
    reference: ReferenceModel,
    initial_evals: list[ConceptEvaluation],
    revised_evals: list[ConceptEvaluation],
    initial_transcript: Optional[str] = None,
    revised_transcript: Optional[str] = None,
) -> ComparisonResponse:
    """Compute deterministic concept-status diffs in Python and synthesize `overall_feedback` + `english_bridge` via Gemini."""
    if not initial_evals or not revised_evals:
        raise InvalidAssessmentInputError(
            "Both initial_evals and revised_evals must be non-empty lists."
        )

    deterministic = compute_deterministic_comparison(
        reference=reference,
        initial_evals=initial_evals,
        revised_evals=revised_evals,
    )

    initial_quotes = [
        {
            "concept_id": ev.concept_id,
            "status": ev.status.value,
            "evidence_quote": ev.evidence_quote,
        }
        for ev in initial_evals
    ]
    revised_quotes = [
        {
            "concept_id": ev.concept_id,
            "status": ev.status.value,
            "evidence_quote": ev.evidence_quote,
        }
        for ev in revised_evals
    ]

    system_instruction, user_prompt = build_comparison_feedback_prompts(
        reference=reference,
        comparisons=deterministic.comparisons,
        recovered_count=deterministic.recovered_count,
        misconceptions_corrected_count=deterministic.misconceptions_corrected_count,
        still_missing_count=deterministic.still_missing_count,
        initial_evals_evidence=initial_quotes,
        revised_evals_evidence=revised_quotes,
        initial_transcript=initial_transcript,
        revised_transcript=revised_transcript,
    )
    feedback_draft = _invoke_structured_gemini(
        system_instruction=system_instruction,
        input_payload=user_prompt,
        schema_model=ComparisonFeedbackOnlySchema,
    )

    return ComparisonResponse(
        topic_id=reference.topic_id,
        comparisons=deterministic.comparisons,
        recovered_count=deterministic.recovered_count,
        misconceptions_corrected_count=deterministic.misconceptions_corrected_count,
        still_missing_count=deterministic.still_missing_count,
        overall_feedback=feedback_draft.overall_feedback,
        english_bridge=feedback_draft.english_bridge,
    )
