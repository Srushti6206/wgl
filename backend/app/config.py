"""
Centralized Backend Configuration (`backend.app.config`)
========================================================

Overview
--------
Centralizes every configurable setting, model identifier, CORS policy, file path,
and default constant for the **What Got Lost?** backend in a single module.
Reads environment variables from `backend/.env` (when present) using
`python-dotenv` and validates them into an immutable `AppSettings` model.

Security Guarantees
-------------------
- `GEMINI_API_KEY` is stored exclusively as a Pydantic `SecretStr` and is never
  written to logs, returned in HTTP responses, or exposed in `repr()` output.
- Placeholder values (such as `your_api_key_here`) are detected safely so health
  endpoints and CLI smoke tests can report key readiness as a boolean without
  revealing any characters of the key.

Use Cases
---------
1. **Model Selection Management**: Centralizes `DEFAULT_GEMINI_MODEL`
   (`gemini-helium`, verified via `gemini-api-dev` as the active replacement for
   deprecated `gemini-2.5-flash`) along with reference constants for alternative
   verified Gemini models so model upgrades happen in one place.
2. **CORS & Server Configuration**: Parses comma-separated `ALLOWED_ORIGINS`
   from `.env` so the Vite frontend (`http://localhost:5173`) can call FastAPI
   endpoints cleanly during local development.
3. **Health & Diagnostic Readiness Checks**: Provides `is_gemini_key_configured`
   to let `/api/health` and `smoke_test_gemini.py` verify whether a real API key
   has been supplied.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field, SecretStr

from .logging_utils import configure_logging, log_call

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BACKEND_ROOT_DIR: Path = Path(__file__).resolve().parent.parent
ENV_FILE_PATH: Path = BACKEND_ROOT_DIR / ".env"

# ---------------------------------------------------------------------------
# Centralized Application & Model Constants
# ---------------------------------------------------------------------------
APP_NAME: str = "What Got Lost? API"
APP_VERSION: str = "0.2.0"
API_PREFIX: str = "/api"

# Verified current default model from gemini-api-dev skill (replaces deprecated gemini-2.5-flash)
DEFAULT_GEMINI_MODEL: str = "gemini-helium"

# Candidate current & fallback Gemini model IDs for reference / smoke-test diagnostics
CANDIDATE_GEMINI_MODELS: tuple[str, ...] = (
    "gemini-helium",
    "gemini-3.5-flash-lite",
    "gemini-4-neon",
    "gemini-4-carbon",
)

# Centralized Assessment & Audio Upload Configuration
DEFAULT_ACADEMIC_LEVEL: str = "undergraduate"
DEFAULT_AUDIO_MIME_TYPE: str = "audio/webm"
MAX_AUDIO_UPLOAD_BYTES: int = 18 * 1024 * 1024  # 18 MB ceiling (under 20 MB inline limit)
SUPPORTED_AUDIO_MIME_TYPES: frozenset[str] = frozenset(
    {
        "audio/wav",
        "audio/x-wav",
        "audio/mp3",
        "audio/mpeg",
        "audio/aiff",
        "audio/aac",
        "audio/ogg",
        "audio/flac",
        "audio/m4a",
        "audio/mp4",
        "audio/opus",
        "audio/webm",
        "audio/l16",
    }
)

DEFAULT_ALLOWED_ORIGINS: str = "http://localhost:5173"
DEFAULT_LOG_LEVEL: str = "INFO"

PLACEHOLDER_KEY_VALUES: frozenset[str] = frozenset(
    {
        "",
        "your_api_key_here",
        "replace_me",
        "changeme",
        "insert_your_api_key_here",
    }
)


class AppSettings(BaseModel):
    """Validated, centralized runtime configuration for the FastAPI backend."""

    app_name: str = Field(default=APP_NAME, description="Human-readable service title.")
    app_version: str = Field(default=APP_VERSION, description="Semantic version of the API.")
    api_prefix: str = Field(default=API_PREFIX, description="Base URL prefix for API routes.")
    gemini_api_key: SecretStr = Field(
        default=SecretStr(""),
        description="Google Gemini API key stored as SecretStr so it is never logged.",
    )
    gemini_model: str = Field(
        default=DEFAULT_GEMINI_MODEL,
        description="Configured Gemini model identifier used for GenAI requests.",
    )
    allowed_origins: list[str] = Field(
        default_factory=lambda: [DEFAULT_ALLOWED_ORIGINS],
        description="Allowed CORS origins for browser clients.",
    )
    log_level: str = Field(
        default=DEFAULT_LOG_LEVEL,
        description="Application logging verbosity level.",
    )


@log_call
def parse_allowed_origins(raw_origins: str) -> list[str]:
    """Parse a comma-separated ALLOWED_ORIGINS string into a clean list of origin URLs."""
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or [DEFAULT_ALLOWED_ORIGINS]


@log_call
def is_gemini_key_configured(settings: AppSettings) -> bool:
    """Return True if GEMINI_API_KEY is non-empty and not a placeholder string.

    Never logs or returns any portion of the underlying secret value.
    """
    raw_value = settings.gemini_api_key.get_secret_value().strip()
    if not raw_value:
        return False
    return raw_value.lower() not in PLACEHOLDER_KEY_VALUES


@lru_cache(maxsize=1)
@log_call
def get_settings() -> AppSettings:
    """Load `backend/.env`, initialize safe logging, and return cached `AppSettings`."""
    load_dotenv(dotenv_path=ENV_FILE_PATH, override=False)

    log_level = os.getenv("LOG_LEVEL", DEFAULT_LOG_LEVEL).strip() or DEFAULT_LOG_LEVEL
    configure_logging(log_level=log_level)

    raw_origins = os.getenv("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS)
    gemini_model = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL
    raw_api_key = os.getenv("GEMINI_API_KEY", "")

    return AppSettings(
        gemini_api_key=SecretStr(raw_api_key),
        gemini_model=gemini_model,
        allowed_origins=parse_allowed_origins(raw_origins),
        log_level=log_level.upper(),
    )
