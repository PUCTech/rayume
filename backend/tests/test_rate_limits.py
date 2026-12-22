"""Tries sent at the same moment are all counted. Commits, so it cleans up after itself. Needs Postgres."""

import secrets
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
from sqlalchemy import delete, update
from sqlalchemy.orm import Session

from backend.config import settings
from backend.db import engine
from backend.models import RateLimit
from backend.rate_limits import give_back, seconds_to_wait

LIMIT = 10, timedelta(minutes=15)


@pytest.fixture
def key(monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    name = f"zz-{secrets.token_hex(6)}"
    yield name
    with Session(engine) as db:
        db.execute(delete(RateLimit).where(RateLimit.key == name))
        db.commit()


def attempt(key):
    with Session(engine) as db:
        wait = seconds_to_wait(db, key, LIMIT)
        db.commit()
        return wait


def test_forty_guesses_at_once_let_ten_through(key):
    with ThreadPoolExecutor(8) as pool:
        waits = list(pool.map(attempt, [key] * 40))
    assert waits.count(0) == 10
    assert all(890 < w <= 900 for w in waits if w)


def test_a_try_given_back_and_a_window_that_passed(key):
    for _ in range(10):
        attempt(key)
    with Session(engine) as db:
        give_back(db, key)
        db.commit()
    assert attempt(key) == 0
    assert attempt(key) > 0
    with Session(engine) as db:
        db.execute(update(RateLimit).where(RateLimit.key == key).values(window_start=RateLimit.window_start - timedelta(minutes=16)))
        db.commit()
    assert attempt(key) == 0
