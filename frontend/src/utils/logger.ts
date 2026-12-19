/**
 * Safe Frontend Call Logger (`frontend/src/utils/logger.ts`)
 * ==========================================================
 *
 * Overview:
 * Provides structured `INFO`-level function call logging (`console.info`) for
 * frontend services, hooks, and UI interactions in **What Got Lost?**. Mirrors
 * the backend's observability discipline by redacting sensitive keys (such as
 * API keys or tokens) and stripping inline binary/base64 media payloads (such
 * as future `Blob`, `ArrayBuffer`, or data-URI audio recordings).
 *
 * Use Cases:
 * 1. API Client Tracing: Logs outgoing calls (`fetchBackendHealth`) with
 *    resolved URLs and timeout parameters.
 * 2. Hook & User Action Diagnostics: Logs manual connection re-checks and
 *    state transitions in browser developer tools without cluttering or
 *    exposing raw media buffers.
 */

const SENSITIVE_KEY_PARTS = ["api_key", "apikey", "secret", "token", "authorization", "password"];
const MAX_PREVIEW_STRING_LENGTH = 500;

/**
 * Check whether a property name may hold sensitive credential material.
 */
function isSensitiveKey(keyName?: string): boolean {
  if (!keyName) {
    return false;
  }
  const lower = keyName.toLowerCase();
  return SENSITIVE_KEY_PARTS.some((part) => lower.includes(part));
}

/**
 * Recursively sanitize parameters before logging to the browser console.
 */
export function sanitizeForLog(value: unknown, keyName?: string): unknown {
  if (isSensitiveKey(keyName)) {
    return "[REDACTED]";
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return `<stripped Blob: ${value.size} bytes, type=${value.type || "unknown"}>`;
  }
  if (value instanceof ArrayBuffer) {
    return `<stripped ArrayBuffer: ${value.byteLength} bytes>`;
  }
  if (typeof value === "string") {
    if (value.startsWith("data:") && value.includes(";base64,")) {
      return `<stripped inline data URI: ${value.length} chars>`;
    }
    if (value.length > MAX_PREVIEW_STRING_LENGTH && !value.slice(0, 120).includes(" ")) {
      return `<stripped inline payload: ${value.length} chars>`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForLog(item, keyName));
  }
  if (value !== null && typeof value === "object") {
    const sanitizedRecord: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      sanitizedRecord[k] = sanitizeForLog(v, k);
    }
    return sanitizedRecord;
  }
  return value;
}

/**
 * Log a function invocation and its sanitized parameters at INFO level.
 */
export function logFunctionCall(
  functionName: string,
  params: Record<string, unknown> = {},
): void {
  console.info(`[INFO] CALL ${functionName}`, sanitizeForLog(params));
}
