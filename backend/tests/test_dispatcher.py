"""The dispatcher's loop against a fake worker: claim, compile, store, and every failure path.

The worker is replaced by a function (compile_pdf is monkeypatched), so nothing runs TeX here.
Tests run in one rolled-back transaction, like the API tests.
"""

import json
import secrets
import time
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend import dispatcher
from backend.compile_client import CompileResult
from backend.latex import build_body
from backend.config import settings
from backend.db import engine
from backend.models import Log, LogLevel, RenderStatus, Resume, ResumeRender, Template, User
from backend.storage import LocalStorage, render_key

PDF = b"%PDF-1.7 zz"
OLD = datetime(2000, 1, 1, tzinfo=timezone.utc)
RESUME_CONTENT = {
    "profile": {"name": "Zz Secret Name", "email": "zz@example.com", "links": []},
    "entries": [{"type": "professional", "title": "Zz Secret Title", "organization": "Zz Corp",
                 "start": "2022-01", "end": None, "location": None, "bullets": ["Zz secret bullet"],
                 "hard_skills": [], "soft_skills": []}],
}


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        yield db
        trans.rollback()


@pytest.fixture
def store(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path / "store")
    monkeypatch.setattr(settings, "render_worker_url", "http://worker.test")
    monkeypatch.setattr(settings, "compile_token", "tok-" + "t" * 40)
    return tmp_path / "store"


@pytest.fixture
def world(db, store, monkeypatch):
    suffix = secrets.token_hex(4)
    user = User(name="Zz", email=f"zz-{suffix}@example.com", username=f"zz_{suffix}")
    slug = f"zz-{suffix}"  # the seeded "classic" row is in the shared database; use our own slug
    tpl = Template(slug=slug, name="Zz", tags=[], tex_source=r"\documentclass{article} % zz")
    db.add_all([user, tpl])
    db.flush()
    monkeypatch.setitem(dispatcher.BODY_TEMPLATES, slug, build_body)
    resume = Resume(public_id=f"zz{suffix}"[:12].ljust(12, "0"), version=1, user_id=user.id,
                    template_id=tpl.id, title="Zz", content=RESUME_CONTENT)
    db.add(resume)
    db.flush()
    # very old, so this row is the oldest queued one even when the shared dev database holds queued renders
    render = ResumeRender(resume_id=resume.id, template_id=tpl.id, kind="pdf", content_hash="c" * 64,
                          status=RenderStatus.queued, created_at=OLD)
    db.add(render)
    db.flush()
    return SimpleNamespace(user=user, tpl=tpl, resume=resume, render=render)


def worker(monkeypatch, result=None, exc=None):
    """Replaces the worker call; records each call so a test can see what was sent."""
    calls = []

    def fake(**kwargs):
        calls.append(kwargs)
        if exc is not None:
            raise exc
        return result

    monkeypatch.setattr(dispatcher, "compile_pdf", fake)
    return calls


def logs(db, event, render):
    # only this test's render: the shared dev database keeps events from other runs
    return db.scalars(select(Log).where(Log.event == event, Log.entity_id == render.id)).all()


def reload(db, render):
    db.refresh(render)
    return render


# --- the happy path ------------------------------------------------------------

def test_success_stores_the_pdf_and_marks_ok(db, world, store, monkeypatch):
    calls = worker(monkeypatch, CompileResult(200, pdf=PDF))
    assert dispatcher.process_one(db) == "done"
    render = reload(db, world.render)
    assert render.status == RenderStatus.ok
    assert render.file_url == render_key(render.id)
    assert render.error is None
    assert LocalStorage(store).path_for(render.file_url).read_bytes() == PDF
    assert len(logs(db, "render.ok", world.render)) == 1
    # the worker got the template's own source and a body built from the resume
    assert calls[0]["template"] == world.tpl.slug and calls[0]["tex"] == world.tpl.tex_source
    assert "Zz Secret Title" in calls[0]["body"] and calls[0]["token"] == settings.compile_token


def test_style_is_set_in_the_template_and_hand_written_tex_goes_alone(db, world, monkeypatch):
    world.resume.content = RESUME_CONTENT | {"setup": {"font": None, "size": "12", "margin": None}}
    db.flush()
    calls = worker(monkeypatch, CompileResult(200, pdf=PDF))
    dispatcher.process_one(db)
    assert calls[0]["tex"].startswith(r"\documentclass[12pt]{article}") and calls[0]["body"]

    world.resume.content = RESUME_CONTENT | {"tex": r"\documentclass{article} % by hand"}
    world.render.status = RenderStatus.queued
    db.flush()
    dispatcher.process_one(db)
    assert calls[1]["tex"] == r"\documentclass{article} % by hand" and calls[1]["body"] is None


def test_claim_takes_the_oldest_queued_row_and_marks_it_running(db, world):
    older = world.render
    newer = ResumeRender(resume_id=world.resume.id, template_id=world.tpl.id, kind="pdf",
                         content_hash="d" * 64, status=RenderStatus.queued,
                         created_at=OLD + timedelta(days=1))
    db.add(newer)
    db.flush()
    claimed = dispatcher.claim_next(db)
    assert claimed.id == older.id
    assert reload(db, older).status == RenderStatus.running
    assert reload(db, newer).status == RenderStatus.queued


# --- failures: one short message for the user, the detail in the database only ------

def test_422_fails_with_the_user_message_and_keeps_the_worker_lines_in_the_database(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(422, error_lines=["error: main.tex:3: Undefined control sequence"]))
    assert dispatcher.process_one(db) == "done"
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed and render.file_url is None
    assert render.error.splitlines() == [
        dispatcher.MSG_LAYOUT, "error: main.tex:3: Undefined control sequence",
    ]


def test_422_log_has_ids_and_codes_but_no_lines_or_content(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(422, error_lines=["error: main.tex:3: Zz Secret Title"]))
    dispatcher.process_one(db)
    event = logs(db, "render.layout_error", world.render)[0]
    dumped = json.dumps(event.data)
    assert event.data == {"kind": "pdf", "template": world.tpl.slug, "status_code": 422}
    assert "Zz" not in dumped and "Secret" not in dumped
    assert event.entity_id == world.render.id and event.user_id == world.user.id


@pytest.mark.parametrize("status,message", [
    (413, dispatcher.MSG_TOO_LONG),
    (500, dispatcher.MSG_UNAVAILABLE),
    (503, dispatcher.MSG_UNAVAILABLE),
])
def test_worker_errors_fail_the_row_with_a_safe_message(db, world, monkeypatch, status, message):
    worker(monkeypatch, CompileResult(status))
    dispatcher.process_one(db)
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed
    assert render.error.splitlines()[0] == message


def test_429_puts_the_row_back_in_the_queue_without_failing_it(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(429))
    assert dispatcher.process_one(db) == "requeued"
    render = reload(db, world.render)
    assert render.status == RenderStatus.queued and render.error is None


def test_timeout_fails_with_the_timeout_message(db, world, monkeypatch):
    worker(monkeypatch, exc=httpx.ReadTimeout("slow"))
    dispatcher.process_one(db)
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed
    assert render.error.splitlines()[0] == dispatcher.MSG_TIMEOUT
    assert len(logs(db, "render.timeout", world.render)) == 1


def test_unreachable_worker_fails_with_the_unavailable_message(db, world, monkeypatch):
    worker(monkeypatch, exc=httpx.ConnectError("refused"))
    dispatcher.process_one(db)
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed
    assert render.error.splitlines()[0] == dispatcher.MSG_UNAVAILABLE


def test_a_bad_worker_token_is_logged_as_an_error(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(401))
    dispatcher.process_one(db)
    event = logs(db, "render.failed", world.render)[0]
    assert event.level == LogLevel.error and event.data["status_code"] == 401


def test_an_unexpected_exception_never_leaves_the_row_running(db, world, monkeypatch):
    worker(monkeypatch, exc=RuntimeError("bug with Zz Secret Title inside"))
    dispatcher.process_one(db)
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed
    assert render.error.splitlines()[0] == dispatcher.MSG_ERROR
    assert "Secret" not in json.dumps(logs(db, "render.error", world.render)[0].data)


def test_a_failed_store_fails_the_row(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(200, pdf=PDF))

    class Broken:
        def put(self, key, data):
            raise OSError("disk full")

    monkeypatch.setattr(dispatcher, "get_storage", lambda: Broken())
    dispatcher.process_one(db)
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed and render.file_url is None
    assert render.error.splitlines()[0] == dispatcher.MSG_STORE


def test_a_template_without_a_body_builder_fails_before_calling_the_worker(db, world, monkeypatch):
    world.tpl.slug = f"zz-unmapped-{secrets.token_hex(4)}"  # no body builder for this one
    db.flush()
    calls = worker(monkeypatch, CompileResult(200, pdf=PDF))
    dispatcher.process_one(db)
    assert calls == []
    render = reload(db, world.render)
    assert render.status == RenderStatus.failed
    assert render.error.splitlines()[0] == dispatcher.MSG_NO_TEMPLATE


def test_a_row_failed_then_posted_again_goes_round_once_more(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(422, error_lines=["error: main.tex:1: x"]))
    dispatcher.process_one(db)
    assert reload(db, world.render).status == RenderStatus.failed
    # the API resets a failed row to queued; the next pass compiles it again and succeeds
    world.render.status = RenderStatus.queued
    db.flush()
    worker(monkeypatch, CompileResult(200, pdf=PDF))
    assert dispatcher.process_one(db) == "done"
    assert reload(db, world.render).status == RenderStatus.ok


# --- stale renders -------------------------------------------------------------

def test_a_render_stuck_in_running_goes_back_to_queued(db, world):
    world.render.status = RenderStatus.running
    world.render.updated_at = datetime.now(timezone.utc) - timedelta(hours=1)
    db.flush()
    assert dispatcher.requeue_stale(db, datetime.now(timezone.utc)) >= 1
    assert reload(db, world.render).status == RenderStatus.queued


def test_a_recent_running_render_is_left_alone(db, world):
    world.render.status = RenderStatus.running
    db.flush()
    dispatcher.requeue_stale(db, datetime.now(timezone.utc))
    assert reload(db, world.render).status == RenderStatus.running


# --- the logs never carry content, tokens or storage keys ----------------------------

def test_no_event_carries_resume_text_or_the_token(db, world, monkeypatch):
    worker(monkeypatch, CompileResult(422, error_lines=["error: main.tex:1: Zz Secret Title"]))
    dispatcher.process_one(db)
    rows = db.scalars(select(Log).where(Log.entity_id == world.render.id)).all()
    assert rows
    for row in rows:
        dumped = json.dumps(row.data, default=str) + row.event
        assert "Secret" not in dumped and settings.compile_token not in dumped
        assert "renders/" not in dumped


def test_the_dispatcher_refuses_to_start_without_its_settings(monkeypatch):
    monkeypatch.setattr(settings, "render_worker_url", "")
    with pytest.raises(SystemExit):
        dispatcher.main()


def test_heartbeat_pings_at_most_once_a_minute_and_survives_a_failed_ping(monkeypatch):
    calls = []

    def fake_get(url, timeout):
        calls.append(url)
        raise httpx.ConnectError("down")

    monkeypatch.setattr(dispatcher.httpx, "get", fake_get)
    monkeypatch.setattr(settings, "dispatcher_heartbeat_url", "")
    assert dispatcher.ping_heartbeat(float("-inf"), 100.0) == float("-inf") and calls == []

    monkeypatch.setattr(settings, "dispatcher_heartbeat_url", "https://hb.test/x")
    last = dispatcher.ping_heartbeat(float("-inf"), 100.0)
    assert last == 100.0 and calls == ["https://hb.test/x"]
    assert dispatcher.ping_heartbeat(last, 159.0) == 100.0 and len(calls) == 1
    assert dispatcher.ping_heartbeat(last, 160.0) == 160.0 and len(calls) == 2


def test_a_queued_render_wakes_the_dispatcher_before_its_poll():
    """The API's NOTIFY ends the dispatcher's wait at once; without one it waits the full poll. Needs Postgres."""
    import threading

    from sqlalchemy import text as sql

    from backend import dispatcher
    from backend.db import engine as eng
    from backend.routers.renders import wake_dispatcher

    conn = dispatcher.listen()
    assert conn is not None
    try:
        start = time.monotonic()
        dispatcher.wait_for_work(conn, 0.3)
        assert time.monotonic() - start >= 0.3  # nothing queued: the full poll

        def queue():
            time.sleep(0.1)
            with Session(eng) as db:
                wake_dispatcher(db)
                db.commit()

        threading.Thread(target=queue).start()
        start = time.monotonic()
        assert dispatcher.wait_for_work(conn, 5) is conn
        assert time.monotonic() - start < 2  # woken by the notify, not the 5 s poll
    finally:
        conn.close()


def test_render_log_line_has_no_ids_and_survives_a_failed_send(monkeypatch):
    sent = []

    def fake_post(url, json, timeout, headers):
        sent.append((url, json, headers))
        raise httpx.ConnectError("down")

    monkeypatch.setattr(dispatcher.httpx, "post", fake_post)
    monkeypatch.setattr(settings, "render_logs_token", "")
    monkeypatch.setattr(settings, "render_logs_url", "https://logs.test")
    dispatcher.ship_render_log("render.ok", 840, {"kind": "export", "template": "jake"})
    assert sent == []

    monkeypatch.setattr(settings, "render_logs_token", "tok")
    dispatcher.ship_render_log("render.timeout", 30000, {"kind": "export", "template": "jake"})
    (url, line, headers), = sent
    assert url == "https://logs.test" and headers == {"Authorization": "Bearer tok"}
    assert {k: v for k, v in line.items() if k != "dt"} == {"message": "render.timeout", "event": "render.timeout", "ok": False,
                                                            "duration_ms": 30000, "template": "jake", "kind": "export"}
