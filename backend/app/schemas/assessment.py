"""
Assessment & Teach-Back Schemas (`backend.app.schemas.assessment`)
==================================================================

Overview
--------
Defines all Pydantic v2 data contracts and enums for the **What Got Lost?**
AI teach-back evaluation pipeline. Covers canonical reference concept models,
per-concept diagnostic statuses, initial explanation evaluations, targeted
follow-up recovery evaluations, deterministic before/after comparisons, and
HTTP request/summary payloads.

Use Cases
---------
1. **Structured Gemini Decoding**: Supplies `.model_json_schema()` definitions
   passed directly into `client.interactions.create(..., response_format=...)`
   so Gemini outputs strictly typed, schema-valid JSON.
2. **Evidence-Grounded Diagnostics**: Enforces `evidence_quote` (verbatim quote
   or `"No direct evidence found"`), `ConceptStatus` transitions (`captured`,
   `partial`, `lost`, `misunderstood`, `recovered`), and `priority_probe_concepts`
   for targeted Socratic probing.
3. **Deterministic Progress Tracking**: Models per-concept status diffs
   (`ComparisonItem`) and aggregate recovery metrics (`ComparisonResponse`)
   computed deterministically in Python between initial and revised explanations.
"""

from __future__ import annotations

from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field

ConceptImportance = Literal["core", "supporting"]
ReferenceSource = Literal["seed", "ai_generated"]


class ConceptStatus(str, Enum):
    """Diagnostic state of a single concept in a learner's explanation."""

    CAPTURED = "captured"
    PARTIAL = "partial"
    LOST = "lost"
    MISUNDERSTOOD = "misunderstood"
    RECOVERED = "recovered"


class ReferenceConcept(BaseModel):
    """Canonical concept anchor within a topic's ReferenceModel."""

    id: str = Field(
        description="Stable snake_case identifier for the concept (e.g. 'update_anomaly')."
    )
    name: str = Field(description="Human-readable concept title.")
    importance: ConceptImportance = Field(
        description="Whether the concept is 'core' or 'supporting' to mastering the topic."
    )
    description: str = Field(
        description="Clear, accurate explanation of the concept at the target academic level."
    )
    expected_terms: list[str] = Field(
        description="Representative terms or everyday phrases (in English or code-switched speech) associated with this concept.",
    )
    common_misconceptions: list[str] = Field(
        description="Frequent student misunderstandings or conflations to watch out for.",
    )
    diagnostic_question: str = Field(
        description="Concrete scenario-based Socratic question to probe understanding without giving away the answer."
    )


class ReferenceModel(BaseModel):
    """Complete conceptual rubric and relationship graph for a study topic."""

    topic_id: str = Field(
        description="URL-safe kebab-case topic identifier (e.g. 'db-normalization')."
    )
    topic_name: str = Field(description="Display name of the topic.")
    level: str = Field(
        description="Target academic depth (e.g. 'high_school', 'undergraduate', 'interview_prep').",
    )
    source: ReferenceSource = Field(
        description="Whether this reference model comes from curated 'seed' data or is 'ai_generated'."
    )
    concepts: list[ReferenceConcept] = Field(
        description="Ordered list of core and supporting concepts that constitute the topic."
    )
    relationships: list[str] = Field(
        description="Causal or structural relationships linking concepts together.",
    )


class ConceptEvaluation(BaseModel):
    """Diagnostic evaluation of a single ReferenceConcept against a learner's input."""

    concept_id: str = Field(
        description="Identifier matching ReferenceConcept.id in the ReferenceModel."
    )
    concept_name: str = Field(
        description="Human-readable name matching ReferenceConcept.name."
    )
    importance: ConceptImportance = Field(
        description="Importance tier ('core' or 'supporting') from the ReferenceModel."
    )
    status: ConceptStatus = Field(
        description="Diagnostic assessment status based strictly on observed student evidence."
    )
    evidence_quote: str = Field(
        description=(
            "Verbatim or near-verbatim quote from the student's transcript/input "
            "supporting the status, or the exact string 'No direct evidence found'."
        )
    )
    rationale: str = Field(
        description="Concise, honest diagnostic reasoning grounded strictly in the student's words."
    )
    suggested_action: str = Field(
        description="Actionable next step for the student to deepen, clarify, or recover this concept."
    )
    diagnostic_question: Optional[str] = Field(
        default=None,
        description="Targeted diagnostic question when the concept is lost, partial, or misunderstood.",
    )


class EvaluationResponse(BaseModel):
    """Full structured diagnostic report for a learner's teach-back explanation."""

    topic_id: str = Field(description="Identifier of the evaluated topic.")
    student_language_detected: str = Field(
        description="Detected language or code-switched blend (e.g. 'Hinglish (Hindi + English)', 'English', 'Marathi')."
    )
    transcript_or_input: str = Field(
        description="Clean verbatim transcript (if audio was supplied) or the submitted student text."
    )
    evaluations: list[ConceptEvaluation] = Field(
        description="Per-concept diagnostic evaluations covering every concept in the ReferenceModel."
    )
    priority_probe_concepts: list[str] = Field(
        description="1 to 2 highest-priority concept_ids needing Socratic diagnostic follow-up (empty list if all concepts are captured).",
    )
    summary_feedback: str = Field(
        description="Warm, honest synthesis highlighting what landed clearly and what got lost."
    )


class FollowUpEvaluationResponse(BaseModel):
    """Structured evaluation of a learner's response to a targeted diagnostic question."""

    concept_id: str = Field(description="Identifier of the probed concept.")
    previous_status: ConceptStatus = Field(
        description="Concept status prior to this diagnostic follow-up."
    )
    updated_status: ConceptStatus = Field(
        description=(
            "Updated status after evaluating the follow-up answer (set to 'recovered' "
            "when the student demonstrates the core idea, even informally without jargon)."
        )
    )
    follow_up_evidence: str = Field(
        description=(
            "Verbatim or near-verbatim quote from the student's follow-up answer, "
            "or 'No direct evidence found'."
        )
    )
    rationale: str = Field(
        description="Honest diagnostic explanation of why the status transitioned or remained unchanged."
    )
    feedback: str = Field(
        description="Supportive micro-coaching message affirming insight or clarifying remaining confusion."
    )


class ComparisonItem(BaseModel):
    """Deterministic before-and-after diff entry for a single concept."""

    concept_id: str = Field(description="Identifier of the compared concept.")
    concept_name: str = Field(description="Display name of the compared concept.")
    initial_status: ConceptStatus = Field(
        description="Concept status in the learner's initial explanation."
    )
    final_status: ConceptStatus = Field(
        description="Concept status in the learner's revised explanation (or post-recovery state)."
    )
    improved: bool = Field(
        description="True when final_status represents strictly stronger conceptual mastery than initial_status."
    )
    note: str = Field(
        description="Deterministic human-readable summary of the status transition."
    )


class TermUpgrade(BaseModel):
    """Maps an informal, everyday, or multilingual phrase from the student to formal viva terminology."""

    informal_or_multilingual: str = Field(
        description=(
            "Exact or near-verbatim informal, everyday, or code-switched phrase used by "
            "the student (e.g. 'tables ko divide karte hain' or 'pehle saare locks lo, phir chhodo')."
        )
    )
    formal_english_term: str = Field(
        description=(
            "Crisp formal academic/technical English term or phrasing suitable for a viva or exam "
            "(e.g. 'lossless table decomposition' or 'growing phase -> shrinking phase')."
        )
    )
    why_it_helps: str = Field(
        description="One concise sentence explaining how this term sharpens technical precision in an oral viva or exam."
    )


class EnglishBridge(BaseModel):
    """Bridges a student's captured/recovered ideas into formal viva-ready academic English."""

    viva_ready_summary: str = Field(
        description=(
            "2 to 3 crisp sentences in formal academic English built STRICTLY from concepts "
            "the student actually captured or recovered (never inventing concepts they missed)."
        )
    )
    term_upgrades: list[TermUpgrade] = Field(
        description="2 to 4 concrete terminology upgrades grounded in the student's wording."
    )
    english_readiness_note: str = Field(
        description="One honest, non-pedantic sentence assessing whether their revised explanation is clear enough for an oral viva or exam."
    )


class ComparisonResponse(BaseModel):
    """Complete before/after comparison report combining deterministic counts, coaching, and English bridge."""

    topic_id: str = Field(description="Identifier of the compared topic.")
    comparisons: list[ComparisonItem] = Field(
        description="Per-concept deterministic status comparisons."
    )
    recovered_count: int = Field(
        ge=0,
        description="Number of previously non-captured concepts that reached 'captured' or 'recovered'.",
    )
    misconceptions_corrected_count: int = Field(
        ge=0,
        description="Number of concepts initially 'misunderstood' that are no longer 'misunderstood' or 'lost'.",
    )
    still_missing_count: int = Field(
        ge=0,
        description="Number of concepts whose final status remains 'lost' or 'misunderstood' (or unresolved gaps).",
    )
    overall_feedback: str = Field(
        description="Concise, encouraging synthesis generated by Gemini summarizing the student's learning trajectory."
    )
    english_bridge: Optional[EnglishBridge] = Field(
        default=None,
        description="Optional Viva-Ready English Bridge translating the student's captured/recovered ideas into formal technical phrasing.",
    )


# ---------------------------------------------------------------------------
# Auxiliary API Request / Response Schemas
# ---------------------------------------------------------------------------


class TopicSummary(BaseModel):
    """Lightweight summary item returned by `GET /api/topics`."""

    topic_id: str = Field(description="URL-safe topic identifier.")
    topic_name: str = Field(description="Human-readable topic title.")
    level: str = Field(description="Target academic level.")
    concept_count: int = Field(ge=1, description="Total number of reference concepts.")


class CustomTopicRequest(BaseModel):
    """JSON request body for `POST /api/topics/custom`."""

    topic_name: str = Field(
        default="",
        max_length=160,
        description="Custom study topic name to generate a ReferenceModel for.",
    )
    level: str = Field(
        default="undergraduate",
        max_length=60,
        description="Target academic depth (e.g. 'undergraduate', 'high_school').",
    )


class CompareRequest(BaseModel):
    """JSON request body for `POST /api/compare`."""

    topic_id: str = Field(
        default="",
        description="Topic identifier (seed ID or custom topic_id).",
    )
    initial_evaluations: list[ConceptEvaluation] = Field(
        default_factory=list,
        description="Per-concept evaluations from the student's initial explanation.",
    )
    revised_evaluations: list[ConceptEvaluation] = Field(
        default_factory=list,
        description="Per-concept evaluations from the student's revised explanation.",
    )
    initial_transcript: Optional[str] = Field(
        default=None,
        description="Optional raw transcript or text from the learner's initial explanation.",
    )
    revised_transcript: Optional[str] = Field(
        default=None,
        description="Optional raw transcript or text from the learner's revised explanation.",
    )
    custom_reference_json: Optional[str] = Field(
        default=None,
        description="Optional serialized ReferenceModel JSON when comparing a custom non-seed topic.",
    )


class ComparisonFeedbackOnlySchema(BaseModel):
    """Gemini structured-output schema for `overall_feedback` + `english_bridge` in `compare_explanations`."""

    overall_feedback: str = Field(
        description="Concise (2-4 sentences), supportive summary of what the student recovered, clarified, and should review next."
    )
    english_bridge: Optional[EnglishBridge] = Field(
        default=None,
        description="Viva-Ready English Bridge grounded strictly in the student's captured/recovered ideas and wording.",
    )
