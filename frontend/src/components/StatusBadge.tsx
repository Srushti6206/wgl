/**
 * Semantic Concept Status Badge (`frontend/src/components/StatusBadge.tsx`)
 * =========================================================================
 *
 * Overview:
 * Reusable pill badge rendering any `ConceptStatus` (`captured`, `partial`,
 * `lost`, `misunderstood`, `recovered`) using the centralized editorial status
 * palette defined in `config.ts` and `index.css`. Supports an optional
 * `animateRecovered` highlight for concepts that transitioned `Lost → Recovered`.
 *
 * Use Cases:
 * 1. Stage 4 Concept Analysis Dashboard: Visually distinguishes what landed
 *    clearly vs. what got lost, misunderstood, or newly recovered.
 * 2. Stage 5 & Stage 7 Recovery / Comparison Views: Highlights `recovered`
 *    concepts with a crisp teal reveal animation (`#0D9488`).
 */

import { STATUS_VISUAL_TOKENS } from "../config";
import type { ConceptStatus } from "../types/assessment";
import { logFunctionCall } from "../utils/logger";

export interface StatusBadgeProps {
  status: ConceptStatus;
  animateRecovered?: boolean;
}

/**
 * Render a color-coded status pill for a single `ConceptStatus`.
 */
export function StatusBadge({
  status,
  animateRecovered = false,
}: StatusBadgeProps) {
  logFunctionCall("StatusBadge.render", { status, animateRecovered });
  const token = STATUS_VISUAL_TOKENS[status];
  const animationClass =
    animateRecovered && status === "recovered"
      ? "wgl-badge-recovered-pop ring-2 ring-[#0D9488]/25"
      : "";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-all duration-300 ${token.badgeClass} ${animationClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${token.dotClass}`} />
      {token.label}
    </span>
  );
}
