/**
 * Compact Backend Health Badge (`frontend/src/components/ConnectionIndicator.tsx`)
 * ================================================================================
 *
 * Overview:
 * Renders a subtle, compact editorial status pill displaying live backend
 * reachability (`GET /api/health`), configured Gemini model ID, and boolean
 * API key readiness—without ever receiving or rendering secret values.
 *
 * Use Cases:
 * 1. Landing Stage Readiness Check: Gives students and sprint judges quiet
 *    confidence that FastAPI and the Gemini API key are active before starting.
 * 2. Single-Click Re-check: Clicking the badge triggers an immediate health
 *    probe via `onRefresh`.
 */

import type { BackendConnectionState } from "../types/health";
import { logFunctionCall } from "../utils/logger";

export interface ConnectionIndicatorProps {
  connection: BackendConnectionState;
  onRefresh: () => Promise<void>;
}

/**
 * Render a compact, editorial live backend readiness badge.
 */
export function ConnectionIndicator({
  connection,
  onRefresh,
}: ConnectionIndicatorProps) {
  logFunctionCall("ConnectionIndicator.render", { status: connection.status });

  const { status, data } = connection;

  const isKeyReady = status === "connected" && Boolean(data?.gemini_api_key_configured);

  const dotClass =
    status === "checking"
      ? "bg-[#F59E0B] animate-pulse"
      : status === "disconnected"
        ? "bg-[#F43F5E]"
        : isKeyReady
          ? "bg-[#10B981]"
          : "bg-[#F59E0B]";

  const summaryText =
    status === "checking"
      ? "Checking API readiness…"
      : status === "disconnected"
        ? "Backend offline (start FastAPI on :8000)"
        : isKeyReady
          ? `System ready · ${data?.gemini_model}`
          : `Connected · API key pending in backend/.env`;

  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs text-[#475569] shadow-2xs dark:border-[#1F2B22] dark:bg-[#111713] dark:text-[#94A39B]">
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
      <span>{summaryText}</span>
      <button
        type="button"
        onClick={() => {
          void onRefresh();
        }}
        disabled={status === "checking"}
        className="ml-1 cursor-pointer font-medium text-[#0F172A] underline decoration-[#CBD5E1] underline-offset-2 transition hover:decoration-[#0F172A] disabled:opacity-50 dark:text-[#F3F6F4] dark:decoration-[#2C3E2F] dark:hover:decoration-[#A3E635]"
      >
        Refresh
      </button>
    </div>
  );
}
