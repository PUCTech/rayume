"""The one place that calls the LLM (any model on OpenRouter) for structured JSON, shared by import, refine,
tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import json
import re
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


# month names as CVs write them, in English and Portuguese, full and short
MONTHS = {name: i for i, names in enumerate([
    ("jan", "january", "janeiro"), ("feb", "february", "fev", "fevereiro"), ("mar", "march", "março", "marco"),
    ("apr", "april", "abr", "abril"), ("may", "mai", "maio"), ("jun", "june", "junho"), ("jul", "july", "julho"),
    ("aug", "august", "ago", "agosto"), ("sep", "sept", "september", "set", "setembro"), ("oct", "october", "out", "outubro"),
    ("nov", "november", "novembro"), ("dec", "december", "dez", "dezembro"),
], 1) for name in names}
# what a CV (or a model) writes for "still there"
CURRENT = {"", "present", "current", "now", "today", "ongoing", "atual", "atualmente", "presente", "hoje", "o momento", "em andamento"}


def year_month(value: str) -> str | None:
    """A date as the API keeps it: YYYY-MM, or YYYY when only the year is given; None for a blank or "Present" (a
    current role). The model writes "", "Present", 2026-09-01, 09/2026 or "September 2026" now and then. Raises
    ValueError when it can't be read."""
    s = value.strip().lower().rstrip(".")
    if s in CURRENT or s in ("null", "none"):
        return None
    if re.fullmatch(r"\d{4}", s):
        return s
    if m := re.fullmatch(r"(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?", s):
        year, month = m[1], int(m[2])
    elif m := re.fullmatch(r"(\d{1,2})[-/.](\d{4})", s):
        year, month = m[2], int(m[1])
    elif (m := re.fullmatch(r"([a-zç]+)\.?(?:\s+de)?\s+(\d{4})", s)) and m[1] in MONTHS:
        year, month = m[2], MONTHS[m[1]]
    else:
        raise ValueError(f"unreadable date {value!r}")
    if not 1 <= month <= 12:
        raise ValueError(f"unreadable date {value!r}")
    return f"{year}-{month:02d}"


_MONTH = r"(?:(?P<{0}m>[a-zç]+)\.?\s+(?:de\s+)?)?(?P<{0}y>\d{{4}})"
RANGE = re.compile(_MONTH.format("a") + r"\s*(?:–|—|-|to|até|a)\s*(?:" + _MONTH.format("b") + r"|(?P<now>" + "|".join(
    sorted((c for c in CURRENT if c), key=len, reverse=True)) + r"))\b", re.IGNORECASE)


def dates_in(source: str) -> tuple[str, str | None] | None:
    """The one date range an entry's own CV lines give ("September 2026 – Present", "2022 - 2026", "jan. de 2024 a
    fev. de 2026"), as (start, end); None when they give none, or more than one (which is the entry's isn't sure)."""
    found = list(RANGE.finditer(source))
    if len(found) != 1:
        return None
    m = found[0]
    def one(side: str) -> str:
        month = (m[side + "m"] or "").lower()
        return f"{m[side + 'y']}-{MONTHS[month]:02d}" if month in MONTHS else m[side + "y"]
    start, end = one("a"), None if m["now"] else one("b")
    return (start, end) if end is None or end >= start else None


def fit(model: type[M], text: str) -> M:
    """The model's JSON as `model`, repaired where only a cap or a pattern rejects it. One long bullet or a year-only
    date used to fail the whole call with a 502, and the user's retry the same way. A string or list over its cap is
    cut to it; a date in another form is read into one (year_month: "" or "Present" for a current role, 2026-09-01,
    "September 2026"), and only one that can't be read clears both dates of its entry (a null end alone would print
    "Present"). A blank end used to clear a real start that way.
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
                        try:
                            parent[key] = year_month(parent[key])
                        except ValueError:
                            parent["start"] = parent["end"] = None
                    else:
                        raise
                except (KeyError, IndexError, TypeError):
                    continue  # its parent was already cut; validating again finds what's left
    return model.model_validate(data)
