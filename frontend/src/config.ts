/**
 * Centralized Frontend Configuration (`frontend/src/config.ts`)
 * =============================================================
 *
 * Overview:
 * Centralizes every configurable URL, API route path, timeout, stage descriptor,
 * demo sample text, and semantic status color token for the **What Got Lost?**
 * React frontend. Ensures zero magic strings or scattered model/endpoint
 * constants across UI components.
 *
 * Use Cases:
 * 1. Backend Endpoint Resolution: Supplies `apiBaseUrl` and typed endpoint
 *    builders for health, topics, custom topic generation, evaluation,
 *    follow-up probing, and comparison.
 * 2. Guided 7-Stage Navigation: Defines the canonical `LEARNING_STAGES` order
 *    (`Landing → Topic → Explain → Analyze → Recover → Re-explain → Compare`)
 *    rendered by `StageStepper`.
 * 3. Live Demo Reliability: Stores `heroTopicId` (`db-normalization`),
 *    `heroRecoveryConceptId` (`update_anomaly`), `hinglishDemoSample`,
 *    `recoveryAnswerSample`, and `revisedDemoSample` so noisy venues never stall.
 * 4. Semantic Status Tokens: Maps every `ConceptStatus` to its editorial hex
 *    color (`#10B981`, `#F59E0B`, `#F43F5E`, `#EA580C`, `#0D9488`) and badge classes.
 */

import type { ConceptStatus, LearningStageId } from "./types/assessment";

export const APP_CONFIG = {
  /** Primary application title. */
  appTitle: "What Got Lost?",

  /** Editorial hero tagline on the Landing stage. */
  heroTagline: "You understood it. But did your explanation capture it?",

  /** Base URL of the FastAPI backend service. */
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
    "http://localhost:8000",

  /** Relative API paths matching FastAPI routes. */
  endpoints: {
    health: "/api/health",
    topics: "/api/topics",
    customTopic: "/api/topics/custom",
    evaluate: "/api/evaluate",
    diagnoseFollowUp: "/api/diagnose-followup",
    compare: "/api/compare",
  },

  /** Interval in milliseconds between automatic `/api/health` checks. */
  healthPollIntervalMs: 12_000,

  /** Timeout in milliseconds for lightweight metadata/health requests. */
  requestTimeoutMs: 8_000,

  /** Timeout in milliseconds for Gemini AI evaluation & generation calls. */
  aiRequestTimeoutMs: 90_000,

  /** Default academic depth when generating custom topics. */
  defaultAcademicLevel: "undergraduate",

  /** Highlighted seed topic recommended for the flagship demo. */
  heroTopicId: "db-normalization",

  /** Primary concept ID showcased in the `db-normalization` diagnostic probe. */
  heroRecoveryConceptId: "update_anomaly",

  /** Quick-fill Hinglish explanation sample for Stage 3 (`db-normalization`). */
  hinglishDemoSample:
    "Normalization mein hum tables ko divide karte hain taaki repeated data kam ho aur database properly manage ho.",

  /** Quick-fill recovery follow-up answer sample for Stage 5 (`update_anomaly`). */
  recoveryAnswerSample:
    "Some rows will have the old address and others will have the new address, so the data becomes inconsistent.",

  /** Quick-fill revised explanation sample for Stage 6 (`db-normalization`). */
  revisedDemoSample:
    "Normalization mein hum ek bade table ko primary aur foreign keys ke through smaller tables mein decompose karte hain taaki duplicate data kam ho. Agar repeated data rahega toh update anomaly aayegi—jaise ek row mein address update hua aur baaki rows mein purana reh gaya toh data inconsistent ho jayega—aur insertion ya deletion anomalies bhi hoti hain. Functional dependencies ke basis par hum 1NF, 2NF, 3NF aur BCNF apply karte hain.",
} as const;

export interface StageDescriptor {
  id: LearningStageId;
  stepNumber: number;
  label: string;
}

/**
 * Canonical 7-stage teach-back workflow displayed in `StageStepper`.
 */
export const LEARNING_STAGES: readonly StageDescriptor[] = [
  { id: "landing", stepNumber: 1, label: "Landing" },
  { id: "topic", stepNumber: 2, label: "Topic" },
  { id: "explain", stepNumber: 3, label: "Explain" },
  { id: "analyze", stepNumber: 4, label: "Analyze" },
  { id: "recover", stepNumber: 5, label: "Recover" },
  { id: "re-explain", stepNumber: 6, label: "Re-explain" },
  { id: "compare", stepNumber: 7, label: "Compare" },
] as const;

export interface StatusVisualToken {
  label: string;
  hex: string;
  dotClass: string;
  badgeClass: string;
}

/**
 * Semantic color tokens for concept diagnostic statuses.
 */
export const STATUS_VISUAL_TOKENS: Record<ConceptStatus, StatusVisualToken> = {
  captured: {
    label: "Captured",
    hex: "#10B981",
    dotClass: "bg-[#10B981]",
    badgeClass: "border-[#10B981]/30 bg-[#10B981]/10 text-[#065F46]",
  },
  partial: {
    label: "Partial",
    hex: "#F59E0B",
    dotClass: "bg-[#F59E0B]",
    badgeClass: "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#92400E]",
  },
  lost: {
    label: "Lost",
    hex: "#F43F5E",
    dotClass: "bg-[#F43F5E]",
    badgeClass: "border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#9F1239]",
  },
  misunderstood: {
    label: "Misunderstood",
    hex: "#EA580C",
    dotClass: "bg-[#EA580C]",
    badgeClass: "border-[#EA580C]/30 bg-[#EA580C]/10 text-[#9A3412]",
  },
  recovered: {
    label: "Recovered",
    hex: "#0D9488",
    dotClass: "bg-[#0D9488]",
    badgeClass: "border-[#0D9488]/35 bg-[#0D9488]/12 text-[#115E59]",
  },
};

/**
 * Resolve the full URL for a relative backend API path.
 */
export function buildApiUrl(path: string): string {
  return `${APP_CONFIG.apiBaseUrl}${path}`;
}

/**
 * Resolve the full URL for the backend `/api/health` endpoint.
 */
export function getHealthEndpointUrl(): string {
  return buildApiUrl(APP_CONFIG.endpoints.health);
}
