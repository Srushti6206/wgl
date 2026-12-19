"""
Health Endpoint Route (`backend.app.routes.health`)
===================================================

Overview
--------
Implements the `GET /api/health` HTTP endpoint for **What Got Lost?**. Reports
application liveness, semantic version, the active Gemini model ID from
centralized configuration, and a strict boolean (`gemini_api_key_configured`)
indicating whether `GEMINI_API_KEY` has been populated with a real value.

Use Cases
---------
1. **Frontend Startup & Polling**: Called by the React starter app's live
   connection badge to confirm CORS connectivity and backend readiness.
2. **Safe Credential Presence Check**: Lets developers confirm `backend/.env`
   was loaded properly without ever exposing or logging the API key.
3. **Model Configuration Inspection**: Displays which Gemini model ID (default
   `gemini-helium`) the backend is currently configured to invoke.
"""

from __future__ import annotations

from fastapi import APIRouter

from ..config import get_settings, is_gemini_key_configured
from ..logging_utils import log_call
from ..schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check backend health and Gemini configuration readiness",
)
@log_call
async def get_health() -> HealthResponse:
    """Return service status, configured Gemini model name, and boolean API key presence."""
    settings = get_settings()
    key_present = is_gemini_key_configured(settings)
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        gemini_model=settings.gemini_model,
        gemini_api_key_configured=key_present,
    )
