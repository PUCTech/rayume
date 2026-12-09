import json
from unittest.mock import MagicMock

import httpx
import pytest

from backend import ai
from backend.config import settings
from test_experience_import import CV, output
from test_experiences import logs
from test_renders import auth, client, db, make_user  # noqa: F401 (fixtures)

SCHEMA = {"type": "object", "properties": {"title": {"type": "string", "nullable": True}}}


@pytest.fixture
def gemini(monkeypatch):
    client_factory = MagicMock()
    call = client_factory.return_value.__enter__.return_value.models.generate_content
    call.return_value.text = '{"title": "from gemini"}'
    call.return_value.usage_metadata.total_token_count = 7
    monkeypatch.setattr(ai.genai, "Client", client_factory)
    return call


@pytest.fixture
def opencode(monkeypatch):
    """OpenCode configured, answering with whatever the test puts in reply (a status and a JSON body)."""
    monkeypatch.setattr(settings, "opencode_api_key", "oc_test_key")
    sent = []
    reply = {"status": 200, "body": {"choices": [{"message": {"content": '{"title": "from deepseek"}'}, "finish_reason": "stop"}],
                                     "usage": {"total_tokens": 11}}}

    def handle(request: httpx.Request):
        sent.append(request)
        if isinstance(reply.get("raise"), Exception):
            raise reply["raise"]
        return httpx.Response(reply["status"], json=reply["body"])

    monkeypatch.setattr(ai, "TRANSPORT", httpx.MockTransport(handle))
    return sent, reply


def call():
    return ai.generate_json(system="sys", contents="<cv>x</cv>", schema=SCHEMA, max_tokens=100, timeout_s=5)


def test_opencode_answers_first_and_gemini_is_not_called(opencode, gemini):
    sent, _ = opencode
    assert call() == ('{"title": "from deepseek"}', 11)
    assert ai.used() == "deepseek-v4.1-flash"
    assert gemini.call_count == 0
    [request] = sent
    assert str(request.url) == "https://opencode.ai/inference/openai/v1/chat/completions"
    assert request.headers["Authorization"] == "Bearer oc_test_key"
    assert request.headers["User-Agent"] == "rayume-api/1.0"
    body = json.loads(request.content)
    assert body["model"] == "deepseek-v4.1-flash" and body["max_tokens"] == 100
    assert body["messages"] == [{"role": "system", "content": "sys"}, {"role": "user", "content": "<cv>x</cv>"}]
    # Gemini's nullable becomes plain JSON Schema, and the caller's schema is left as it was
    assert body["response_format"]["json_schema"]["schema"]["properties"]["title"] == {"type": ["string", "null"]}
    assert SCHEMA["properties"]["title"] == {"type": "string", "nullable": True}


@pytest.mark.parametrize("failure", [
    {"status": 402, "body": {"error": {"message": "Your balance is empty"}}},  # what an unfunded key gets today
    {"status": 503, "body": {}},
    {"status": 200, "body": {"choices": [{"message": {"content": '{"title": "cut'}, "finish_reason": "length"}]}},
    {"status": 200, "body": {"choices": [{"message": {"content": "Sure! Here is the JSON"}, "finish_reason": "stop"}]}},
    {"status": 200, "body": {"choices": [{"message": {"content": None}, "finish_reason": "stop"}]}},
    {"status": 200, "body": {"unexpected": True}},
    {"raise": httpx.ConnectTimeout("slow")},
])
def test_any_opencode_failure_falls_back_to_gemini(opencode, gemini, failure):
    _, reply = opencode
    reply.clear()
    reply.update(failure)
    assert call() == ('{"title": "from gemini"}', 7)
    assert ai.used() == settings.gemini_model
    assert gemini.call_count == 1
    assert gemini.call_args.kwargs["contents"] == "<cv>x</cv>"


def test_without_a_key_only_gemini_runs(monkeypatch, gemini):
    monkeypatch.setattr(settings, "opencode_api_key", "")
    monkeypatch.setattr(ai, "TRANSPORT", httpx.MockTransport(lambda r: pytest.fail("OpenCode was called")))
    assert call() == ('{"title": "from gemini"}', 7)
    assert ai.used() == settings.gemini_model


def test_gemini_errors_still_reach_the_route_when_both_fail(opencode, gemini):
    _, reply = opencode
    reply.update(status=500, body={})
    gemini.side_effect = httpx.ConnectError("down too")
    with pytest.raises(httpx.ConnectError):
        call()


def test_the_ai_call_log_names_the_model_that_answered(client, db, opencode, gemini):
    _, reply = opencode
    reply["body"]["choices"][0]["message"]["content"] = output()
    user = make_user(db)
    assert client.post("/experiences/import", json={"text": CV}, headers=auth(user)).status_code == 201
    [entry] = logs(db, user, "ai.call")
    assert entry.data["model"] == "deepseek-v4.1-flash" and entry.data["tokens"] == 11
    assert gemini.call_count == 0


def test_a_fallback_is_logged_as_gemini(client, db, opencode, gemini):
    _, reply = opencode
    reply.update(status=402, body={})
    gemini.return_value.text = output()
    user = make_user(db)
    assert client.post("/experiences/import", json={"text": CV}, headers=auth(user)).status_code == 201
    [entry] = logs(db, user, "ai.call")
    assert entry.data["model"] == settings.gemini_model
