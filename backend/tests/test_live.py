"""POST /renders/live: the editor's live preview, against Postgres and a fake worker (httpx.MockTransport).

Each test runs in one transaction that is rolled back, so the dev database is left as it was.
"""

import json
import re
import secrets

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.config import settings
from backend.db import engine, get_db
from backend.main import app
from backend.models import Log, Template, User
from backend.routers import live
from backend.security import create_access_token

TOKEN = "tok-" + "t" * 40
TEX = "\\documentclass{article}\\begin{document}Hi\\end{document}"


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        app.dependency_overrides[get_db] = lambda: db
        yield db
        app.dependency_overrides.clear()
        trans.rollback()


@pytest.fixture
def world(db, monkeypatch):
    """A user, a template, a configured worker answering through `world.answer`, and a fresh rate limit."""
    suffix = secrets.token_hex(4)
    user = User(name="Zz", email=f"zz-{suffix}@example.com", username=f"zz_{suffix}")
    tpl = Template(slug=f"zz-{suffix}", name="Zz", tags=[], tex_source="\\documentclass{article}")
    db.add_all([user, tpl])
    db.flush()

    class World:
        seen: list[httpx.Request] = []
        answer = staticmethod(lambda request: httpx.Response(200, content=b"%PDF-1.7 fake"))

    w = World()
    w.user, w.tpl, w.seen = user, tpl, []

    def handler(request):
        w.seen.append(request)
        return w.answer(request)

    monkeypatch.setattr(settings, "render_worker_url", "http://worker.test")
    monkeypatch.setattr(settings, "compile_token", TOKEN)
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(live, "buckets", live.TokenBuckets())
    monkeypatch.setattr(live, "client", lambda: httpx.Client(transport=httpx.MockTransport(handler)))
    w.client = TestClient(app, headers={"Authorization": f"Bearer {create_access_token(user.public_id)}"})
    return w


def post(w, **body):
    return w.client.post("/renders/live", json={"template": w.tpl.slug, "tex": TEX, **body})


def test_200_returns_the_pdf_from_the_worker(world):
    res = post(world)
    assert res.status_code == 200
    assert res.content == b"%PDF-1.7 fake"
    assert res.headers["content-type"] == "application/pdf"
    assert res.headers["cache-control"] == "private, no-store"
    (sent,) = world.seen
    assert str(sent.url) == "http://worker.test/compile"
    assert sent.headers["authorization"] == f"Bearer {TOKEN}"
    payload = json.loads(sent.content)
    assert payload["template"] == world.tpl.slug and payload["tex"] == TEX and payload["body"] is None
    # an opaque warm directory: neither the user's ids nor the template's slug
    assert re.fullmatch(r"[0-9a-f]{32}", payload["session"])
    assert world.user.public_id not in payload["session"] and str(world.user.id) not in payload["session"]


def test_session_is_per_user_and_template():
    a, b = object(), object()
    assert live.session_for(a, "classic") == live.session_for(a, "classic")
    assert live.session_for(a, "classic") != live.session_for(a, "jake")
    assert live.session_for(a, "classic") != live.session_for(b, "classic")


def test_401_without_a_token(world):
    res = TestClient(app).post("/renders/live", json={"template": world.tpl.slug, "tex": TEX})
    assert res.status_code == 401 and res.json() == {"detail": "invalid_token"}
    assert world.seen == []


def test_404_for_an_unknown_template(world):
    res = post(world, template="zz-nope")
    assert res.status_code == 404 and res.json() == {"detail": "template_not_found"}
    assert world.seen == []


def test_404_when_the_worker_lacks_the_template(world):
    world.answer = lambda r: httpx.Response(400, text="unknown template")
    res = post(world)
    assert res.status_code == 404 and res.json() == {"detail": "template_not_found"}


@pytest.mark.parametrize("field", ["render_worker_url", "compile_token"])
def test_503_without_a_worker(world, monkeypatch, field):
    monkeypatch.setattr(settings, field, "")
    res = post(world)
    assert res.status_code == 503 and res.json() == {"detail": "preview_unavailable"}
    assert world.seen == []


def test_422_carries_only_the_compiler_error_lines(world):
    text = "root:x:0:0:root:/root:/bin/bash\nerror: main.tex:3: Undefined control sequence\n"
    world.answer = lambda r: httpx.Response(422, text=text)
    res = post(world)
    assert res.status_code == 422
    assert res.json() == {"detail": "latex_error", "lines": ["error: main.tex:3: Undefined control sequence"]}


def test_422_for_a_document_over_the_cap(world):
    res = post(world, tex="x" * (live.MAX_TEX + 1))
    assert res.status_code == 422
    assert world.seen == []


def test_429_after_the_burst(world, monkeypatch):
    monkeypatch.setattr(settings, "live_preview_burst", 2)
    monkeypatch.setattr(settings, "live_preview_per_second", 0.001)
    assert [post(world).status_code for _ in range(3)] == [200, 200, 429]
    res = post(world)
    assert res.json() == {"detail": "rate_limited"} and res.headers["retry-after"] == "1"
    assert len(world.seen) == 2


def test_rate_limit_off_on_a_local_machine(world, monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", False)
    monkeypatch.setattr(settings, "live_preview_burst", 1)
    monkeypatch.setattr(settings, "live_preview_per_second", 0.001)
    assert [post(world).status_code for _ in range(3)] == [200, 200, 200]


def test_429_when_the_worker_is_busy(world):
    world.answer = lambda r: httpx.Response(429, text="busy, try again")
    res = post(world)
    assert res.status_code == 429 and res.json() == {"detail": "preview_busy"}


def test_413_when_the_worker_says_too_large(world):
    world.answer = lambda r: httpx.Response(413, text="input too large")
    assert post(world).status_code == 413


@pytest.mark.parametrize("error", [httpx.ConnectError, httpx.ReadTimeout])
def test_502_when_the_worker_does_not_answer_and_the_log_holds_no_content(world, db, error):
    def fail(request):
        raise error("down", request=request)

    world.answer = fail
    res = post(world)
    assert res.status_code == 502 and res.json() == {"detail": "preview_failed"}
    log = db.scalar(select(Log).where(Log.user_id == world.user.id, Log.event == "render.live_unavailable"))
    assert log is not None
    assert log.data["template"] == world.tpl.slug
    # a timeout is just that; anything else names the failure (class and message), for finding what blocks the worker
    want = "timeout" if error is httpx.ReadTimeout else "connection: ConnectError"
    assert log.data["reason"] == want


def test_502_on_any_other_worker_status(world):
    world.answer = lambda r: httpx.Response(500, text="boom")
    assert post(world).status_code == 502


def test_token_bucket_refills_at_its_rate():
    b = live.TokenBuckets()
    assert [b.take("u", rate=2, burst=2, now=0) for _ in range(3)] == [True, True, False]
    assert b.take("u", rate=2, burst=2, now=0.5)  # one token back after half a second at 2/s
    assert not b.take("u", rate=2, burst=2, now=0.5)
    assert b.take("other", rate=2, burst=2, now=0.5)  # each user has their own


def test_the_log_never_quotes_the_failure_message(world, db):
    # httpx puts header values in some messages ("Illegal header value b'Bearer ...'"), so only the class is kept
    def fail(request):
        raise httpx.LocalProtocolError("Illegal header value b'Bearer secret-token\\n'")

    world.answer = fail
    assert post(world).status_code == 502
    log = db.scalar(select(Log).where(Log.user_id == world.user.id, Log.event == "render.live_unavailable"))
    assert log.data["reason"] == "connection: LocalProtocolError"
    assert "secret" not in str(log.data)
