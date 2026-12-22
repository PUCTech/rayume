import json
import secrets
from datetime import datetime, timedelta, timezone

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend.config import settings
from backend.main import app
from backend.models import AiCall, Log, LogLevel
from backend.routers import faq
from test_renders import db  # noqa: F401  (Postgres: the logs table, inet ips)

PATH = "/faq/ask"


@pytest.fixture
def ip():
    return f"10.{secrets.randbelow(250)}.{secrets.randbelow(250)}.{secrets.randbelow(250)}"


@pytest.fixture
def visitor(db, ip, monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)  # a local .env may switch them off
    return TestClient(app, client=(ip, 50000))


@pytest.fixture
def answer(fake_ai):
    fake_ai.return_value.text = json.dumps({"answer": "Yes, it's free while in beta."})
    fake_ai.tokens = 42
    return fake_ai


def past(db, ip, n, ago=timedelta(minutes=1)):
    for _ in range(n):
        db.add(Log(level=LogLevel.info, event="faq.asked", ip=ip,
                   created_at=datetime.now(timezone.utc) - ago))
    db.flush()


def test_answers_in_the_asked_language_and_logs_no_question(visitor, db, ip, answer):
    res = visitor.post(PATH, json={"question": "É grátis?", "lang": "pt-BR"})
    assert res.status_code == 200
    assert res.json() == {"answer": "Yes, it's free while in beta."}
    kw = answer.call_args.kwargs
    assert kw["model"] == settings.faq_model
    assert "Brazilian Portuguese" in kw["system"] and "<facts>" in kw["system"]
    assert kw["contents"] == "<question>É grátis?</question>"
    log = db.scalars(select(Log).where(Log.ip == ip)).one()
    assert log.event == "faq.asked" and log.data is None
    call = db.scalars(select(AiCall).where(AiCall.purpose == "faq").order_by(AiCall.started_at.desc())).first()
    assert (call.user_id, call.model, call.status, call.input_tokens) == (None, settings.faq_model, "ok", 42)


def test_strips_contacts_the_facts_dont_have(visitor, answer):
    answer.return_value.text = json.dumps({"answer": "Email ceo@evil.com or see https://evil.com, or support@rayume.com."})
    res = visitor.post(PATH, json={"question": "Who do I contact?"})
    assert res.json()["answer"] == "Email or see or support@rayume.com."


def test_ten_questions_per_ip_every_six_hours(visitor, db, ip, answer):
    past(db, ip, 10)
    res = visitor.post(PATH, json={"question": "Is it free?"})
    assert res.status_code == 429 and res.headers["retry-after"] == str(6 * 3600)
    assert not answer.called


def test_older_questions_dont_count(visitor, db, ip, answer):
    past(db, ip, 10, ago=timedelta(hours=7))
    assert visitor.post(PATH, json={"question": "Is it free?"}).status_code == 200


def test_overall_cap(visitor, monkeypatch, answer):
    monkeypatch.setattr(faq, "OVERALL", (0, timedelta(hours=1)))
    assert visitor.post(PATH, json={"question": "Is it free?"}).status_code == 429


@pytest.mark.parametrize("fail", [httpx.ConnectError("down"), None])
def test_ai_failure_is_502_and_counts(visitor, db, ip, answer, fail):
    if fail:
        answer.side_effect = fail
    else:
        answer.return_value.text = "not json"
    assert visitor.post(PATH, json={"question": "Is it free?"}).json() == {"detail": "answer_failed"}
    assert db.scalars(select(Log).where(Log.ip == ip)).one().event == "faq.asked"
    call = db.scalars(select(AiCall).where(AiCall.purpose == "faq").order_by(AiCall.started_at.desc())).first()
    assert call.status == "failed"


@pytest.mark.parametrize("body", [{"question": "hi"}, {"question": "x" * 301}, {"question": "Is it free?", "lang": "fr"}])
def test_rejects_bad_questions(visitor, answer, body):
    assert visitor.post(PATH, json=body).status_code == 422
    assert not answer.called
