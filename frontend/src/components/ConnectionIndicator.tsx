/**
 * Live Backend Connection Indicator (`frontend/src/components/ConnectionIndicator.tsx`)
 * =====================================================================================
 *
 * Overview:
 * Displays a live diagnostic card showing real-time connectivity to the
 * FastAPI `GET /api/health` endpoint, the configured Gemini model identifier,
 * and a boolean indicator for whether `GEMINI_API_KEY` is present in
 * `backend/.env` (never displaying or receiving any part of the key itself).
 *
 * Use Cases:
 * 1. Local Dev Readiness Check: Immediately shows green/amber/red status dots
 *    for backend reachability and Gemini API key readiness.
 * 2. On-Demand Verification: Provides a "Re-check" button so developers can
 *    confirm backend restarts or `.env` edits with a single click.
 */

import type { BackendConnectionState } from "../types/health";
import { logFunctionCall } from "../utils/logger";

export interface ConnectionIndicatorProps {
  connection: BackendConnectionState;
  onRefresh: () => Promise<void>;
}

/**
 * Render the live `/api/health` connection status card and manual refresh trigger.
 */
export function ConnectionIndicator({
  connection,
  onRefresh,
}: ConnectionIndicatorProps) {
  logFunctionCall("ConnectionIndicator.render", { status: connection.status });

  const { status, data, errorMessage, lastCheckedAt } = connection;

  const badgeConfig = {
    checking: {
      dotClass: "bg-amber-400 animate-pulse",
      pillClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      label: "Checking backend…",
    },
    connected: {
      dotClass: "bg-emerald-400",
      pillClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      label: "Backend connected",
    },
    disconnected: {
      dotClass: "bg-rose-400",
      pillClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
      label: "Backend unreachable",
    },
  }[status];

  return (
    <section
      aria-label="Backend connection status"
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeConfig.pillClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${badgeConfig.dotClass}`} />
            {badgeConfig.label}
          </span>
          {lastCheckedAt && (
            <span className="text-xs text-slate-500">
              Checked {lastCheckedAt.toLocaleTimeString()}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            void onRefresh();
          }}
          disabled={status === "checking"}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Re-check /api/health
        </button>
      </div>

      {status === "connected" && data && (
        <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wider text-slate-500">
              Service
            </dt>
            <dd className="mt-1 font-medium text-slate-200">
              {data.service} <span className="text-slate-500">v{data.version}</span>
            </dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wider text-slate-500">
              Configured Model
            </dt>
            <dd className="mt-1 font-mono text-xs text-sky-300">
              {data.gemini_model}
            </dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wider text-slate-500">
              Gemini API Key Present
            </dt>
            <dd className="mt-1 font-medium">
              {data.gemini_api_key_configured ? (
                <span className="text-emerald-400">Yes (configured)</span>
              ) : (
                <span className="text-amber-400">No (placeholder in .env)</span>
              )}
            </dd>
          </div>
        </dl>
      )}

      {status === "disconnected" && errorMessage && (
        <p className="mt-4 rounded-lg border border-rose-500/20 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
          Connection error: {errorMessage}. Ensure the FastAPI server is running on{" "}
          <code className="font-mono">http://localhost:8000</code>.
        </p>
      )}
    </section>
  );
}
