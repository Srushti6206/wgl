/**
 * Guided 7-Stage Stepper Header (`frontend/src/components/StageStepper.tsx`)
 * ==========================================================================
 *
 * Overview:
 * Renders the sticky top navigation bar for **What Got Lost?**, displaying the
 * `BrandLogo`, optional active topic pill, a compact Sun / Moon theme toggle
 * button, and the 7-stage teach-back progression:
 * `Landing → Topic → Explain → Analyze → Recover → Re-explain → Compare`.
 *
 * Use Cases:
 * 1. Orientation & Progress Visibility: Highlights the active stage (`#0F172A`
 *    in light mode; `#A3E635` lime with `#0A0F0B` ink in dark mode).
 * 2. Non-Destructive Backtracking: Allows clicking any completed stage or logo.
 * 3. Instant Theme Switching: Toggles between Dark (default) and Light modes.
 */

import { LEARNING_STAGES } from "../config";
import type { ThemeMode } from "../hooks/useTheme";
import type { LearningStageId } from "../types/assessment";
import { logFunctionCall } from "../utils/logger";
import { BrandLogo } from "./BrandLogo";

export interface StageStepperProps {
  currentStage: LearningStageId;
  completedStages: ReadonlySet<LearningStageId>;
  selectedTopicName?: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectStage: (stage: LearningStageId) => void;
}

/**
 * Render the 7-step navigation header with theme toggle and clickable completed stages.
 */
export function StageStepper({
  currentStage,
  completedStages,
  selectedTopicName,
  theme,
  onToggleTheme,
  onSelectStage,
}: StageStepperProps) {
  logFunctionCall("StageStepper.render", {
    currentStage,
    completedCount: completedStages.size,
    theme,
  });

  return (
    <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur dark:border-[#1F2B22] dark:bg-[#0A0F0B]/95">
      <div className="mx-auto w-full max-w-7xl px-6 py-3.5 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectStage("landing")}
              aria-label="What Got Lost? — Return to Landing"
              className="cursor-pointer rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-[#A3E635]/50"
            >
              <BrandLogo />
            </button>
            {selectedTopicName && (
              <span className="hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#475569] sm:inline-block dark:border-[#1F2B22] dark:bg-[#162019] dark:text-[#94A39B]">
                {selectedTopicName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-[#475569] sm:inline dark:text-[#94A39B]">
              Multilingual Teach-Back Studio
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-slate-100 dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F] dark:hover:bg-[#162019]"
            >
              {theme === "dark" ? (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-[#A3E635]"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-slate-700"
                  >
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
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
                      ? "bg-[#0F172A] text-white shadow-xs dark:bg-[#A3E635] dark:font-semibold dark:text-[#0A0F0B]"
                      : isClickable
                        ? "cursor-pointer border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#F3F6F4] dark:hover:border-[#2C3E2F] dark:hover:bg-[#162019]"
                        : "cursor-not-allowed text-slate-400 dark:text-[#6B7C72]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold",
                      isActive
                        ? "bg-white/20 text-white dark:bg-[#0A0F0B]/15 dark:text-[#0A0F0B]"
                        : isCompleted
                          ? "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-400 dark:bg-[#162019] dark:text-[#6B7C72]",
                    ].join(" ")}
                  >
                    {isCompleted && !isActive ? "✓" : stage.stepNumber}
                  </span>
                  <span>{stage.label}</span>
                </button>

                {index < LEARNING_STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="px-0.5 text-slate-300 dark:text-[#2C3E2F]"
                  >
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
