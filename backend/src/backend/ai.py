"""The one place that calls the LLM (Gemini) for structured JSON, shared by import, refine, tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import json
import threading
from functools import cache
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

from .config import settings

M = TypeVar("M", bound=BaseModel)

# Gemini's free tier often answers 503 "high demand"; retry transient 5xx a few times. Never 429: a spent quota stays spent.
GEMINI_RETRY = types.HttpRetryOptions(attempts=4, http_status_codes=[500, 502, 503, 504])


@cache
def _client(timeout_s: float) -> genai.Client:
    return genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=int(timeout_s * 1000), retry_options=GEMINI_RETRY),
    )


_made = threading.Lock()


def gemini(timeout_s: float) -> genai.Client:
    """A shared client per timeout, so calls reuse its connections instead of a new TLS handshake each. Made under a
    lock: two first calls at once each made one, the cache kept the second, and the first, held only through
    `.models`, was collected mid-request, its `__del__` closing the connection under it (a 500)."""
    with _made:
        return _client(timeout_s)


def generate_json(*, system: str, contents: str | list, schema: dict, max_tokens: int, timeout_s: float) -> tuple[str | None, int | None]:
    """The model's JSON text and the tokens used. Errors (APIError, httpx errors) propagate for the route's 502."""
    config = types.GenerateContentConfig(
        system_instruction=system,
        response_mime_type="application/json",
        response_json_schema=schema,
        max_output_tokens=max_tokens,
    )
    result = gemini(timeout_s).models.generate_content(model=settings.gemini_model, config=config, contents=contents)
    tokens = result.usage_metadata.total_token_count if result.usage_metadata else None
    return result.text, tokens


def fit(model: type[M], text: str) -> M:
    """The model's JSON as `model`, repaired where only a cap or a pattern rejects it. One long bullet or a year-only
    date used to fail the whole call with a 502, and the user's retry the same way. A string or list over its cap is
    cut to it; a date that isn't YYYY-MM clears both dates of its entry (a null end alone would print "Present").
    Any other error raises ValueError (ValidationError is one), as strict validation did."""
    data = json.loads(text)
    for _ in range(20):
        try:
            return model.model_validate(data)
        except ValidationError as e:
            for err in reversed(e.errors()):  # deepest and last first, so cutting a list doesn't shift what follows
                *path, key = err["loc"]
                cap = (err.get("ctx") or {}).get("max_length")
                try:
                    parent = data
                    for step in path:
                        parent = parent[step]
                    if err["type"] in ("string_too_long", "too_long"):
                        parent[key] = parent[key][:cap]
                    elif err["type"] == "string_pattern_mismatch" and key in ("start", "end"):
                        parent["start"] = parent["end"] = None
                    else:
                        raise
                except (KeyError, IndexError, TypeError):
                    continue  # its parent was already cut; validating again finds what's left
    return model.model_validate(data)
