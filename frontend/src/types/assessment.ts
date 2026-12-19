/**
 * Assessment & Teach-Back API Contracts (`frontend/src/types/assessment.ts`)
 * ==========================================================================
 *
 * Overview:
 * Mirrors every Pydantic v2 schema and enum defined in
 * `backend/app/schemas/assessment.py` so TypeScript components, hooks, and API
 * client functions stay strictly synchronized with the FastAPI backend.
 *
 * Use Cases:
 * 1. Topic Selection & Custom Rubrics: Types `TopicSummary` (`GET /api/topics`)
 *    and `ReferenceModel` (`GET /api/topics/{id}`, `POST /api/topics/custom`).
 * 2. Multimodal Explanation & Follow-Up Evaluation: Types `EvaluationResponse`
 *    (`POST /api/evaluate`) and `FollowUpEvaluationResponse`
 *    (`POST /api/diagnose-followup`).
 * 3. Deterministic Comparison & Stage Routing: Types `ComparisonResponse`
 *    (`POST /api/compare`) and the 7-stage `LearningStageId` union.
 */

export type ConceptStatus =
  | "captured"
  | "partial"
  | "lost"
  | "misunderstood"
  | "recovered";

export type ConceptImportance = "core" | "supporting";

export type ReferenceSource = "seed" | "ai_generated";

export type LearningStageId =
  | "landing"
  | "topic"
  | "explain"
  | "analyze"
  | "recover"
  | "re-explain"
  | "compare";

/**
 * Lightweight topic metadata item returned by `GET /api/topics`.
 */
export interface TopicSummary {
  topic_id: string;
  topic_name: string;
  level: string;
  concept_count: number;
}

/**
 * Canonical concept anchor within a topic's `ReferenceModel`.
 */
export interface ReferenceConcept {
  id: string;
  name: string;
  importance: ConceptImportance;
  description: string;
  expected_terms: string[];
  common_misconceptions: string[];
  diagnostic_question: string;
}

/**
 * Complete conceptual rubric and relationship graph for a study topic.
 */
export interface ReferenceModel {
  topic_id: string;
  topic_name: string;
  level: string;
  source: ReferenceSource;
  concepts: ReferenceConcept[];
  relationships: string[];
}

/**
 * Diagnostic evaluation of a single `ReferenceConcept` against student input.
 */
export interface ConceptEvaluation {
  concept_id: string;
  concept_name: string;
  importance: ConceptImportance;
  status: ConceptStatus;
  evidence_quote: string;
  rationale: string;
  suggested_action: string;
  diagnostic_question?: string | null;
}

/**
 * Full structured diagnostic report returned by `POST /api/evaluate`.
 */
export interface EvaluationResponse {
  topic_id: string;
  student_language_detected: string;
  transcript_or_input: string;
  evaluations: ConceptEvaluation[];
  priority_probe_concepts: string[];
  summary_feedback: string;
}

/**
 * Structured evaluation of a diagnostic follow-up answer (`POST /api/diagnose-followup`).
 */
export interface FollowUpEvaluationResponse {
  concept_id: string;
  previous_status: ConceptStatus;
  updated_status: ConceptStatus;
  follow_up_evidence: string;
  rationale: string;
  feedback: string;
}

/**
 * Deterministic before-and-after diff entry for a single concept.
 */
export interface ComparisonItem {
  concept_id: string;
  concept_name: string;
  initial_status: ConceptStatus;
  final_status: ConceptStatus;
  improved: boolean;
  note: string;
}

/**
 * Maps an informal or multilingual student phrase to formal technical English.
 */
export interface TermUpgrade {
  informal_or_multilingual: string;
  formal_english_term: string;
  why_it_helps: string;
}

/**
 * Viva-Ready English Bridge grounded strictly in the student's captured/recovered ideas.
 */
export interface EnglishBridge {
  viva_ready_summary: string;
  term_upgrades: TermUpgrade[];
  english_readiness_note: string;
}

/**
 * Complete before/after comparison report returned by `POST /api/compare`.
 */
export interface ComparisonResponse {
  topic_id: string;
  comparisons: ComparisonItem[];
  recovered_count: number;
  misconceptions_corrected_count: number;
  still_missing_count: number;
  overall_feedback: string;
  english_bridge?: EnglishBridge | null;
}

/**
 * Request body sent to `POST /api/compare`.
 */
export interface CompareRequestPayload {
  topic_id: string;
  initial_evaluations: ConceptEvaluation[];
  revised_evaluations: ConceptEvaluation[];
  initial_transcript?: string | null;
  revised_transcript?: string | null;
  custom_reference_json?: string | null;
}
