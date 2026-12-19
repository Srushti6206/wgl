"""
Gemini Structured-Output Smoke Test (`backend/scripts/smoke_test_gemini.py`)
============================================================================

Overview
--------
Standalone CLI verification script for **What Got Lost?** that validates
end-to-end connectivity with the Google Gemini Interactions API using the
official `google-genai` SDK (>= 3.8.0) and Pydantic structured JSON output.
Reads `GEMINI_API_KEY` and `GEMINI_MODEL` from centralized backend configuration
(`backend/app/config.py`) and logs both function calls and the full GenAI
request/response metadata via `backend/app/logging_utils.py`—without ever
logging or printing the API key.

Use Cases
---------
1. **Milestone 1 Credential & Model Verification**: Confirms after pasting a
   real Tier 3 `GEMINI_API_KEY` into `backend/.env` that the configured default
   model (`gemini-helium`) accepts an Interactions API call and returns JSON
   conforming strictly to a Pydantic schema.
2. **Model Availability Diagnostics (404 / Unavailable Handling)**: If a model
   ID returns HTTP 404, 403, or any `APIError`, prints a clear, actionable
   diagnostic detailing the exact failure status/message alongside verified
   candidate model IDs from `CANDIDATE_GEMINI_MODELS`.
3. **Ad-Hoc Model Comparison (`--model`)**: Allows testing an alternate model
   identifier (e.g., `python scripts/smoke_test_gemini.py --model gemini-4-neon`)
   before committing it to `backend/.env`.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# Ensure `backend/` is on sys.path whether invoked from repo root or `backend/`
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from google import genai  # noqa: E402
from google.genai import errors as genai_errors  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from app.config import (  # noqa: E402
    CANDIDATE_GEMINI_MODELS,
    get_settings,
    is_gemini_key_configured,
)
from app.logging_utils import log_call, log_genai_call  # noqa: E402

SMOKE_TEST_PROMPT: str = (
    "In one sentence, explain photosynthesis as if teaching a curious 12-year-old, "
    "and list two key concepts that must not get lost in a teach-back explanation."
)


class SmokeTestTeachBackSample(BaseModel):
    """Structured JSON schema used to verify Gemini Interactions API structured output."""

    topic: str = Field(description="Name of the scientific or educational concept.")
    one_sentence_summary: str = Field(
        description="Clear one-sentence explanation suitable for a 12-year-old learner."
    )
    key_concepts: list[str] = Field(
        description="Two core concepts that must not get lost when a student explains this topic."
    )
    ready_for_teach_back: bool = Field(
        description="Set to true when the summary and key concepts are complete."
    )


@log_call
def parse_cli_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse optional command-line arguments for overriding the target Gemini model."""
    parser = argparse.ArgumentParser(
        description="Run a single structured-JSON Gemini API smoke test."
    )
    parser.add_argument(
        "--model",
        type=str,
        default=None,
        help="Optional Gemini model ID override (defaults to GEMINI_MODEL in backend/.env).",
    )
    return parser.parse_args(argv)


@log_call
def run_smoke_test(model_override: str | None = None) -> int:
    """Execute a single structured JSON call against Gemini and print the parsed Pydantic model.

    Returns process exit code `0` on success, or non-zero with clear diagnostics on failure.
    """
    settings = get_settings()
    target_model = (model_override or settings.gemini_model).strip()

    if not is_gemini_key_configured(settings):
        print(
            "\n[CONFIGURATION REQUIRED] GEMINI_API_KEY is missing or still set to a placeholder "
            "in backend/.env.\n"
            "  1. Open backend/.env and paste your real Tier 3 Gemini API key.\n"
            "  2. Re-run: backend\\.venv\\Scripts\\python.exe backend\\scripts\\smoke_test_gemini.py\n"
        )
        return 2

    response_format_config = {
        "type": "text",
        "mime_type": "application/json",
        "schema": SmokeTestTeachBackSample.model_json_schema(),
    }

    client = genai.Client(api_key=settings.gemini_api_key.get_secret_value())

    try:
        interaction = client.interactions.create(
            model=target_model,
            input=SMOKE_TEST_PROMPT,
            response_format=response_format_config,
        )
        raw_output_text = interaction.output_text or ""

        log_genai_call(
            model=target_model,
            prompt=SMOKE_TEST_PROMPT,
            config={"response_format": response_format_config},
            output=raw_output_text,
        )

        if not raw_output_text:
            print(
                f"\n[SMOKE TEST FAILED] Model '{target_model}' returned an empty output_text."
            )
            return 1

        parsed_result = SmokeTestTeachBackSample.model_validate_json(raw_output_text)

        print("\n=== Gemini Structured Output Smoke Test: SUCCESS ===")
        print(f"Model Verified : {target_model}")
        print(f"Interaction ID : {interaction.id}")
        print("Parsed Pydantic Result:")
        print(parsed_result.model_dump_json(indent=2))
        return 0

    except genai_errors.APIError as api_err:
        status_code = getattr(api_err, "code", "unknown")
        error_summary = f"HTTP/API {status_code}: {api_err}"
        log_genai_call(
            model=target_model,
            prompt=SMOKE_TEST_PROMPT,
            config={"response_format": response_format_config},
            output=None,
            error=error_summary,
        )
        print("\n=== Gemini Structured Output Smoke Test: MODEL / API ERROR ===")
        print(f"Attempted Model : {target_model}")
        print(f"Status Code     : {status_code}")
        print(f"Failure Details : {api_err}")
        print(
            "\nIf this model ID is unavailable or returned 404 on your account/tier, "
            "try one of these verified Gemini model IDs (via --model or GEMINI_MODEL in backend/.env):"
        )
        for candidate in CANDIDATE_GEMINI_MODELS:
            marker = " (current target)" if candidate == target_model else ""
            print(f"  - {candidate}{marker}")
        return 1

    except Exception as unexpected_err:
        log_genai_call(
            model=target_model,
            prompt=SMOKE_TEST_PROMPT,
            config={"response_format": response_format_config},
            output=None,
            error=str(unexpected_err),
        )
        print("\n=== Gemini Structured Output Smoke Test: UNEXPECTED ERROR ===")
        print(f"Attempted Model : {target_model}")
        print(f"Error Type      : {type(unexpected_err).__name__}")
        print(f"Failure Details : {unexpected_err}")
        return 1


if __name__ == "__main__":
    cli_args = parse_cli_args()
    sys.exit(run_smoke_test(model_override=cli_args.model))
