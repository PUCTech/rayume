"""The one place that calls the LLM (any model on OpenRouter) for structured JSON, shared by import, refine,
tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import json
import time
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from .config import settings

M = TypeVar("M", bound=BaseModel)

# One shared client: calls reuse its connections instead of a new TLS handshake each. httpx.Client is thread-safe.
_http = httpx.Client(base_url=settings.openrouter_base_url)
# A provider's transient 5xx is retried a few times. Never 429: a spent quota or credit stays spent.
RETRY_STATUSES = {500, 502, 503, 504}
ATTEMPTS = 4


def generate_json(*, system: str, contents: str | list, schema: dict, max_tokens: int, timeout_s: float,
                  model: str | None = None) -> tuple[str | None, int | None]:
    """The model's JSON text and the tokens used. `contents` is the user message: text, or OpenAI-style content parts
    (an image); `model` overrides AI_MODEL. HTTP errors (httpx.HTTPError) propagate for the route's 502; a reply without a message is a ValueError."""
    body = {
        "model": model or settings.ai_model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": contents}],
        "response_format": {"type": "json_schema", "json_schema": {"name": "output", "strict": True, "schema": schema}},
        # only providers that honour response_format, so the schema is enforced, not a hint, and that neither keep
        # nor train on what we send (the Privacy Policy's promise)
        "provider": {"require_parameters": True, "data_collection": "deny"},
        "max_tokens": max_tokens,
    }
    headers = {"Authorization": f"Bearer {settings.openrouter_api_key}"}
    for attempt in range(ATTEMPTS):
        res = _http.post("/chat/completions", json=body, headers=headers, timeout=timeout_s)
        if res.status_code not in RETRY_STATUSES or attempt == ATTEMPTS - 1:
            break
        time.sleep(0.5 * 2**attempt)
    res.raise_for_status()
    data = res.json()
    try:
        text = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        # OpenRouter can answer 200 with {"error": ...} when the provider fails mid-request
        raise ValueError(f"No message in the AI reply: {str(data.get('error'))[:200]}") from None
    return text, (data.get("usage") or {}).get("total_tokens")


def decide(*, state: str, questions: dict, timeout_s: float) -> dict:
    """A Decisions model's typed answers (OpenRouter's /decisions: score, noul, choice) about `state`, by question key.
    No retries: a decision is a nice-to-have its caller can do without. httpx.HTTPError or ValueError on failure."""
    body = {"model": settings.decision_model, "state": state, "questions": questions}
    res = _http.post("/decisions", json=body, headers={"Authorization": f"Bearer {settings.openrouter_api_key}"},
                     timeout=timeout_s)
    res.raise_for_status()
    answers = res.json().get("answers")
    if not isinstance(answers, dict) or set(answers) != set(questions):
        raise ValueError("Missing answers in the decision")
    return answers


def _nulls(data):
    """A field the model wrote as the text "null" (a CV with no summary came back as summary: "null", which then
    printed on the resume) is a missing one."""
    if isinstance(data, dict):
        return {k: None if isinstance(v, str) and v.strip().lower() == "null" else _nulls(v) for k, v in data.items()}
    if isinstance(data, list):
        return [_nulls(v) for v in data]
    return data


def fit(model: type[M], text: str) -> M:
    """The model's JSON as `model`, repaired where only a cap or a pattern rejects it. One long bullet or a year-only
    date used to fail the whole call with a 502, and the user's retry the same way. A string or list over its cap is
    cut to it; a date that isn't YYYY-MM or YYYY clears both dates of its entry (a null end alone would print "Present").
    Any other error raises ValueError (ValidationError is one), as strict validation did."""
    data = _nulls(json.loads(text))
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
