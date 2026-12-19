/**
 * Backend Health & Connection Types (`frontend/src/types/health.ts`)
 * ==================================================================
 *
 * Overview:
 * Defines TypeScript interfaces matching the FastAPI `GET /api/health`
 * Pydantic `HealthResponse` schema, alongside discriminated connection-status
 * state used by the UI connection badge.
 *
 * Use Cases:
 * 1. End-to-End Type Safety: Guarantees the React frontend parses the exact
 *    fields serialized by `backend/app/schemas/health.py` (`status`,
 *    `service`, `version`, `gemini_model`, `gemini_api_key_configured`).
 * 2. UI State Modeling: Represents `checking`, `connected`, and `disconnected`
 *    states cleanly for `useBackendHealth` and `ConnectionIndicator`.
 */

/**
 * JSON payload returned by `GET /api/health`.
 */
export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  gemini_model: string;
  gemini_api_key_configured: boolean;
}

/**
 * High-level reachability states for the live backend connection indicator.
 */
export type ConnectionStatus = "checking" | "connected" | "disconnected";

/**
 * Snapshot of backend connectivity and health metadata consumed by UI components.
 */
export interface BackendConnectionState {
  status: ConnectionStatus;
  data: HealthResponse | null;
  errorMessage: string | null;
  lastCheckedAt: Date | null;
}
