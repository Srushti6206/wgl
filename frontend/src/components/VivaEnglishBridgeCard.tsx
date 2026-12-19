/**
 * Viva-Ready English Bridge Card (`frontend/src/components/VivaEnglishBridgeCard.tsx`)
 * ====================================================================================
 *
 * Overview:
 * Collapsible editorial card rendered inside Stage 7 (`CompareStage`) right
 * below the **Before vs. After** concept table. Helps multilingual students
 * bridge their captured and recovered ideas from Hinglish / Hindi / Marathi /
 * informal speech into crisp formal academic English for an oral viva or exam—
 * strictly without inventing concepts they missed or grading grammar pedantically.
 *
 * Sections:
 * 1. **Your Explanation in Viva-Ready English**: 2–3 formal sentences grounded
 *    in the student's actual mastery + 1-click **Copy** button.
 * 2. **Term Upgrades**: 2–4 chips/rows mapping `informal_or_multilingual` →
 *    **`formal_english_term`** with a concise `why_it_helps` caption.
 * 3. **English Readiness**: Compact 1-line honest viva readiness note.
 */

import { useState } from "react";
import type { EnglishBridge } from "../types/assessment";
import { logFunctionCall } from "../utils/logger";

export interface VivaEnglishBridgeCardProps {
  bridge: EnglishBridge;
}

/**
 * Render the collapsible Viva-Ready English Bridge card (expanded by default).
 */
export function VivaEnglishBridgeCard({ bridge }: VivaEnglishBridgeCardProps) {
  logFunctionCall("VivaEnglishBridgeCard.render", {
    termUpgradeCount: bridge.term_upgrades.length,
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  /**
   * Copy `viva_ready_summary` to the system clipboard with brief visual feedback.
   */
  const handleCopySummary = async () => {
    logFunctionCall("VivaEnglishBridgeCard.handleCopySummary");
    try {
      await navigator.clipboard.writeText(bridge.viva_ready_summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713]">
      {/* Collapsible Card Header */}
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4 text-left transition hover:bg-slate-100/80 dark:border-[#1F2B22] dark:bg-[#162019] dark:hover:bg-[#162019]/80"
      >
        <div>
          <span className="text-xs font-semibold tracking-wider text-[#0F172A] uppercase dark:text-[#A3E635]">
            Viva-Ready English Bridge
          </span>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A39B]">
            Your own captured &amp; recovered ideas phrased in formal exam/viva
            terminology
          </p>
        </div>
        <span className="text-xs font-medium text-[#475569] dark:text-[#94A39B]">
          {isExpanded ? "Collapse ↑" : "Expand ↓"}
        </span>
      </button>

      {isExpanded && (
        <div className="space-y-6 p-6">
          {/* 1. Your Explanation in Viva-Ready English (Soft Teal/Emerald Takeaway Box) */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
                Your Explanation in Viva-Ready English
              </h4>
              <button
                type="button"
                onClick={() => {
                  void handleCopySummary();
                }}
                className="cursor-pointer rounded-md border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100/80 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>

            <div className="rounded-xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 to-emerald-50/60 p-4 sm:p-5 dark:border-teal-500/30 dark:from-teal-950/35 dark:to-emerald-950/25">
              <p className="font-editorial-serif text-sm leading-relaxed text-[#0F172A] sm:text-base dark:text-[#F3F6F4]">
                {bridge.viva_ready_summary}
              </p>
            </div>
          </div>

          {/* 2. Term Upgrades */}
          {bridge.term_upgrades.length > 0 && (
            <div>
              <h4 className="mb-2.5 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-[#6B7C72]">
                Term Upgrades ({bridge.term_upgrades.length})
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {bridge.term_upgrades.map((upgrade, index) => (
                  <div
                    key={`${upgrade.formal_english_term}-${index}`}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 shadow-2xs dark:border-[#1F2B22] dark:bg-[#162019]"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                      <span className="rounded bg-slate-100/90 px-2 py-0.5 text-slate-700 italic dark:bg-[#111713] dark:text-[#94A39B]">
                        “{upgrade.informal_or_multilingual}”
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-semibold text-teal-600 dark:text-[#A3E635]"
                      >
                        →
                      </span>
                      <strong className="font-semibold text-[#0F172A] dark:text-[#F3F6F4]">
                        {upgrade.formal_english_term}
                      </strong>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
                      {upgrade.why_it_helps}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. English Readiness Note */}
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-[#1F2B22] dark:bg-[#162019]">
            <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A39B]">
              <strong className="mr-1.5 font-semibold tracking-wide text-[#64748B] uppercase dark:text-[#6B7C72]">
                English Readiness:
              </strong>
              {bridge.english_readiness_note}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
