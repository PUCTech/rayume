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
    assert body["model"] == settings.ai_model and body["max_tokens"] == 99
    assert body["messages"] == [{"role": "system", "content": "sys"}, {"role": "user", "content": "<x>hi</x>"}]
    assert body["response_format"]["json_schema"] == {"name": "output", "strict": True, "schema": {"type": "object"}}
    assert body["provider"] == {"require_parameters": True, "data_collection": "deny"}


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
