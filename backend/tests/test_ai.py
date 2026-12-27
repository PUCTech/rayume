import json
from decimal import Decimal

import httpx
import pytest

from backend import ai
from backend.config import settings


@pytest.fixture
def upstream(monkeypatch):
    """OpenRouter faked by a transport: queue responses in `replies`, read what was sent in `sent`."""
    replies, sent = [], []

    def handle(request: httpx.Request) -> httpx.Response:
        sent.append(json.loads(request.content))
        return replies.pop(0)

    monkeypatch.setattr(ai, "_http", httpx.Client(base_url="https://or.test/v1", transport=httpx.MockTransport(handle)))
    monkeypatch.setattr(ai.time, "sleep", lambda _: None)
    return replies, sent


def ok(text: str) -> httpx.Response:
    return httpx.Response(200, json={"choices": [{"message": {"content": text}}], "usage": {"prompt_tokens": 12, "completion_tokens": 3, "cost": 1.26e-06}})


def call():
    return ai.generate_json(system="sys", contents="<x>hi</x>", schema={"type": "object"}, max_tokens=99, timeout_s=5)


def test_sends_a_strict_schema_to_providers_that_enforce_it(upstream):
    replies, sent = upstream
    replies.append(ok('{"a": 1}'))
    text, usage = call()
    assert text == '{"a": 1}' and usage[:3] == (12, 3, Decimal("0.00000126")) and len(usage.prompt_version) == 8
    body = sent[0]
    assert body["model"] == settings.ai_model and body["max_tokens"] == 99 + ai.THINKING_TOKENS
    assert body["reasoning"] == {"effort": "low"}
    assert body["messages"] == [{"role": "system", "content": "sys"}, {"role": "user", "content": "<x>hi</x>"}]
    assert body["response_format"]["json_schema"] == {"name": "output", "strict": True, "schema": {"type": "object"}}
    assert body["provider"] == {"require_parameters": True, "data_collection": "deny"}


def test_another_model_goes_first_and_ours_is_its_fallback(upstream):
    replies, sent = upstream
    replies += [ok("{}"), ok("{}")]
    for model in (settings.github_model, settings.ai_model):
        ai.generate_json(system="s", contents="x", schema={}, max_tokens=9, timeout_s=5, model=model)
    assert (sent[0]["model"], sent[0]["models"]) == (settings.github_model, [settings.ai_model]) and "models" not in sent[1]


def test_no_thinking_keeps_the_callers_cap(upstream):
    replies, sent = upstream
    replies.append(ok("{}"))
    ai.generate_json(system="s", contents="x", schema={}, max_tokens=99, timeout_s=5, effort="none")
    assert sent[0]["reasoning"] == {"effort": "none"} and sent[0]["max_tokens"] == 99


def test_retries_a_transient_5xx(upstream):
    replies, sent = upstream
    replies += [httpx.Response(503), httpx.Response(502), ok("[]")]
    assert call()[0] == "[]" and len(sent) == 3


@pytest.mark.parametrize("status", [429, 400, 503])
def test_raises_on_spent_credit_bad_request_or_5xx_that_stays(upstream, status):
    replies, sent = upstream
    replies += [httpx.Response(status)] * ai.ATTEMPTS
    with pytest.raises(httpx.HTTPStatusError):
        call()
    assert len(sent) == (ai.ATTEMPTS if status == 503 else 1)


def test_a_200_without_a_message_is_a_value_error(upstream):
    upstream[0].append(httpx.Response(200, json={"error": {"message": "provider died"}}))
    with pytest.raises(ValueError, match="provider died"):
        call()


def test_what_the_prompt_escaped_comes_back_plain(upstream):
    upstream[0].append(ok('{"a": "R&amp;D &lt;b&gt;&quot;it&#x27;s&quot;&lt;/b&gt; ?x=1&copy=2 &amp;lt;"}'))
    assert json.loads(call()[0]) == {"a": """R&D <b>"it's"</b> ?x=1&copy=2 &lt;"""}


@pytest.mark.parametrize(("written", "kept"), [
    ("2026-09", "2026-09"), ("2026", "2026"), ("2026-09-01", "2026-09"), ("9/2026", "2026-09"), ("2026/9", "2026-09"),
    ("September 2026", "2026-09"), ("Sept. 2026", "2026-09"), ("set. 2026", "2026-09"), ("setembro de 2026", "2026-09"),
    ("", None), (" Present ", None), ("Atual", None), ("null", None),
])
def test_year_month_reads_the_forms_cvs_and_models_write(written, kept):
    assert ai.year_month(written) == kept


@pytest.mark.parametrize("written", ["soon", "2026-13", "13/2026", "Smarch 2026"])
def test_year_month_refuses_what_it_cant_read(written):
    with pytest.raises(ValueError):
        ai.year_month(written)


@pytest.mark.parametrize(("lines", "found"), [
    ("Business Program Management Intern September 2026 – Present", ("2026-09", None)),
    ("B.Sc. Computer Science, UFPE, 2022 - 2026", ("2022", "2026")),
    ("Estagiária, jan. de 2024 a fev. de 2026", ("2024-01", "2026-02")),
    ("Intern, Mar 2025 to Atual", ("2025-03", None)),
    ("Backup Teams • Python, FastAPI", None),  # none given
    ("Built it for 2,000 students in 2024", ("2024", "2024")),  # one date: it's the entry's
    ("Manager of Information 02/2003 to 07/2005 Company Name", ("2003-02", "2005-07")),
    ("RF Systems Engineer May 2014 to Current", ("2014-05", None)),
    ("Help desk 01/2010 to date", ("2010-01", None)),
    ("Bachelor of Science: Industrial Psychology 1985 University of Santo Tomas", ("1985", "1985")),
    ("B.S. Computer Science, December 1993, Georgia Tech", ("1993-12", "1993-12")),
    ("Microsoft Certified Technology Specialist 2008 (MCTS 2008)", ("2008", "2008")),
    ("Backend dev at Acme since March 2024", ("2024-03", None)),
    ("Estagiário desde 2025 na Acme", ("2025", None)),
    ("Support lead\nServed 2000 users, then 3000 in 2019", None),  # a number past the first line isn't a date
    ("Jan 2024 - Jun 2024, then Jul 2024 - Present", None),  # two: not sure which is the entry's
    ("2026 - 2022", None),  # backwards
])
def test_dates_in_reads_the_one_range_an_entrys_lines_give(lines, found):
    assert ai.dates_in(lines) == found


def test_an_answer_that_never_used_its_tool_is_refused(upstream):
    replies, sent = upstream
    used = ok("[]").json()
    used["usage"]["server_tool_use_details"] = {"tool_calls_requested": 1, "tool_calls_executed": 1}
    used["choices"][0]["message"]["annotations"] = [{"type": "url_citation", "url_citation": {"url": "https://a.dev", "title": "A"}}, {"type": "other"}]
    replies += [ok("[]")] * 4 + [httpx.Response(200, json=used)]
    call = {"system": "s", "contents": "c", "schema": {}, "max_tokens": 9, "timeout_s": 1, "tools": [{"type": "openrouter:web_fetch"}]}
    with pytest.raises(ValueError):
        ai.generate_json(**call)
    text, usage, pages = ai.generate(**call)
    assert (text, pages) == ("[]", [{"url": "https://a.dev", "title": "A"}]) and len(sent) == 5
    assert usage.input_tokens == 2 * ai.usage_of(used, "s").input_tokens
