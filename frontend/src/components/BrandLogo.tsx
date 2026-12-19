/**
 * Brand Logo & Wordmark (`frontend/src/components/BrandLogo.tsx`)
 * ===============================================================
 *
 * Overview:
 * Renders the crisp voice-waveform brand mark and wordmark for
 * **What Got Lost?** across both Dark (obsidian-green + lime) and Light
 * (editorial off-white) themes.
 *
 * Visual Design:
 * - **Badge (`30x30`)**: Compact rounded-lg badge (`bg-[#141D16] border-[#2C3E2F]`
 *   in dark mode; `bg-slate-900 border-slate-800` in light mode) with a subtle
 *   lime glow on hover.
 * - **5-Bar Voice Waveform**: Minimal vertical bars in lime (`#A3E635`).
 * - **Wordmark**: Crisp bold sans-serif `What Got Lost` (`text-[#F3F6F4]` in
 *   dark mode / `text-slate-900` in light mode) + `?` in accent lime
 *   (`text-[#A3E635]` in dark mode / `text-teal-600` in light mode).
 */

import { logFunctionCall } from "../utils/logger";

export interface BrandLogoProps {
  /** Optional extra utility classes for layout alignment. */
  className?: string;
}

/**
 * Render the 5-bar lime voice waveform badge paired with the crisp wordmark.
 */
export function BrandLogo({ className = "" }: BrandLogoProps) {
  logFunctionCall("BrandLogo.render");

  return (
    <span
      className={`group inline-flex items-center gap-2.5 whitespace-nowrap ${className}`}
    >
      <span
        aria-hidden="true"
        className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 dark:border-[#2C3E2F] dark:bg-[#141D16] dark:group-hover:border-[#A3E635]/50 dark:group-hover:shadow-[0_0_12px_rgba(163,230,53,0.2)]"
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 30 30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-[30px] w-[30px]"
        >
          {/* Minimal 5-bar voice waveform in lime (#A3E635) */}
          <rect x="6.5" y="12" width="2.2" height="6" rx="1.1" fill="#A3E635" />
          <rect x="10.2" y="9" width="2.2" height="12" rx="1.1" fill="#A3E635" />
          <rect x="13.9" y="6.5" width="2.2" height="17" rx="1.1" fill="#A3E635" />
          <rect x="17.6" y="9.5" width="2.2" height="11" rx="1.1" fill="#A3E635" />
          <rect x="21.3" y="12.5" width="2.2" height="5" rx="1.1" fill="#A3E635" />
        </svg>
      </span>

      <span className="text-lg leading-none font-bold tracking-tight text-slate-900 dark:text-[#F3F6F4]">
        What Got Lost
        <span className="text-teal-600 dark:text-[#A3E635]">?</span>
      </span>
    </span>
  );
}
