"""The one place that calls an LLM for structured JSON: OpenCode (DeepSeek Flash, OpenAI-compatible) first when it's
configured, then Gemini, so a spent balance, an outage or a malformed answer falls back instead of failing the user.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import copy
import json
import logging
from contextvars import ContextVar

import httpx
from google import genai
from google.genai import types

from .config import settings

log = logging.getLogger(__name__)

# Gemini's free tier often answers 503 "high demand"; retry transient 5xx a few times. Never 429: a spent quota stays spent.
GEMINI_RETRY = types.HttpRetryOptions(attempts=4, http_status_codes=[500, 502, 503, 504])

# tests swap in an httpx.MockTransport here; None is the real network
TRANSPORT: httpx.BaseTransport | None = None

_used: ContextVar[str] = ContextVar("ai_model_used")


def used() -> str:
    """The model that answered (or last failed) the latest call in this request, for the ai.call log."""
    return _used.get(settings.gemini_model)


def _standard(schema: dict) -> dict:
    """The Gemini-style schemas ({"type": "string", "nullable": true}) in plain JSON Schema for OpenAI-style APIs."""
    schema = copy.deepcopy(schema)

    def walk(node):
        if isinstance(node, dict):
            if node.pop("nullable", False) and isinstance(node.get("type"), str):
                node["type"] = [node["type"], "null"]
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(schema)
    return schema


def _opencode(system: str, contents: str, schema: dict, max_tokens: int, timeout_s: float) -> tuple[str, int | None]:
    """One OpenCode chat completion. Raises (httpx errors, ValueError) on anything but a complete JSON answer."""
    with httpx.Client(timeout=timeout_s, transport=TRANSPORT) as client:
        response = client.post(
            settings.opencode_url,
            headers={"Authorization": f"Bearer {settings.opencode_api_key}", "User-Agent": "rayume-api/1.0"},
            json={
                "model": settings.opencode_model,
                "max_tokens": max_tokens,
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": contents}],
                "response_format": {"type": "json_schema", "json_schema": {"name": "output", "schema": _standard(schema)}},
            },
        )
    response.raise_for_status()
    choice = response.json()["choices"][0]
    text = choice["message"].get("content")
    if choice.get("finish_reason") == "length" or not text:
        raise ValueError(f"incomplete answer ({choice.get('finish_reason')})")
    json.loads(text)  # not JSON at all: let Gemini try rather than answer 502
    return text, (response.json().get("usage") or {}).get("total_tokens")


def generate_json(*, system: str, contents: str, schema: dict, max_tokens: int, timeout_s: float) -> tuple[str | None, int | None]:
    """The model's JSON text and the tokens used. Gemini's errors propagate (APIError, httpx errors) for the route's 502."""
    if settings.opencode_api_key:
        _used.set(settings.opencode_model)
        try:
            return _opencode(system, contents, schema, max_tokens, timeout_s)
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
            # the reason only: a status code or exception name, never the prompt or the answer
            status = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else type(exc).__name__
            log.warning("OpenCode failed (%s), falling back to Gemini", status)

    _used.set(settings.gemini_model)
    config = types.GenerateContentConfig(
        system_instruction=system,
        response_mime_type="application/json",
        response_json_schema=schema,
        max_output_tokens=max_tokens,
    )
    with genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=int(timeout_s * 1000), retry_options=GEMINI_RETRY),
    ) as client:
        result = client.models.generate_content(model=settings.gemini_model, config=config, contents=contents)
    tokens = result.usage_metadata.total_token_count if result.usage_metadata else None
    return result.text, tokens
