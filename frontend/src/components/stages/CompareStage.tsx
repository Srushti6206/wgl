/**
 * Stage 7: Final Comparison & Learning Summary (`frontend/src/components/stages/CompareStage.tsx`)
 * ================================================================================================
 *
 * Overview:
 * Concludes the 7-stage **What Got Lost?** learning loop with a clear,
 * honest synthesis of how the student's explanation evolved from Stage 3
 * (initial pass) to Stage 6 (revised pass):
 *
 * 1. **Qualitative Coaching Summary**: Gemini's `overall_feedback` framed in a
 *    calm editorial card at the top.
 * 2. **Deterministic Outcome Pills**: Exact Python-computed counts for
 *    **Recovered**, **Misconceptions Corrected**, and **Still Missing**.
 * 3. **Before vs. After Concept Table**: Per-concept rows showing Concept Name,
 *    `initial_status → final_status` badges, `Improved` indicator, and the
 *    deterministic transition note.
 * 4. **Session Continuity Actions**: **Try Another Topic** (returns cleanly to
 *    Stage 2) and **Practice This Topic Again** (resets attempt back to Stage 3).
 */

import { useState } from "react";
import type {
  ComparisonResponse,
  ReferenceModel,
} from "../../types/assessment";
import { logFunctionCall } from "../../utils/logger";
import { StatusBadge } from "../StatusBadge";
import { VivaEnglishBridgeCard } from "../VivaEnglishBridgeCard";

export interface CompareStageProps {
  referenceModel: ReferenceModel;
  comparison: ComparisonResponse;
  initialTranscript: string;
  revisedTranscript: string;
  onTryAnotherTopic: () => void;
  onPracticeTopicAgain: () => void;
}

/**
 * Render Stage 7 (Before vs. After Concept Comparison & Coaching Summary).
 */
export function CompareStage({
  referenceModel,
  comparison,
  initialTranscript,
  revisedTranscript,
  onTryAnotherTopic,
  onPracticeTopicAgain,
}: CompareStageProps) {
  logFunctionCall("CompareStage.render", {
    topicId: comparison.topic_id,
    recoveredCount: comparison.recovered_count,
    misconceptionsCorrectedCount: comparison.misconceptions_corrected_count,
    stillMissingCount: comparison.still_missing_count,
  });

  const [showTranscriptDiff, setShowTranscriptDiff] = useState<boolean>(false);

  return (
    <section
      aria-labelledby="compare-stage-heading"
      className="mx-auto max-w-4xl py-6"
    >
      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
          Step 7 of 7 · Before &amp; After Synthesis
        </p>
        <h2
          id="compare-stage-heading"
          className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
        >
          Your Teach-Back Progression — {referenceModel.topic_name}
        </h2>
      </div>

      {/* Qualitative Overall Feedback + Deterministic Metric Strip */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xs sm:p-8">
        <span className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
          Coaching Summary
        </span>
        <p className="mt-2.5 text-base leading-relaxed text-[#475569]">
          {comparison.overall_feedback}
        </p>

        {/* Three Crisp Deterministic Summary Pills */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-6 sm:grid-cols-3">
          <div className="rounded-xl border border-[#0D9488]/30 bg-[#0D9488]/[0.06] px-4 py-3.5">
            <p className="text-xs font-semibold text-[#115E59] uppercase tracking-wide">
              Recovered
            </p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">
              {comparison.recovered_count}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              Previously missing/partial concepts now captured
            </p>
          </div>

          <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.06] px-4 py-3.5">
            <p className="text-xs font-semibold text-[#065F46] uppercase tracking-wide">
              Misconceptions Corrected
            </p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">
              {comparison.misconceptions_corrected_count}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              Earlier misunderstandings resolved
            </p>
          </div>

          <div
            className={[
              "rounded-xl border px-4 py-3.5",
              comparison.still_missing_count === 0
                ? "border-[#E2E8F0] bg-[#F8FAFC]"
                : "border-[#F43F5E]/30 bg-[#F43F5E]/[0.05]",
            ].join(" ")}
          >
            <p
              className={`text-xs font-semibold uppercase tracking-wide ${
                comparison.still_missing_count === 0
                  ? "text-[#475569]"
                  : "text-[#9F1239]"
              }`}
            >
              Still Missing
            </p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">
              {comparison.still_missing_count}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {comparison.still_missing_count === 0
                ? "Zero core gaps left unaddressed"
                : "Concepts worth one more review pass"}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            aria-expanded={showTranscriptDiff}
            onClick={() => setShowTranscriptDiff((prev) => !prev)}
            className="cursor-pointer text-xs font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0F172A]"
          >
            {showTranscriptDiff
              ? "Hide Initial vs. Revised Explanations ↑"
              : "Compare Initial vs. Revised Explanations ↓"}
          </button>

          {showTranscriptDiff && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Initial Explanation (Stage 3)
                </p>
                <blockquote className="rounded-r border-l-2 border-slate-400 bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic">
                  “{initialTranscript}”
                </blockquote>
              </div>
              <div className="rounded-lg border border-teal-200/80 bg-teal-50/30 p-3.5">
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-teal-800 uppercase">
                  Revised Explanation (Stage 6)
                </p>
                <blockquote className="rounded-r border-l-2 border-teal-500 bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic">
                  “{revisedTranscript}”
                </blockquote>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Before vs. After Concept Comparison Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-2xs">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
          <h3 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Before vs. After Concept Breakdown ({comparison.comparisons.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                <th className="px-6 py-3">Concept</th>
                <th className="px-4 py-3">Initial → Final</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-6 py-3">Diagnostic Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {comparison.comparisons.map((row) => {
                const maintainedMastery =
                  !row.improved &&
                  (row.final_status === "captured" ||
                    row.final_status === "recovered");

                return (
                  <tr
                    key={row.concept_id}
                    className={
                      row.improved ? "bg-[#0D9488]/[0.03]" : "bg-white"
                    }
                  >
                    <td className="px-6 py-4 font-semibold text-[#0F172A]">
                      {row.concept_name}
                    </td>

                    <td className="px-4 py-4">
                      <div className="inline-flex flex-wrap items-center gap-2">
                        <StatusBadge status={row.initial_status} />
                        <span
                          aria-hidden="true"
                          className="text-xs font-semibold text-slate-400"
                        >
                          →
                        </span>
                        <StatusBadge
                          status={row.final_status}
                          animateRecovered={row.improved}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {row.improved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9488]/12 px-2.5 py-0.5 text-xs font-semibold text-[#115E59]">
                          ↑ Improved
                        </span>
                      ) : maintainedMastery ? (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                          Maintained
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                          Unchanged
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs leading-relaxed text-[#475569]">
                      {row.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Viva-Ready English Bridge (Default Expanded When Present) */}
      {comparison.english_bridge && (
        <VivaEnglishBridgeCard bridge={comparison.english_bridge} />
      )}

      {/* Footer Actions */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onPracticeTopicAgain}
          className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
        >
          Practice This Topic Again
        </button>

        <button
          type="button"
          onClick={onTryAnotherTopic}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B]"
        >
          Try Another Topic →
        </button>
      </div>
    </section>
  );
}
