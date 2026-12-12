"""The one place that calls the LLM (Gemini) for structured JSON, shared by import, refine, tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

from google import genai
from google.genai import types

from .config import settings

# Gemini's free tier often answers 503 "high demand"; retry transient 5xx a few times. Never 429: a spent quota stays spent.
GEMINI_RETRY = types.HttpRetryOptions(attempts=4, http_status_codes=[500, 502, 503, 504])


def generate_json(*, system: str, contents: str | list, schema: dict, max_tokens: int, timeout_s: float) -> tuple[str | None, int | None]:
    """The model's JSON text and the tokens used. Errors (APIError, httpx errors) propagate for the route's 502."""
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
