/**
 * Assessment & Teach-Back API Client (`frontend/src/services/assessmentApi.ts`)
 * =============================================================================
 *
 * Overview:
 * Provides strongly typed fetch helpers for all six assessment endpoints exposed
 * by the **What Got Lost?** FastAPI backend. Uses centralized endpoint paths and
 * timeouts from `config.ts`, surfaces structured FastAPI `detail` error messages
 * cleanly for inline UI display, and logs every invocation via `logFunctionCall`
 * (automatically stripping raw audio `Blob` payloads inside `FormData`).
 *
 * Implemented API Helpers:
 * 1. `fetchTopics()` — `GET /api/topics`
 * 2. `fetchTopicModel(topicId)` — `GET /api/topics/{topic_id}`
 * 3. `generateCustomTopic(topicName, level)` — `POST /api/topics/custom`
 * 4. `evaluateExplanation(formData)` — `POST /api/evaluate`
 * 5. `submitFollowUp(formData)` — `POST /api/diagnose-followup`
 * 6. `compareExplanations(payload)` — `POST /api/compare`
 */

import { APP_CONFIG, buildApiUrl } from "../config";
import type {
  CompareRequestPayload,
  ComparisonResponse,
  EvaluationResponse,
  FollowUpEvaluationResponse,
  ReferenceModel,
  TopicSummary,
} from "../types/assessment";
import { logFunctionCall } from "../utils/logger";

/**
 * Extract a clean human-readable error message from a non-2xx FastAPI response.
 */
async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const errorJson = (await response.json()) as { detail?: unknown };
    if (typeof errorJson.detail === "string" && errorJson.detail.trim()) {
      return errorJson.detail;
    }
    if (errorJson.detail) {
      return JSON.stringify(errorJson.detail);
    }
  } catch {
    // Fall back to HTTP status text if response body is not JSON
  }
  return `Request failed with HTTP ${response.status} ${response.statusText}`.trim();
}

/**
 * Execute a fetch request with an `AbortController` timeout and typed JSON parsing.
 */
async function requestJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      const detailMessage = await parseErrorMessage(response);
      throw new Error(detailMessage);
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "The request timed out while waiting for the server. Please try again.",
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timerId);
  }
}

/**
 * Fetch the list of curated seed topics (`GET /api/topics`).
 */
export async function fetchTopics(): Promise<TopicSummary[]> {
  const url = buildApiUrl(APP_CONFIG.endpoints.topics);
  logFunctionCall("fetchTopics", { url });
  return requestJson<TopicSummary[]>(
    url,
    {
      method: "GET",
      headers: { Accept: "application/json" },
    },
    APP_CONFIG.requestTimeoutMs,
  );
}

/**
 * Fetch the full `ReferenceModel` rubric for a curated seed topic (`GET /api/topics/{topic_id}`).
 */
export async function fetchTopicModel(topicId: string): Promise<ReferenceModel> {
  const encodedId = encodeURIComponent(topicId.trim());
  const url = buildApiUrl(`${APP_CONFIG.endpoints.topics}/${encodedId}`);
  logFunctionCall("fetchTopicModel", { topicId, url });
  return requestJson<ReferenceModel>(
    url,
    {
      method: "GET",
      headers: { Accept: "application/json" },
    },
    APP_CONFIG.requestTimeoutMs,
  );
}

/**
 * Generate a custom `ReferenceModel` rubric via Gemini (`POST /api/topics/custom`).
 */
export async function generateCustomTopic(
  topicName: string,
  level: string = APP_CONFIG.defaultAcademicLevel,
): Promise<ReferenceModel> {
  const url = buildApiUrl(APP_CONFIG.endpoints.customTopic);
  const body = { topic_name: topicName.trim(), level: level.trim() };
  logFunctionCall("generateCustomTopic", { url, ...body });

  return requestJson<ReferenceModel>(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    },
    APP_CONFIG.aiRequestTimeoutMs,
  );
}

/**
 * Submit a multipart text and/or audio teach-back explanation (`POST /api/evaluate`).
 */
export async function evaluateExplanation(
  formData: FormData,
): Promise<EvaluationResponse> {
  const url = buildApiUrl(APP_CONFIG.endpoints.evaluate);
  logFunctionCall("evaluateExplanation", { url, formData });

  return requestJson<EvaluationResponse>(
    url,
    {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    },
    APP_CONFIG.aiRequestTimeoutMs,
  );
}

/**
 * Submit a multipart text and/or audio diagnostic follow-up answer (`POST /api/diagnose-followup`).
 */
export async function submitFollowUp(
  formData: FormData,
): Promise<FollowUpEvaluationResponse> {
  const url = buildApiUrl(APP_CONFIG.endpoints.diagnoseFollowUp);
  logFunctionCall("submitFollowUp", { url, formData });

  return requestJson<FollowUpEvaluationResponse>(
    url,
    {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    },
    APP_CONFIG.aiRequestTimeoutMs,
  );
}

/**
 * Compare initial and revised concept evaluations (`POST /api/compare`).
 */
export async function compareExplanations(
  payload: CompareRequestPayload,
): Promise<ComparisonResponse> {
  const url = buildApiUrl(APP_CONFIG.endpoints.compare);
  logFunctionCall("compareExplanations", {
    url,
    topic_id: payload.topic_id,
    initialCount: payload.initial_evaluations.length,
    revisedCount: payload.revised_evaluations.length,
    hasCustomReference: Boolean(payload.custom_reference_json),
  });

  return requestJson<ComparisonResponse>(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    },
    APP_CONFIG.aiRequestTimeoutMs,
  );
}
