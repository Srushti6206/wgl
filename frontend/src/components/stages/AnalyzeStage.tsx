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
          <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
            Step 4 of 7 · Concept Analysis
          </p>
          <h2
            id="analyze-stage-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F3F6F4]"
          >
            What Landed &amp; What Got Lost — {referenceModel.topic_name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onReviseInitialInput}
          className="cursor-pointer text-xs font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A] dark:text-[#94A39B] dark:decoration-[#2C3E2F] dark:hover:text-[#F3F6F4]"
        >
          ← Edit initial explanation
        </button>
      </div>

      {/* Qualitative Summary Strip (No Big Percentage Hero Metric) */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#F3F6F4]">
              Language: {studentLanguageDetected}
            </span>
            <button
              type="button"
              aria-expanded={showTranscript}
              onClick={() => setShowTranscript((prev) => !prev)}
              className="cursor-pointer rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#475569] transition hover:border-slate-300 hover:text-[#0F172A] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B] dark:hover:border-[#2C3E2F] dark:hover:text-[#F3F6F4]"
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
                      ? "border-[#E2E8F0] bg-[#F8FAFC] text-slate-400 dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#6B7C72]"
                      : token.badgeClass,
                  ].join(" ")}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isMuted ? "bg-slate-300 dark:bg-[#2C3E2F]" : token.dotClass
                    }`}
                  />
                  <span>{token.label}:</span>
                  <strong className="font-semibold">{count}</strong>
                </span>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#475569] sm:text-base dark:text-[#94A39B]">
          {summaryFeedback}
        </p>

        {showTranscript && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1F2B22] dark:bg-[#162019]/70">
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
              Submitted Explanation / Transcript
            </p>
            <blockquote className="rounded-r border-l-2 border-slate-400 bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic sm:text-sm dark:border-[#A3E635]/60 dark:bg-[#162019] dark:text-[#F3F6F4]/90">
              “{transcriptOrInput}”
            </blockquote>
          </div>
        )}
      </div>

      {/* Main Split Grid: ~65% Concept Map + ~35% Sticky Diagnostic Probe Panel */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Concept Map / Grid */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
              Concept Coverage Map ({currentEvaluations.length} Anchors)
            </h3>
            <span className="text-xs text-[#64748B] dark:text-[#6B7C72]">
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
            const statusToken = STATUS_VISUAL_TOKENS[item.status];

            return (
              <article
                key={item.concept_id}
                onClick={() => {
                  if (probeable) {
                    setFocusedConceptId(item.concept_id);
                  }
                }}
                className={[
                  "rounded-xl border border-[#E2E8F0] p-5 transition-all duration-300 dark:border-[#1F2B22]",
                  statusToken.cardAccentClass,
                  isNewlyRecovered
                    ? "wgl-recovery-reveal border-teal-300/80 shadow-xs dark:border-teal-500/40"
                    : isFocusedInPanel
                      ? "ring-1 ring-indigo-300 shadow-xs dark:ring-[#A3E635]/50"
                      : "shadow-2xs",
                  probeable
                    ? "cursor-pointer hover:border-slate-300 dark:hover:border-[#2C3E2F]"
                    : "",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F3F6F4]">
                      {item.concept_name}
                    </h4>
                    <span className="rounded border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#6B7C72]">
                      {item.importance}
                    </span>
                    {isPriority && (
                      <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase dark:bg-[#A3E635] dark:text-[#0A0F0B]">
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
                <div className="mt-3.5">
                  {noDirectEvidence ? (
                    <p className="rounded-md border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2 text-xs italic text-[#64748B] dark:border-[#1F2B22] dark:bg-[#162019]/50 dark:text-[#6B7C72]">
                      No direct evidence found in explanation
                    </p>
                  ) : (
                    <blockquote className="rounded-r border-l-2 border-slate-400 bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic sm:text-sm dark:border-[#A3E635]/50 dark:bg-[#162019] dark:text-[#F3F6F4]/90">
                      “{item.evidence_quote}”
                    </blockquote>
                  )}
                </div>

                {/* Rationale */}
                <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-[#94A39B]">
                  {item.rationale}
                </p>

                {/* Compact Next Step Strip */}
                <div className="mt-3.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs leading-relaxed text-[#475569] dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B]">
                  <span className="mr-1.5 font-semibold tracking-wide text-indigo-700 uppercase dark:text-[#A3E635]">
                    Next step:
                  </span>
                  <span>{item.suggested_action}</span>
                </div>

                {probeable && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1F2B22]">
                    <span className="text-[11px] font-medium text-[#64748B] dark:text-[#6B7C72]">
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
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:border-[#A3E635]/40 dark:bg-[#A3E635]/10 dark:text-[#A3E635] dark:hover:bg-[#A3E635] dark:hover:text-[#0A0F0B]"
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
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-xs dark:border-[#2C3E2F] dark:bg-[#141D16]">
            <span className="text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:text-[#A3E635]">
              Diagnostic Recovery Loop
            </span>

            {activePanelConcept && activePanelQuestion ? (
              <>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F3F6F4]">
                    {activePanelConcept.concept_name}
                  </h3>
                  <StatusBadge status={activePanelConcept.status} />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
                  You may already know this intuitively even if the formal term
                  didn’t appear in your first pass.
                </p>

                <div className="mt-4 rounded-lg border border-indigo-200/80 bg-white p-4 shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
                  <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
                    Diagnostic Question
                  </p>
                  <p className="font-editorial-serif mt-1.5 text-sm leading-relaxed text-[#0F172A] italic dark:text-[#F3F6F4]">
                    “{activePanelQuestion}”
                  </p>
                </div>

                {unresolvedProbeables.length > 1 && (
                  <div className="mt-4">
                    <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#64748B] uppercase dark:text-[#6B7C72]">
                      Other probeable gaps ({unresolvedProbeables.length})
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
                                ? "border-indigo-600 bg-indigo-600 text-white dark:border-[#A3E635] dark:bg-[#A3E635] dark:text-[#0A0F0B]"
                                : "border-indigo-200 bg-white text-[#475569] hover:border-indigo-300 hover:text-[#0F172A] dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#94A39B] dark:hover:border-[#2C3E2F] dark:hover:text-[#F3F6F4]",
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
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264]"
                  >
                    Start Diagnostic Recovery →
                  </button>

                  <button
                    type="button"
                    onClick={onJumpToReExplain}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition hover:bg-indigo-50/40 dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F]"
                  >
                    Explain Again →
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="mt-2 text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F3F6F4]">
                  Ready for Your Full Re-Explanation
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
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
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264]"
                  >
                    Explain Again →
                  </button>
                  {recoveredConceptIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => onStartRecovery()}
                      className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg border border-indigo-200 bg-white px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#94A39B] dark:hover:text-[#F3F6F4]"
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
