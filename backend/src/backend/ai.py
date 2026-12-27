"""The one place that calls the LLM (any model on OpenRouter) for structured JSON, shared by import, refine,
tailoring and keywords.

Callers still validate the text with Pydantic and treat everything coming back as untrusted (security doc, 2).
"""

import json
import re
import time
from collections.abc import Sequence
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
TOOL_RETRIES = 2
# A model's thinking counts against max_tokens: at its default effort Haiku 5.5 spent 7,168 of a long CV's 8,192 on it
# and the resume came back cut off. Room of its own, on top of what the caller allows for the answer.
THINKING_TOKENS = 8192


def generate_json(**asked) -> tuple[str | None, Usage]:
    return generate(**asked)[:2]


def generate(*, system: str, contents: str | list, schema: dict, max_tokens: int, timeout_s: float,
             model: str | None = None, effort: str = "low", turns: Sequence[dict] = (),
             tools: Sequence[dict] = ()) -> tuple[str | None, Usage, list[dict]]:
    """The model's JSON text, what the call used and the pages its tools cite. `contents` is the user message: text, or OpenAI-style content parts
    (an image); `turns` are the messages before it, in a conversation; `model` goes ahead of AI_MODEL, which is left as its fallback. `max_tokens` caps the answer; `effort` is how hard the model thinks first ("none" to
    not think at all). `tools` are ones OpenRouter runs itself; an answer that used none of them is asked for again, then a
    ValueError, since the model made it up. HTTP errors (httpx.HTTPError) propagate for the route's 502; a reply without a message is a ValueError."""
    body = {
        "model": model or settings.ai_model,
        "messages": [{"role": "system", "content": system}, *turns, {"role": "user", "content": contents}],
        "response_format": {"type": "json_schema", "json_schema": {"name": "output", "strict": True, "schema": schema}},
        # only providers that honour response_format, so the schema is enforced, not a hint, and that neither keep
        # nor train on what we send (the Privacy Policy's promise)
        "provider": {"require_parameters": True, "data_collection": "deny"},
        "reasoning": {"effort": effort},
        "max_tokens": max_tokens if effort == "none" else max_tokens + THINKING_TOKENS,
    }
    if model and model != settings.ai_model:
        body["models"] = [settings.ai_model]  # tried when every host of the first is down or refuses
    if tools:
        body["tools"] = list(tools)
    data = _complete(body, timeout_s)
    usage = usage_of(data, system)
    for _ in range(TOOL_RETRIES if tools else 0):
        if _used_tool(data):
            break
        data = _complete(body, timeout_s)
        usage = usage.plus(usage_of(data, system))
    if tools and not _used_tool(data):
        raise ValueError("The model answered without using its tool")
    message = data["choices"][0]["message"]
    return _unescaped(message["content"]), usage, [a["url_citation"] for a in message.get("annotations") or [] if a.get("type") == "url_citation"]


def _unescaped(text: str | None) -> str | None:
    """The JSON text without the entities html.escape put in the prompt, which the model sometimes copies: a job title
    printed as "Cofundador &amp; Desenvolvedor"."""
    plain = {"&amp;": "&", "&lt;": "<", "&gt;": ">", "&#x27;": "'", "&quot;": '\\"'}
    return text and re.sub("|".join(plain), lambda m: plain[m[0]], text)


def _used_tool(data: dict) -> bool:
    return bool(((data.get("usage") or {}).get("server_tool_use_details") or {}).get("tool_calls_executed"))


def _complete(body: dict, timeout_s: float) -> dict:
    headers = {"Authorization": f"Bearer {settings.openrouter_api_key}"}
    for attempt in range(ATTEMPTS):
        res = _http.post("/chat/completions", json=body, headers=headers, timeout=timeout_s)
        if res.status_code not in RETRY_STATUSES or attempt == ATTEMPTS - 1:
            break
        time.sleep(0.5 * 2**attempt)
    res.raise_for_status()
    data = res.json()
    try:
        data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        # OpenRouter can answer 200 with {"error": ...} when the provider fails mid-request
        raise ValueError(f"No message in the AI reply: {str(data.get('error'))[:200]}") from None
    return data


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


# one date as CVs write it: "September 2026", "set. de 2026", "09/2026" or "2026"
_DATE = r"(?:(?P<{0}m>[a-zç]+)\.?\s+(?:de\s+)?|(?P<{0}n>\d{{1,2}})/)?(?P<{0}y>(?:19|20)\d{{2}})\b"
RANGE = re.compile(_DATE.format("a") + r"\s*(?:–|—|-|to|até|a)\s*(?:" + _DATE.format("b") + r"|(?P<now>" + "|".join(
    sorted((c for c in CURRENT if c), key=len, reverse=True)) + r"|date)\b)", re.IGNORECASE)
SINCE = re.compile(r"\b(?:since|desde|a partir de)\b", re.IGNORECASE)  # "since March 2024": still there
ONE = re.compile(r"(?<![\d/])" + _DATE.format("a"), re.IGNORECASE)


def _when(m: re.Match, side: str) -> str | None:
    """YYYY-MM or YYYY from one side of a match; None for a word that isn't a month ("Intern 2024" is just 2024)."""
    month = (m[side + "m"] or "").lower()
    if month in MONTHS:
        return f"{m[side + 'y']}-{MONTHS[month]:02d}"
    if m[side + "n"] and 1 <= int(m[side + "n"]) <= 12:
        return f"{m[side + 'y']}-{int(m[side + 'n']):02d}"
    return m[side + "y"]


def dates_in(source: str) -> tuple[str, str | None] | None:
    """The dates an entry's own CV lines give, as (start, end), end None while current: the one range they hold
    ("September 2026 – Present", "02/2003 to 07/2005", "jan. de 2024 a fev. de 2026"), else the one date in their
    first line ("B.Sc. Computer Science, 1985" is 1985 – 1985). None when they give none, or more than one (which is
    the entry's isn't sure)."""
    found = list(RANGE.finditer(source))
    if len(found) == 1:
        m = found[0]
        start, end = _when(m, "a"), None if m["now"] else _when(m, "b")
        return (start, end) if end is None or end >= start else None
    if found:
        return None
    # a bare year far into the lines is likelier a number ("2000 users") than the entry's date
    first = source.strip().split("\n")[0][:160]
    ones = {_when(m, "a") for m in ONE.finditer(first)}
    if len(ones) != 1:
        return None
    one = ones.pop()
    return (one, None) if SINCE.search(first) else (one, one)


def fill_dates(data: M, text: str) -> M:
    """ExperienceData with the start the model left out, from the entry's own text (dates_in), else from an end alone (a
    degree's "Dec. 2013" read as when it ended is one date: start = end, not "– Dec 2013")."""
    found = dates_in(text)
    if data.start is not None:
        # "September 2026 – Present" came back as September to September
        now = found is not None and found == (data.start, None) and data.end == data.start
        return data.model_copy(update={"end": None}) if now else data
    if found:
        return data.model_copy(update={"start": found[0], "end": found[1]})
    return data.model_copy(update={"start": data.end}) if data.end else data


def _cut(value: str | list, cap: int) -> str | list:
    """A list or a string to its cap; a sentence ends at its last whole clause, or word, rather than inside one."""
    cut = value[:cap]
    if isinstance(value, str) and cap >= 200:
        clause = max(cut.rfind(end) for end in (". ", "; ", ", "))
        end = clause if clause > cap / 2 else cut.rfind(" ")
        cut = cut[:end] if end > 0 else cut
    return cut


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
                        parent[key] = _cut(parent[key], cap)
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
