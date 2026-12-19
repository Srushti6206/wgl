/**
 * Backend Health API Client (`frontend/src/services/healthApi.ts`)
 * ================================================================
 *
 * Overview:
 * Encapsulates HTTP communication with the FastAPI `GET /api/health` endpoint.
 * Enforces an `AbortController` request timeout from centralized configuration
 * and logs every outgoing invocation via `logFunctionCall`.
 *
 * Use Cases:
 * 1. Initial Readiness Probe: Verifies on page load whether the Python backend
 *    is reachable and CORS is properly configured.
 * 2. Periodic & Manual Health Polling: Invoked on interval or user click to
 *    refresh model ID and API-key-present boolean status.
 */

import { APP_CONFIG, getHealthEndpointUrl } from "../config";
import type { HealthResponse } from "../types/health";
import { logFunctionCall } from "../utils/logger";

/**
 * Fetch the current health and Gemini configuration status from `/api/health`.
 */
export async function fetchBackendHealth(
  timeoutMs: number = APP_CONFIG.requestTimeoutMs,
): Promise<HealthResponse> {
  const endpointUrl = getHealthEndpointUrl();
  logFunctionCall("fetchBackendHealth", { endpointUrl, timeoutMs });

  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpointUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    const payload = (await response.json()) as HealthResponse;
    return payload;
  } finally {
    window.clearTimeout(timerId);
  }
}
