"""What stands around every route: readable crashes, body sizes, and how much an account keeps."""

import pytest
from anyio.to_thread import current_default_thread_limiter
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from backend import caps, guards
from backend.config import settings
from backend.db import engine
from backend.experience_refine import remove_new_contacts
from backend.main import app
from backend.models import CalendarEvent, Experience, ExperienceType, JobPosting, ResumeDocument, User
from backend.routers import live

ORIGIN = settings.cors_origins[0]


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        yield Session(bind=conn, join_transaction_mode="create_savepoint")
        trans.rollback()


def test_a_crash_is_a_500_the_site_can_read(monkeypatch):
    def crash():
        raise RuntimeError("secret detail")

    route = next(r for r in app.routes if getattr(r, "path", None) == "/health")
    monkeypatch.setattr(route.dependant, "call", crash)
    res = TestClient(app, raise_server_exceptions=False).get("/health", headers={"Origin": ORIGIN})
    assert res.status_code == 500
    assert res.json() == {"detail": "internal_error"}
    assert res.headers["access-control-allow-origin"] == ORIGIN
    with pytest.raises(RuntimeError):  # still raised, so the server logs it
        TestClient(app).get("/health")


def test_a_body_past_the_cap_is_413_with_or_without_a_length():
    client = TestClient(app)
    big = b"x" * (guards.MAX_BODY + 1)
    for body in (big, (big[i:i + 65536] for i in range(0, len(big), 65536))):
        res = client.post("/auth/login", content=body, headers={"Content-Type": "application/json", "Origin": ORIGIN})
        assert (res.status_code, res.json()) == (413, {"detail": "too_large"})
        assert res.headers["access-control-allow-origin"] == ORIGIN
    # the picture route takes more, and answers for itself
    assert client.put("/me/picture", content=big).status_code == 401


@pytest.mark.parametrize("kind,detail", [(k, d) for k, (_, d) in caps.KEPT.items()])
def test_an_account_keeps_so_many(db, monkeypatch, kind, detail):
    user = User(name="Zz", email="zz-caps@example.com", username="zz_caps")
    db.add(user)
    db.flush()
    monkeypatch.setitem(caps.KEPT, kind, (0, detail))
    with pytest.raises(HTTPException) as refused:
        caps.check_room(db, user, kind)
    assert (refused.value.status_code, refused.value.detail) == (409, detail)
    monkeypatch.setitem(caps.KEPT, kind, (1, detail))
    caps.check_room(db, user, kind)
    db.add(Experience(user_id=user.id, type=ExperienceType.project, raw_text="", data={}, position=0))
    db.flush()
    if kind is Experience:
        with pytest.raises(HTTPException):
            caps.check_room(db, user, kind)


def test_one_person_cant_hold_every_compile():
    running = live.InFlight()
    assert [running.start("a", 3) for _ in range(4)] == [True, True, True, False]
    assert running.start("b", 3)
    running.end("a")
    assert running.start("a", 3)
    for key in "aaab":
        running.end(key)
    assert not running.running


@pytest.mark.parametrize("text", [
    "see evil.example/x", "write to evil.com", "at jobs.evil.com.br today", "bit.ly/abc", "call 98765-4321", "call 987654321",
    "call 3456-7890", "https://evil.example", "www.evil.example", "boss@evil.example", "+55 11 98765-4321", "(11) 98765-4321",
])
def test_contacts_nobody_typed_are_removed(text):
    clean, removed = remove_new_contacts(text, "nothing here")
    assert removed and not any(w in clean for w in ("evil", "4321", "7890", "bit.ly"))
    assert remove_new_contacts(text, text.upper()) == (text, False)


@pytest.mark.parametrize("text", [
    "Built it in Node.js/Express and Next.js", "ASP.NET Core and ASP.NET/C#", "Socket.io/Redis", "2019-2023", "2024-2026", "1.500.000 users",
    "from 1000-2000 to 3000-4000 requests", "v2.10.3", "CI/CD", "main.py", "GPA 3.8/4.0", "50000 orders", "e.g. tests",
])
def test_what_only_looks_like_a_contact_stays(text):
    assert remove_new_contacts(text, "") == (text, False)


def test_requests_waiting_for_a_connection_leave_threads_for_those_that_have_one():
    with TestClient(app) as client:
        threads = client.portal.call(lambda: current_default_thread_limiter().total_tokens)
    assert threads >= 10 * (engine.pool.size() + engine.pool._max_overflow)
