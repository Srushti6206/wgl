/**
 * Stage 1: Editorial 2-Column Landing View (`frontend/src/components/stages/LandingStage.tsx`)
 * ============================================================================================
 *
 * Overview:
 * Introduces **What Got Lost?** with a sharp 2-column editorial hero over a
 * subtle dot-grid canvas (`wgl-dot-grid`), supporting both Dark Mode
 * (obsidian-green + lime, default) and Light Mode (editorial off-white):
 *
 * - **Left Column (`lg:col-span-7`)**: Studio pill + live `ConnectionIndicator`,
 *   crisp **What Got Lost?** headline (no underline), italic tagline, concise
 *   2-line multilingual teach-back pitch, primary **Start Teach-Back →** CTA,
 *   and trust label.
 * - **Right Column (`lg:col-span-5`)**: Elevated **"How it works"** preview card
 *   with a soft radial lime-green glow behind it in dark mode, showcasing a
 *   Hinglish quote, `Table Decomposition` (`Captured`), and `Update Anomaly`
 *   (`Lost` → `Recovered`).
 * - **Bottom Strip**: Clean 3-step horizontal overview (`1. Explain Naturally`,
 *   `2. See What Got Lost`, `3. Recover & Bridge to English`).
 */

import { APP_CONFIG } from "../../config";
import type { BackendConnectionState } from "../../types/health";
import { logFunctionCall } from "../../utils/logger";
import { ConnectionIndicator } from "../ConnectionIndicator";
import { StatusBadge } from "../StatusBadge";

export interface LandingStageProps {
  connection: BackendConnectionState;
  onRefreshHealth: () => Promise<void>;
  onStart: () => void;
}

const LANDING_STEPS = [
  {
    num: "1",
    title: "Explain Naturally",
    description:
      "Speak or type in English, Hindi, Marathi, or Hinglish—just as you would to a classmate.",
  },
  {
    num: "2",
    title: "See What Got Lost",
    description:
      "Concept-by-concept evidence mapping pinpoints exact omissions without penalizing accent or grammar.",
  },
  {
    num: "3",
    title: "Recover & Bridge to English",
    description:
      "Answer a jargon-free Socratic probe, re-explain, and unlock a viva-ready English summary.",
  },
] as const;

/**
 * Render Stage 1 (2-Column Editorial Landing Hero & 3-Step Strip).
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
      className="wgl-dot-grid -mx-6 px-6 py-10 sm:py-14 lg:-mx-10 lg:px-10 lg:py-16"
    >
      <div className="mx-auto max-w-7xl">
        {/* 2-Column Hero */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Editorial Pitch & Primary CTA */}
          <div className="lg:col-span-7">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#6B7C72]">
                Educational Diagnostic Studio
              </span>
              <ConnectionIndicator
                connection={connection}
                onRefresh={onRefreshHealth}
              />
            </div>

            <h1
              id="landing-heading"
              className="text-5xl font-bold tracking-tight text-slate-900 lg:text-6xl dark:text-[#F3F6F4]"
            >
              What Got Lost
              <span className="text-teal-600 dark:text-[#A3E635]">?</span>
            </h1>

            <p className="font-editorial-serif mt-5 text-xl text-[#0F172A]/90 italic sm:text-2xl dark:text-[#F3F6F4]/90">
              “{APP_CONFIG.heroTagline}”
            </p>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg dark:text-[#94A39B]">
              Students often grasp a concept deeply in Hindi, Marathi, or
              Hinglish, yet key causal links quietly drop out under formal
              English exam pressure. Explain naturally—we pinpoint what landed,
              what got lost, and help you recover it.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => {
                  logFunctionCall("LandingStage.onStart");
                  onStart();
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F172A] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 dark:bg-[#A3E635] dark:text-[#0A0F0B] dark:hover:bg-[#bef264] dark:focus-visible:ring-[#A3E635]"
              >
                Start Teach-Back →
              </button>
              <span className="text-xs font-medium text-[#64748B] sm:text-sm dark:text-[#6B7C72]">
                Voice or typed · Zero grammar penalty
              </span>
            </div>
          </div>

          {/* Right Column: Static "How It Works" Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative">
              {/* Soft radial lime-green glow in dark mode */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 hidden rounded-3xl bg-[#A3E635]/12 blur-3xl dark:block"
              />

              {/* Subtle stacked layer effect */}
              <div
                aria-hidden="true"
                className="absolute -right-2 -bottom-2 top-2 left-2 rounded-2xl border border-slate-200/80 bg-slate-100/70 dark:border-[#1F2B22] dark:bg-[#162019]/70"
              />

              <div className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-[#1F2B22] dark:bg-[#111713] dark:shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#1F2B22]">
                  <span className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
                    How It Works · Live Preview
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#475569] dark:bg-[#162019] dark:text-[#94A39B]">
                    Hinglish → Concepts
                  </span>
                </div>

                {/* Mini Hinglish Quote Block */}
                <div className="mt-4">
                  <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
                    Student Explanation
                  </p>
                  <blockquote className="rounded-r border-l-2 border-slate-400 bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-800 italic dark:border-[#A3E635]/60 dark:bg-[#162019] dark:text-[#F3F6F4]/90">
                    “tables ko divide karte hain taaki repeated data kam ho...”
                  </blockquote>
                </div>

                {/* Two Compact Concept Rows */}
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 bg-white px-3.5 py-2.5 dark:border-[#1F2B22] dark:border-l-emerald-500 dark:bg-[#162019]/60">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
                      Table Decomposition
                    </span>
                    <StatusBadge status="captured" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200/80 border-l-4 border-l-teal-500 bg-teal-50/40 px-3.5 py-2.5 dark:border-teal-500/30 dark:border-l-teal-400 dark:bg-teal-950/30">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
                      Update Anomaly
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      <StatusBadge status="lost" />
                      <span
                        aria-hidden="true"
                        className="text-xs font-bold text-teal-600 dark:text-teal-400"
                      >
                        →
                      </span>
                      <StatusBadge status="recovered" animateRecovered />
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 text-right dark:border-[#1F2B22]">
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#6B7C72]">
                    Diagnostic recovery loop · 7 guided steps
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sleek 3-Step Horizontal Strip */}
        <div className="mt-12 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white/90 backdrop-blur-xs md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-[#1F2B22] dark:border-[#1F2B22] dark:bg-[#111713]/90">
          {LANDING_STEPS.map((step) => (
            <div key={step.num} className="px-6 py-4">
              <p className="text-xs font-semibold tracking-wide text-[#0F172A] dark:text-[#F3F6F4]">
                <span className="font-editorial-serif mr-1.5 text-teal-600 dark:text-[#A3E635]">
                  {step.num}.
                </span>
                {step.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
