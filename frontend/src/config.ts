/**
 * Centralized Frontend Configuration (`frontend/src/config.ts`)
 * =============================================================
 *
 * Overview:
 * Groups every configurable value, endpoint path, polling interval, and display
 * label for the **What Got Lost?** React frontend in a single module. Reads
 * optional `VITE_*` build-time overrides while providing sensible local
 * development defaults targeting the FastAPI backend on `http://localhost:8000`.
 *
 * Use Cases:
 * 1. Backend Endpoint Resolution: Supplies `API_BASE_URL` and `HEALTH_ENDPOINT`
 *    to API client functions so host/port changes happen in one file.
 * 2. Live Connection Polling: Controls `HEALTH_POLL_INTERVAL_MS` and
 *    `REQUEST_TIMEOUT_MS` for the live backend connection indicator.
 * 3. UI Branding Constants: Centralizes the application title and subtitle for
 *    consistent rendering across components.
 */

export const APP_CONFIG = {
  /** Primary application title displayed in the header. */
  appTitle: "What Got Lost?",

  /** Brief tagline summarizing the companion's purpose. */
  appSubtitle: "Multilingual, voice-first AI teach-back learning companion",

  /** Base URL of the FastAPI backend service. */
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
    "http://localhost:8000",

  /** Relative path to the backend readiness endpoint. */
  healthPath: "/api/health",

  /** Interval in milliseconds between automatic `/api/health` checks. */
  healthPollIntervalMs: 10_000,

  /** HTTP request timeout in milliseconds for health checks. */
  requestTimeoutMs: 5_000,
} as const;

/**
 * Resolve the full URL for the backend `/api/health` endpoint.
 */
export function getHealthEndpointUrl(): string {
  return `${APP_CONFIG.apiBaseUrl}${APP_CONFIG.healthPath}`;
}
