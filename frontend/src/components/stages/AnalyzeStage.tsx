/**
 * Stage 4: Full Concept Analysis Dashboard (`frontend/src/components/stages/AnalyzeStage.tsx`)
 * ============================================================================================
 *
 * Overview:
 * Renders the editorial diagnostic dashboard for **What Got Lost?** after
 * `POST /api/evaluate` (and reflects live updates as concepts transition to
 * `recovered` in Stage 5). Intentionally avoids a giant arbitrary percentage
 * score in favor of transparent, evidence-grounded concept diagnostics:
 *
 * 1. **Qualitative Summary Strip**:
 *    - Gemini's `summary_feedback` synthesis.
 *    - Detected language badge (`student_language_detected`) and expandable
 *      raw `transcript_or_input` toggle.
 *    - Compact semantic status count pills (`Captured`, `Partial`, `Lost`,
 *      `Misunderstood`, `Recovered`).
 * 2. **Concept Map / Grid (~65% width on desktop)**:
 *    - Editorial cards for every `ConceptEvaluation` showing `core`/`supporting`
 *      importance, `StatusBadge` (with animated teal highlight when recovered),
 *      verbatim `evidence_quote` (or muted `"No direct evidence found"`),
 *      `rationale`, `suggested_action`, and a **Probe Understanding →** button
 *      for probeable gaps.
 * 3. **Diagnostic Probe Side Panel (~35% sticky on desktop, inline on mobile)**:
 *    - Previews the focused or highest-priority unresolved diagnostic question
 *      with a primary **Start Diagnostic Recovery →** CTA (Stage 5) and a
 *      secondary **Explain Again →** CTA (Stage 6).
 */

import { useMemo, useState } from "react";
import { STATUS_VISUAL_TOKENS } from "../../config";
import type {
  ConceptEvaluation,
  ConceptStatus,
  ReferenceModel,
} from "../../types/assessment";
import {
  countByStatus,
  isConceptProbeable,
  resolveDiagnosticQuestion,
} from "../../utils/assessmentHelpers";
import { logFunctionCall } from "../../utils/logger";
import { StatusBadge } from "../StatusBadge";

export interface AnalyzeStageProps {
  referenceModel: ReferenceModel;
  summaryFeedback: string;
  studentLanguageDetected: string;
  transcriptOrInput: string;
  currentEvaluations: ConceptEvaluation[];
  priorityProbeConcepts: string[];
  recoveredConceptIds: ReadonlySet<string>;
  onReviseInitialInput: () => void;
  onStartRecovery: (conceptId?: string) => void;
  onJumpToReExplain: () => void;
}

const SUMMARY_PILL_ORDER: readonly ConceptStatus[] = [
  "captured",
  "partial",
  "lost",
  "misunderstood",
  "recovered",
] as const;

/**
 * Render Stage 4 (Full Concept Analysis Dashboard + Sticky Diagnostic Probe Panel).
 */
export function AnalyzeStage({
  referenceModel,
  summaryFeedback,
  studentLanguageDetected,
  transcriptOrInput,
  currentEvaluations,
  priorityProbeConcepts,
  recoveredConceptIds,
  onReviseInitialInput,
  onStartRecovery,
  onJumpToReExplain,
}: AnalyzeStageProps) {
  logFunctionCall("AnalyzeStage.render", {
    topicId: referenceModel.topic_id,
    conceptCount: currentEvaluations.length,
    recoveredCount: recoveredConceptIds.size,
  });

  const [showTranscript, setShowTranscript] = useState<boolean>(false);
  const [focusedConceptId, setFocusedConceptId] = useState<string | null>(null);

  const statusCounts = useMemo(
    () => countByStatus(currentEvaluations),
    [currentEvaluations],
  );

  const prioritySet = useMemo(
    () => new Set(priorityProbeConcepts),
    [priorityProbeConcepts],
  );

  /**
   * Unresolved probeable concepts ordered with `priorityProbeConcepts` first.
   */
  const unresolvedProbeables = useMemo(() => {
    const byId = new Map(currentEvaluations.map((ev) => [ev.concept_id, ev]));
    const ordered: ConceptEvaluation[] = [];
    const seen = new Set<string>();

    for (const pid of priorityProbeConcepts) {
      const item = byId.get(pid);
      if (item && isConceptProbeable(item, referenceModel)) {
        ordered.push(item);
        seen.add(pid);
      }
    }

    for (const ev of currentEvaluations) {
      if (!seen.has(ev.concept_id) && isConceptProbeable(ev, referenceModel)) {
        ordered.push(ev);
        seen.add(ev.concept_id);
      }
    }
    return ordered;
  }, [currentEvaluations, priorityProbeConcepts, referenceModel]);

  const activePanelConcept: ConceptEvaluation | null = useMemo(() => {
    if (focusedConceptId) {
      const found = unresolvedProbeables.find(
        (ev) => ev.concept_id === focusedConceptId,
      );
      if (found) return found;
    }
    return unresolvedProbeables[0] ?? null;
  }, [focusedConceptId, unresolvedProbeables]);

  const activePanelQuestion = activePanelConcept
    ? resolveDiagnosticQuestion(activePanelConcept, referenceModel)
    : null;

  return (
    <section aria-labelledby="analyze-stage-heading" className="py-6">
      {/* Stage Header */}
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#475569] uppercase">
            Step 4 of 7 · Concept Analysis
          </p>
          <h2
            id="analyze-stage-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            What Landed &amp; What Got Lost — {referenceModel.topic_name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onReviseInitialInput}
          className="cursor-pointer text-xs font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A]"
        >
          ← Edit initial explanation
        </button>
      </div>

      {/* Qualitative Summary Strip (No Big Percentage Hero Metric) */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A]">
              Language: {studentLanguageDetected}
            </span>
            <button
              type="button"
              aria-expanded={showTranscript}
              onClick={() => setShowTranscript((prev) => !prev)}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#475569] transition hover:border-slate-300 hover:text-[#0F172A]"
            >
              {showTranscript
                ? "Hide Transcript / Input ↑"
                : "View Transcript / Input ↓"}
            </button>
          </div>

          {/* Compact Status Count Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SUMMARY_PILL_ORDER.map((statusKey) => {
              const count = statusCounts[statusKey];
              const token = STATUS_VISUAL_TOKENS[statusKey];
              const isMuted = count === 0;
              return (
                <span
                  key={statusKey}
                  className={[
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition",
                    isMuted
                      ? "border-[#E2E8F0] bg-[#F8FAFC] text-slate-400"
                      : token.badgeClass,
                  ].join(" ")}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isMuted ? "bg-slate-300" : token.dotClass
                    }`}
                  />
                  <span>{token.label}:</span>
                  <strong className="font-semibold">{count}</strong>
                </span>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#0F172A] sm:text-base">
          {summaryFeedback}
        </p>

        {showTranscript && (
          <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#475569]">
            <p className="mb-1 font-semibold tracking-wide text-[#0F172A] uppercase">
              Submitted Explanation / Transcript
            </p>
            <p className="italic">“{transcriptOrInput}”</p>
          </div>
        )}
      </div>

      {/* Main Split Grid: ~65% Concept Map + ~35% Sticky Diagnostic Probe Panel */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Concept Map / Grid */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wider text-[#475569] uppercase">
              Concept Coverage Map ({currentEvaluations.length} Anchors)
            </h3>
            <span className="text-xs text-[#475569]">
              Grounded strictly in your words
            </span>
          </div>

          {currentEvaluations.map((item) => {
            const isNewlyRecovered =
              item.status === "recovered" ||
              recoveredConceptIds.has(item.concept_id);
            const probeable = isConceptProbeable(item, referenceModel);
            const isPriority = prioritySet.has(item.concept_id) && probeable;
            const isFocusedInPanel =
              activePanelConcept?.concept_id === item.concept_id;
            const noDirectEvidence =
              item.evidence_quote.trim().toLowerCase() ===
              "no direct evidence found";

            return (
              <article
                key={item.concept_id}
                onClick={() => {
                  if (probeable) {
                    setFocusedConceptId(item.concept_id);
                  }
                }}
                className={[
                  "rounded-xl border p-5 transition-all duration-300",
                  isNewlyRecovered
                    ? "wgl-recovery-reveal border-[#0D9488]/45 bg-[#0D9488]/[0.03] shadow-xs"
                    : isFocusedInPanel
                      ? "border-[#0F172A]/50 bg-white shadow-xs"
                      : "border-[#E2E8F0] bg-white",
                  probeable ? "cursor-pointer hover:border-slate-300" : "",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold text-[#0F172A]">
                      {item.concept_name}
                    </h4>
                    <span className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] capitalize">
                      {item.importance}
                    </span>
                    {isPriority && (
                      <span className="rounded bg-[#0F172A] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Priority Probe
                      </span>
                    )}
                  </div>

                  <StatusBadge
                    status={item.status}
                    animateRecovered={isNewlyRecovered}
                  />
                </div>

                {/* Verbatim Evidence Quote */}
                <div className="mt-3">
                  {noDirectEvidence ? (
                    <p className="text-xs italic text-slate-400">
                      No direct evidence found in explanation
                    </p>
                  ) : (
                    <blockquote className="border-l-2 border-[#CBD5E1] pl-3 text-xs italic text-[#0F172A]/90">
                      “{item.evidence_quote}”
                    </blockquote>
                  )}
                </div>

                {/* Rationale & Suggested Action */}
                <p className="mt-3 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  {item.rationale}
                </p>

                <p className="mt-2 text-xs text-[#475569]">
                  <strong className="font-semibold text-[#0F172A]">
                    Next step:{" "}
                  </strong>
                  {item.suggested_action}
                </p>

                {probeable && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                    <span className="text-[11px] text-[#475569]">
                      Diagnostic question available to check informal intuition
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        logFunctionCall("AnalyzeStage.probeConceptClicked", {
                          conceptId: item.concept_id,
                        });
                        setFocusedConceptId(item.concept_id);
                        onStartRecovery(item.concept_id);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#0F172A] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#0F172A] hover:text-white"
                    >
                      Probe Understanding →
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Sticky Diagnostic Probe Side Panel */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <span className="text-xs font-semibold tracking-wider text-[#475569] uppercase">
              Diagnostic Recovery Loop
            </span>

            {activePanelConcept && activePanelQuestion ? (
              <>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    {activePanelConcept.concept_name}
                  </h3>
                  <StatusBadge status={activePanelConcept.status} />
                </div>

                <p className="mt-2 text-xs text-[#475569]">
                  You may already know this intuitively even if the formal term
                  didn’t appear in your first pass.
                </p>

                <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[11px] font-semibold tracking-wide text-[#475569] uppercase">
                    Diagnostic Question
                  </p>
                  <p className="font-editorial-serif mt-1.5 text-sm leading-relaxed text-[#0F172A] italic">
                    “{activePanelQuestion}”
                  </p>
                </div>

                {unresolvedProbeables.length > 1 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-[11px] font-medium text-[#475569]">
                      Other probeable gaps ({unresolvedProbeables.length}):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unresolvedProbeables.slice(0, 4).map((candidate) => {
                        const isSelected =
                          candidate.concept_id ===
                          activePanelConcept.concept_id;
                        return (
                          <button
                            key={candidate.concept_id}
                            type="button"
                            onClick={() =>
                              setFocusedConceptId(candidate.concept_id)
                            }
                            className={[
                              "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition",
                              isSelected
                                ? "border-[#0F172A] bg-[#0F172A] text-white"
                                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]",
                            ].join(" ")}
                          >
                            {candidate.concept_name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartRecovery(activePanelConcept.concept_id)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B]"
                  >
                    Start Diagnostic Recovery →
                  </button>

                  <button
                    type="button"
                    onClick={onJumpToReExplain}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
                  >
                    Explain Again →
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="mt-2 text-base font-bold text-[#0F172A]">
                  Ready for Your Full Re-Explanation
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  {recoveredConceptIds.size > 0
                    ? `You recovered ${recoveredConceptIds.size} concept${
                        recoveredConceptIds.size > 1 ? "s" : ""
                      } through diagnostic probing. Now weave everything together in a cohesive second pass.`
                    : "All core concepts were addressed in your initial pass! You can still record a polished second explanation to compare."}
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onJumpToReExplain}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B]"
                  >
                    Explain Again →
                  </button>
                  {recoveredConceptIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => onStartRecovery()}
                      className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
                    >
                      Review Recovery Responses
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
