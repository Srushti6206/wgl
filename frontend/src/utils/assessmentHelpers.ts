/**
 * Assessment UI Domain Helpers (`frontend/src/utils/assessmentHelpers.ts`)
 * ========================================================================
 *
 * Overview:
 * Pure helper utilities shared across Stages 3, 4, 5, 6, and 7 of
 * **What Got Lost?**. Handles diagnostic question fallback resolution from the
 * canonical `ReferenceModel`, priority-first ordering of probeable concepts,
 * live status tallies, and audio MIME file extensions.
 *
 * Use Cases:
 * 1. Guaranteed Diagnostic Question Resolution (`resolveDiagnosticQuestion`):
 *    Ensures every `lost`, `partial`, or `misunderstood` concept always has a
 *    concrete diagnostic question by falling back to `ReferenceModel.concepts`
 *    whenever `ConceptEvaluation.diagnostic_question` is null/empty.
 * 2. Stable Recovery Queue (`getRecoverableConcepts`): Orders priority probe
 *    concepts first while keeping concepts already answered in `followUpHistory`
 *    visible so the `Lost → Recovered` hero card never disappears on completion.
 * 3. Status Tallies (`countByStatus`): Powers the qualitative status pill
 *    strips on `AnalyzeStage` and `ReExplainStage`.
 */

import type {
  ConceptEvaluation,
  ConceptStatus,
  FollowUpEvaluationResponse,
  ReferenceModel,
} from "../types/assessment";
import { logFunctionCall } from "./logger";

const NEEDS_PROBE_STATUSES: ReadonlySet<ConceptStatus> = new Set<ConceptStatus>([
  "lost",
  "misunderstood",
  "partial",
]);

/**
 * Determine a clean file extension matching a recorded `Blob`'s MIME type.
 */
export function extensionForMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("wav")) return "wav";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("mp3") || lower.includes("mpeg")) return "mp3";
  return "webm";
}

/**
 * Resolve the best diagnostic question for a `ConceptEvaluation`, falling back
 * to the canonical `ReferenceConcept.diagnostic_question` in `referenceModel`.
 */
export function resolveDiagnosticQuestion(
  evaluation: ConceptEvaluation,
  referenceModel: ReferenceModel,
): string | null {
  if (evaluation.diagnostic_question && evaluation.diagnostic_question.trim()) {
    return evaluation.diagnostic_question.trim();
  }
  const canonical = referenceModel.concepts.find(
    (c) => c.id === evaluation.concept_id,
  );
  if (canonical?.diagnostic_question?.trim()) {
    return canonical.diagnostic_question.trim();
  }
  return null;
}

/**
 * Return whether a concept is eligible for diagnostic probing right now.
 */
export function isConceptProbeable(
  evaluation: ConceptEvaluation,
  referenceModel: ReferenceModel,
): boolean {
  if (!NEEDS_PROBE_STATUSES.has(evaluation.status)) {
    return false;
  }
  return Boolean(resolveDiagnosticQuestion(evaluation, referenceModel));
}

/**
 * Build the ordered list of concepts shown in the Diagnostic Recovery workspace:
 * priority probes first, followed by other probeable (`misunderstood`, `lost`,
 * `partial`) concepts and any concepts already probed in `followUpHistory`.
 */
export function getRecoverableConcepts(
  evaluations: ConceptEvaluation[],
  priorityIds: string[],
  referenceModel: ReferenceModel,
  followUpHistory: Record<string, FollowUpEvaluationResponse> = {},
): ConceptEvaluation[] {
  logFunctionCall("getRecoverableConcepts", {
    totalEvaluations: evaluations.length,
    priorityCount: priorityIds.length,
  });

  const byId = new Map<string, ConceptEvaluation>(
    evaluations.map((ev) => [ev.concept_id, ev]),
  );
  const ordered: ConceptEvaluation[] = [];
  const seen = new Set<string>();

  for (const pid of priorityIds) {
    const item = byId.get(pid);
    if (
      item &&
      (isConceptProbeable(item, referenceModel) || Boolean(followUpHistory[pid]))
    ) {
      ordered.push(item);
      seen.add(pid);
    }
  }

  // Next, include misunderstood -> lost -> partial concepts with diagnostic questions, plus any already probed
  const rankOrder: Record<ConceptStatus, number> = {
    misunderstood: 0,
    lost: 1,
    partial: 2,
    recovered: 3,
    captured: 4,
  };

  const remaining = evaluations
    .filter(
      (ev) =>
        !seen.has(ev.concept_id) &&
        (isConceptProbeable(ev, referenceModel) ||
          Boolean(followUpHistory[ev.concept_id])),
    )
    .sort((a, b) => rankOrder[a.status] - rankOrder[b.status]);

  return [...ordered, ...remaining];
}

/**
 * Count how many concept evaluations currently sit in each `ConceptStatus`.
 */
export function countByStatus(
  evaluations: ConceptEvaluation[],
): Record<ConceptStatus, number> {
  const counts: Record<ConceptStatus, number> = {
    captured: 0,
    partial: 0,
    lost: 0,
    misunderstood: 0,
    recovered: 0,
  };
  for (const ev of evaluations) {
    counts[ev.status] += 1;
  }
  return counts;
}
