"""
FastAPI Application Entrypoint (`backend.app.main`)
===================================================

Overview
--------
Constructs and configures the ASGI FastAPI application for **What Got Lost?**,
a multilingual, voice-first AI teach-back learning companion. Wires together
centralized settings (`config.py`), safe `INFO`-level function/GenAI logging
(`logging_utils.py`), CORS middleware for the React + Vite frontend, and modular
feature routers (`routes/health.py`).

Use Cases
---------
1. **Local Development Server**: Launched via Uvicorn (`uvicorn app.main:app --reload`)
   to serve REST endpoints under `/api` on `http://localhost:8000`.
2. **Cross-Origin Browser Access**: Applies strict CORS allowlists from
   `ALLOWED_ORIGINS` (default `http://localhost:5173`) so the frontend can call
   `/api/health` and future learning-loop endpoints securely.
3. **Application Factory (`create_app`)**: Enables clean instantiation in tests
   and standalone verification scripts without global side-effect collisions.
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings, is_gemini_key_configured
from .logging_utils import get_logger, log_call
from .routes.assessment import router as assessment_router
from .routes.health import router as health_router


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    """Log safe startup and shutdown diagnostics when the ASGI server starts and stops."""
    settings = get_settings()
    logger = get_logger()
    logger.info(
        "STARTUP %s v%s | model=%s | api_key_configured=%s | allowed_origins=%s",
        settings.app_name,
        settings.app_version,
        settings.gemini_model,
        is_gemini_key_configured(settings),
        settings.allowed_origins,
    )
    yield
    logger.info("SHUTDOWN %s", settings.app_name)


@log_call
def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance with CORS and routers."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Multilingual, voice-first AI teach-back learning companion "
            "(Google Gemini 4 Sprint — Education Track)."
        ),
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix=settings.api_prefix)
    application.include_router(assessment_router, prefix=settings.api_prefix)
    return application


app: FastAPI = create_app()
