"""
Safe Function & GenAI Call Logging Utilities (`backend.app.logging_utils`)
==========================================================================

Overview
--------
Provides centralized, security-hardened observability utilities for the
**What Got Lost?** backend. Every application function call and every Google
GenAI SDK interaction is logged at the `INFO` level with full visibility into
parameters, model selection, prompts, generation configuration, and parsed
outputs—while strictly stripping inline binary/base64 media payloads and
redacting sensitive credentials (such as `GEMINI_API_KEY`).

Use Cases
---------
1. **Automatic Function Call Tracing (`@log_call`)**:
   Decorates synchronous and asynchronous Python functions (route handlers,
   configuration loaders, domain services) so every invocation logs its bound
   parameter names and sanitized values at `INFO` level.
2. **GenAI Interaction Auditing (`log_genai_call`)**:
   Logs every Gemini API request and response with `model`, `prompt`, `config`,
   and `output` fields so developers can debug teach-back rubrics, structured
   JSON schemas, and multilingual prompts during the sprint without dumping raw
   audio waveforms or base64 blobs to stdout.
3. **Secret & Inline-Data Sanitization (`sanitize_for_log`)**:
   Prevents accidental leakage of API keys, authorization headers, `SecretStr`
   instances, raw `bytes` buffers, or inline media `data` fields across logs
   and smoke-test diagnostics.
"""

from __future__ import annotations

import functools
import inspect
import logging
import sys
from typing import Any, Callable, TypeVar

from pydantic import BaseModel, SecretStr

LOGGER_NAME = "what_got_lost"

SENSITIVE_KEY_SUBSTRINGS: tuple[str, ...] = (
    "api_key",
    "apikey",
    "secret",
    "password",
    "token",
    "authorization",
)

INLINE_DATA_KEYS: frozenset[str] = frozenset(
    {
        "data",
        "inline_data",
        "audio_bytes",
        "raw_bytes",
        "b64_json",
    }
)

MAX_STRING_PREVIEW_LEN = 2000

F = TypeVar("F", bound=Callable[..., Any])


def _is_sensitive_key(key_name: str | None) -> bool:
    """Return True if a parameter or dictionary key name represents a secret."""
    if not key_name:
        return False
    lowered = key_name.lower()
    return any(marker in lowered for marker in SENSITIVE_KEY_SUBSTRINGS)


def _looks_like_base64_blob(value: str) -> bool:
    """Heuristically detect large inline base64 or data-URI media strings."""
    if value.startswith("data:") and ";base64," in value:
        return True
    if len(value) > MAX_STRING_PREVIEW_LEN and " " not in value[:256]:
        return True
    return False


def sanitize_for_log(value: Any, key_name: str | None = None) -> Any:
    """Recursively sanitize a value for safe INFO logging.

    Redacts secret keys/SecretStr values and strips inline binary or base64
    media payloads while preserving structured text, JSON schemas, and metadata.
    """
    if _is_sensitive_key(key_name):
        return "[REDACTED]"

    if isinstance(value, SecretStr):
        return "[REDACTED]"

    if isinstance(value, (bytes, bytearray, memoryview)):
        return f"<stripped inline bytes: {len(value)} bytes>"

    if hasattr(value, "filename") and hasattr(value, "content_type") and hasattr(value, "read"):
        return {
            "upload_filename": getattr(value, "filename", None),
            "content_type": getattr(value, "content_type", None),
        }

    if isinstance(value, str):
        if key_name in INLINE_DATA_KEYS:
            return f"<stripped inline data: {len(value)} chars>"
        if _looks_like_base64_blob(value):
            return f"<stripped base64/inline payload: {len(value)} chars>"
        return value

    if isinstance(value, BaseModel):
        dumped: dict[str, Any] = {}
        for field_name in value.__class__.model_fields:
            field_val = getattr(value, field_name)
            dumped[field_name] = sanitize_for_log(field_val, key_name=field_name)
        return dumped

    if isinstance(value, dict):
        return {
            str(k): sanitize_for_log(v, key_name=str(k))
            for k, v in value.items()
        }

    if isinstance(value, (list, tuple, set)):
        return [sanitize_for_log(item, key_name=key_name) for item in value]

    return value


def get_logger(name: str = LOGGER_NAME) -> logging.Logger:
    """Return a named application logger instance."""
    return logging.getLogger(name)


def configure_logging(log_level: str = "INFO") -> logging.Logger:
    """Configure root/application console logging safely once per process."""
    logger = get_logger(LOGGER_NAME)
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    logger.setLevel(numeric_level)

    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setLevel(numeric_level)
        formatter = logging.Formatter(
            fmt="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
        logger.propagate = False

    logger.info(
        "CALL configure_logging | params=%s",
        {"log_level": log_level.upper()},
    )
    return logger


def _bind_sanitized_args(
    func: Callable[..., Any],
    args: tuple[Any, ...],
    kwargs: dict[str, Any],
) -> dict[str, Any]:
    """Bind positional and keyword arguments to parameter names and sanitize them."""
    try:
        bound = inspect.signature(func).bind_partial(*args, **kwargs)
        bound.apply_defaults()
        return {
            param_name: sanitize_for_log(param_val, key_name=param_name)
            for param_name, param_val in bound.arguments.items()
        }
    except Exception:
        return {
            "args": sanitize_for_log(args),
            "kwargs": sanitize_for_log(kwargs),
        }


def log_call(func: F) -> F:
    """Decorator that logs every sync or async function call and its sanitized parameters at INFO."""
    qualname = f"{func.__module__}.{func.__qualname__}"

    if inspect.iscoroutinefunction(func):

        @functools.wraps(func)
        async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
            sanitized_params = _bind_sanitized_args(func, args, kwargs)
            get_logger().info("CALL %s | params=%s", qualname, sanitized_params)
            return await func(*args, **kwargs)

        return async_wrapper  # type: ignore[return-value]

    @functools.wraps(func)
    def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
        sanitized_params = _bind_sanitized_args(func, args, kwargs)
        get_logger().info("CALL %s | params=%s", qualname, sanitized_params)
        return func(*args, **kwargs)

    return sync_wrapper  # type: ignore[return-value]


@log_call
def log_genai_call(
    *,
    model: str,
    prompt: Any,
    config: Any,
    output: Any = None,
    error: str | None = None,
) -> None:
    """Log a Google GenAI SDK call with model, prompt, config, and output (stripping inline data)."""
    payload = {
        "model": sanitize_for_log(model, key_name="model"),
        "prompt": sanitize_for_log(prompt, key_name="prompt"),
        "config": sanitize_for_log(config, key_name="config"),
        "output": sanitize_for_log(output, key_name="output"),
    }
    if error is not None:
        payload["error"] = sanitize_for_log(error, key_name="error")

    get_logger().info("GENAI_CALL | details=%s", payload)
