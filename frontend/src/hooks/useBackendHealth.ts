/**
 * Backend Health Polling Hook (`frontend/src/hooks/useBackendHealth.ts`)
 * ======================================================================
 *
 * Overview:
 * Custom React hook that manages live connectivity state between the React
 * frontend and the FastAPI `/api/health` endpoint. Handles initial probe on
 * mount, periodic background polling (`APP_CONFIG.healthPollIntervalMs`),
 * clean teardown on unmount, and manual re-check triggers.
 *
 * Use Cases:
 * 1. Live Status Display: Powers `ConnectionIndicator` with real-time updates
 *    as the developer starts/stops Uvicorn or pastes their `GEMINI_API_KEY`
 *    into `backend/.env`.
 * 2. Manual Refresh: Exposes `refreshHealth()` so users can immediately verify
 *    a newly restarted backend without reloading the browser tab.
 */

import { useCallback, useEffect, useState } from "react";
import { APP_CONFIG } from "../config";
import { fetchBackendHealth } from "../services/healthApi";
import type { BackendConnectionState } from "../types/health";
import { logFunctionCall } from "../utils/logger";

/**
 * Subscribe to live backend `/api/health` status with automatic polling and manual refresh.
 */
export function useBackendHealth(): {
  connection: BackendConnectionState;
  refreshHealth: () => Promise<void>;
} {
  const [connection, setConnection] = useState<BackendConnectionState>({
    status: "checking",
    data: null,
    errorMessage: null,
    lastCheckedAt: null,
  });

  /**
   * Execute a single health check against the backend and update state.
   */
  const runHealthCheck = useCallback(async (showCheckingState: boolean) => {
    logFunctionCall("useBackendHealth.runHealthCheck", { showCheckingState });

    if (showCheckingState) {
      setConnection((prev) => ({ ...prev, status: "checking", errorMessage: null }));
    }

    try {
      const healthData = await fetchBackendHealth();
      setConnection({
        status: "connected",
        data: healthData,
        errorMessage: null,
        lastCheckedAt: new Date(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to reach backend /api/health";
      setConnection((prev) => ({
        status: "disconnected",
        data: prev.data,
        errorMessage: message,
        lastCheckedAt: new Date(),
      }));
    }
  }, []);

  /**
   * Trigger an immediate manual health check showing the checking indicator.
   */
  const refreshHealth = useCallback(async () => {
    logFunctionCall("useBackendHealth.refreshHealth");
    await runHealthCheck(true);
  }, [runHealthCheck]);

  useEffect(() => {
    void runHealthCheck(true);
    const intervalId = window.setInterval(() => {
      void runHealthCheck(false);
    }, APP_CONFIG.healthPollIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [runHealthCheck]);

  return { connection, refreshHealth };
}
