"""The one place that calls the LLM (any model on OpenRouter) for structured JSON, shared by import, refine,
tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import json
import time
from decimal import Decimal
from hashlib import sha256
from typing import NamedTuple, TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from .config import settings

M = TypeVar("M", bound=BaseModel)


class Usage(NamedTuple):
    """What a call used, for its ai_calls row. Any of it is None when the provider doesn't say."""

    input_tokens: int | None = None
    output_tokens: int | None = None
    cost_usd: Decimal | None = None
    prompt_version: str | None = None  # a hash of the instructions: it changes when they do, with nothing to bump

    def plus(self, other: "Usage") -> "Usage":
        """Both calls together, under this one's prompt."""
        def add(a, b):
            return b if a is None else a if b is None else a + b
        return Usage(*(add(a, b) for a, b in zip(self[:3], other[:3])), self.prompt_version)


def usage_of(reply: dict, prompt: str) -> Usage:
    u = reply.get("usage") or {}  # chat completions and decisions name the tokens differently
    cost = u.get("cost")
    return Usage(u.get("prompt_tokens", u.get("input_tokens")), u.get("completion_tokens", u.get("output_tokens")),
                 None if cost is None else Decimal(str(cost)), sha256(prompt.encode()).hexdigest()[:8])


# One shared client: calls reuse its connections instead of a new TLS handshake each. httpx.Client is thread-safe.
_http = httpx.Client(base_url=settings.openrouter_base_url)
# A provider's transient 5xx is retried a few times. Never 429: a spent quota or credit stays spent.
RETRY_STATUSES = {500, 502, 503, 504}
ATTEMPTS = 4


def generate_json(*, system: str, contents: str | list, schema: dict, max_tokens: int, timeout_s: float,
                  model: str | None = None) -> tuple[str | None, Usage]:
    """The model's JSON text and what the call used. `contents` is the user message: text, or OpenAI-style content parts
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
    return text, usage_of(data, system)


def decide(*, state: str, questions: dict, timeout_s: float) -> tuple[dict, Usage]:
    """A Decisions model's typed answers (OpenRouter's /decisions: score, noul, choice) about `state`, by question key,
    and what the call used.
    No retries: a decision is a nice-to-have its caller can do without. httpx.HTTPError or ValueError on failure."""
    body = {"model": settings.decision_model, "state": state, "questions": questions}
    res = _http.post("/decisions", json=body, headers={"Authorization": f"Bearer {settings.openrouter_api_key}"},
                     timeout=timeout_s)
    res.raise_for_status()
    data = res.json()
    answers = data.get("answers")
    if not isinstance(answers, dict) or set(answers) != set(questions):
        raise ValueError("Missing answers in the decision")
    return answers, usage_of(data, json.dumps(questions, sort_keys=True))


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
