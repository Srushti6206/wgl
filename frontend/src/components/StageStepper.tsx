/**
 * Guided 7-Stage Stepper Header (`frontend/src/components/StageStepper.tsx`)
 * ==========================================================================
 *
 * Overview:
 * Renders the top navigation bar for **What Got Lost?**, displaying the
 * editorial brand identity alongside the 7-stage teach-back progression:
 * `Landing → Topic → Explain → Analyze → Recover → Re-explain → Compare`.
 *
 * Use Cases:
 * 1. Orientation & Progress Visibility: Highlights the learner's active stage
 *    in crisp high-contrast charcoal (`#0F172A`) and distinguishes completed
 *    vs. upcoming stages.
 * 2. Non-Destructive Backtracking: Allows clicking any previously completed
 *    stage (or the brand wordmark) to jump back and review or adjust choices.
 */

import { APP_CONFIG, LEARNING_STAGES } from "../config";
import type { LearningStageId } from "../types/assessment";
import { logFunctionCall } from "../utils/logger";

export interface StageStepperProps {
  currentStage: LearningStageId;
  completedStages: ReadonlySet<LearningStageId>;
  selectedTopicName?: string | null;
  onSelectStage: (stage: LearningStageId) => void;
}

/**
 * Render the 7-step editorial navigation header with clickable completed stages.
 */
export function StageStepper({
  currentStage,
  completedStages,
  selectedTopicName,
  onSelectStage,
}: StageStepperProps) {
  logFunctionCall("StageStepper.render", {
    currentStage,
    completedCount: completedStages.size,
  });

  return (
    <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-baseline gap-3">
            <button
              type="button"
              onClick={() => onSelectStage("landing")}
              className="text-left text-lg font-semibold tracking-tight text-[#0F172A] transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 rounded"
            >
              {APP_CONFIG.appTitle}
            </button>
            {selectedTopicName && (
              <span className="hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#475569] sm:inline-block">
                {selectedTopicName}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-[#475569]">
            Multilingual Teach-Back Studio
          </span>
        </div>

        <nav
          aria-label="Learning stages"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 text-xs"
        >
          {LEARNING_STAGES.map((stage, index) => {
            const isActive = stage.id === currentStage;
            const isCompleted = completedStages.has(stage.id);
            const isClickable = isCompleted && !isActive;

            return (
              <div key={stage.id} className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={!isClickable && !isActive}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => {
                    if (isClickable) {
                      onSelectStage(stage.id);
                    }
                  }}
                  className={[
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition",
                    isActive
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : isClickable
                        ? "cursor-pointer border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                        : "cursor-not-allowed text-slate-400",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold",
                      isActive
                        ? "bg-white/20 text-white"
                        : isCompleted
                          ? "bg-[#10B981]/15 text-[#065F46]"
                          : "bg-slate-100 text-slate-400",
                    ].join(" ")}
                  >
                    {isCompleted && !isActive ? "✓" : stage.stepNumber}
                  </span>
                  <span>{stage.label}</span>
                </button>

                {index < LEARNING_STAGES.length - 1 && (
                  <span aria-hidden="true" className="px-0.5 text-slate-300">
                    →
                  </span>
                )}
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
