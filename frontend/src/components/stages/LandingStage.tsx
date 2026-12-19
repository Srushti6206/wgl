/**
 * Stage 1: Editorial Landing View (`frontend/src/components/stages/LandingStage.tsx`)
 * ===================================================================================
 *
 * Overview:
 * Introduces **What Got Lost?** with a calm, high-contrast editorial layout:
 * - Title: "What Got Lost?"
 * - Tagline: "You understood it. But did your explanation capture it?"
 * - Concise 2-line framing of the multilingual teach-back gap (thinking in
 *   Hindi, Marathi, or Hinglish while being assessed in formal English).
 * - Primary CTA: "Start Teach-Back →" advancing to Stage 2 (`TopicStage`).
 * - Subtle compact backend readiness badge powered by `useBackendHealth`.
 *
 * Use Cases:
 * 1. First-Time Orientation: Immediately communicates why voice-first,
 *    jargon-tolerant teach-back reveals conceptual gaps traditional quizzes miss.
 * 2. Live Judge / Student Readiness: Confirms API health quietly at a glance
 *    before entering topic selection.
 */

import { APP_CONFIG } from "../../config";
import type { BackendConnectionState } from "../../types/health";
import { logFunctionCall } from "../../utils/logger";
import { ConnectionIndicator } from "../ConnectionIndicator";

export interface LandingStageProps {
  connection: BackendConnectionState;
  onRefreshHealth: () => Promise<void>;
  onStart: () => void;
}

/**
 * Render Stage 1 (Landing) of the What Got Lost? workflow.
 */
export function LandingStage({
  connection,
  onRefreshHealth,
  onStart,
}: LandingStageProps) {
  logFunctionCall("LandingStage.render", { connectionStatus: connection.status });

  return (
    <section
      aria-labelledby="landing-heading"
      className="mx-auto max-w-3xl py-8 sm:py-14"
    >
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-xs sm:p-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium tracking-wide text-[#475569] uppercase">
            Educational Diagnostic Studio
          </span>
          <ConnectionIndicator
            connection={connection}
            onRefresh={onRefreshHealth}
          />
        </div>

        <h1
          id="landing-heading"
          className="text-4xl font-bold tracking-tight text-[#0F172A] sm:text-5xl"
        >
          {APP_CONFIG.appTitle}
        </h1>

        <p className="font-editorial-serif mt-4 text-xl text-[#0F172A]/90 italic sm:text-2xl">
          “{APP_CONFIG.heroTagline}”
        </p>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#475569]">
          Students often grasp a concept deeply in Hindi, Marathi, or Hinglish, yet
          key causal links quietly drop out when translating under formal English
          exam pressure. Explain a topic naturally in your own voice or words—we
          pinpoint what landed, what got lost, and help you recover it.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-[#E2E8F0] pt-7">
          <button
            type="button"
            onClick={() => {
              logFunctionCall("LandingStage.onStart");
              onStart();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2"
          >
            Start Teach-Back →
          </button>
          <span className="text-xs text-[#475569]">
            Voice or typed · English, Hindi, Marathi &amp; Hinglish welcome
          </span>
        </div>
      </div>
    </section>
  );
}
