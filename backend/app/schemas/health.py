"""
Health Check Schema (`backend.app.schemas.health`)
==================================================

Overview
--------
Defines the Pydantic response contract returned by `GET /api/health`. Designed
specifically to let the React frontend's live connection indicator and local
developers verify backend liveness, active Gemini model configuration, and
whether a non-placeholder `GEMINI_API_KEY` is present—strictly as a boolean.

Use Cases
---------
1. **Frontend Live Connection Indicator**: Supplies the React UI with `status`,
   `gemini_model`, and `gemini_api_key_configured` so learners/judges immediately
   see whether the backend and Tier 3 Gemini key are ready.
2. **Local Setup Verification**: Confirms `.env` changes took effect without
   ever returning or logging raw secret strings.
3. **Automated Smoke / Readiness Checks**: Gives CI and local startup probes a
   predictable JSON schema to validate service health.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Response payload for the `GET /api/health` readiness endpoint."""

    status: Literal["ok"] = Field(
        default="ok",
        description="Overall HTTP service liveness status.",
    )
    service: str = Field(
        description="Human-readable application service name.",
    )
    version: str = Field(
        description="Semantic version of the backend API.",
    )
    gemini_model: str = Field(
        description="Configured Gemini model identifier loaded from centralized config.",
    )
    gemini_api_key_configured: bool = Field(
        description="Boolean flag indicating whether a non-placeholder GEMINI_API_KEY is present (never exposes the key).",
    )
