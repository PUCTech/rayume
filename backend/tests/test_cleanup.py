"""What cleanup deletes and what it leaves. Needs Postgres."""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import inspect, select

from backend import cleanup, dispatcher
from backend.models import AiCall, Event, Log, OAuthClient, OAuthCode, PasswordResetToken, RateLimit, RefreshToken, User, UserSession
from test_auth import EMAIL, client, db, register  # noqa: F401 (fixtures)


def test_only_what_is_past_its_time_goes(client, db):  # noqa: F811
    register(client)
    user = db.scalar(select(User).where(User.email == EMAIL))
    now, user_id = datetime.now(timezone.utc), user.id
    app = OAuthClient(client_id=f"zz-{uuid4()}", name="zz", redirect_uris=[])
    db.add(app)
    db.flush()

    def rows(age):
        """One of each, `age` past the moment its rule counts from."""
        then, mark = now - age, uuid4().hex
        ended = {"ended_at": now - timedelta(days=9), "end_reason": "logout"}
        return [
            Log(user_id=user.id, level="info", event="zz", created_at=then - timedelta(days=90)),
            RefreshToken(user_id=user.id, family_id=uuid4(), token_hash=mark, expires_at=then),
            UserSession(user_id=user.id, secret_hash=mark, rotated_at=now, last_seen_at=now, client="web", expires_at=then, **ended),
            PasswordResetToken(user_id=user.id, token_hash=mark, expires_at=then - timedelta(days=1)),
            OAuthCode(code_hash=mark, client_id=app.id, user_id=user.id, redirect_uri="x", code_challenge="x", expires_at=then - timedelta(days=1)),
            Event(user_id=user.id, name="visit", source="web", props={}, created_at=then - timedelta(days=761)),
            RateLimit(key=mark, count=1, window_start=then - timedelta(days=2)),
        ]

    old, young = rows(timedelta(minutes=5)), rows(timedelta(minutes=-5))
    calls = [AiCall(user_id=user.id, purpose="chat", model="zz", status="ok", entity_id=uuid4(), cost_usd=1,
                    started_at=now - timedelta(days=days)) for days in (91, 89)]
    db.add_all([*old, *young, *calls])
    db.flush()
    keys = [(type(row), inspect(row).identity) for row in old + young + calls]
    cleanup.clean(db)
    db.expunge_all()
    left = [db.get(model, key) for model, key in keys]
    assert [row is not None for row in left] == [False] * 7 + [True] * 9
    calls = left[-2:]
    # the call's cost stays, whose it was goes
    assert (calls[0].user_id, calls[0].entity_id, calls[0].cost_usd) == (None, None, 1)
    assert calls[1].user_id == user_id


def test_the_dispatcher_cleans_once_a_day_and_survives_a_failure(monkeypatch):
    from sqlalchemy.exc import OperationalError
    ran = []

    def fail():
        ran.append(1)
        raise OperationalError("x", {}, Exception("down"))

    monkeypatch.setattr(cleanup, "main", fail)
    last = dispatcher.clean_daily(float("-inf"), 1000)
    assert last == 1000 and len(ran) == 1
    assert dispatcher.clean_daily(last, 1000 + 3600) == 1000 and len(ran) == 1
    assert dispatcher.clean_daily(last, 1000 + 86400) == 87400 and len(ran) == 2
