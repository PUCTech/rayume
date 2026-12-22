"""One row per AI call (docs/database/README.md, ai_calls), and the limits counted from them.

`ai_call` wraps the call itself. It never keeps the database busy while the model works: a dozen people waiting for
the AI used to hold every pooled connection, and everyone else waited with them. So a route reads what it needs before
the block, and after it takes the user lock, reads again and writes, because minutes may have passed.
"""

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Literal

import httpx
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import settings
from .dependencies import lock_user
from .models import AiCall, User

Purpose = Literal["tailor", "change", "refine", "import", "keywords", "rescore", "chat", "fit", "fit_preview", "faq"]
# what a user asks for, one at a time; a score made with a save, the extension's previews and the FAQ aren't in it
ASKED = ("tailor", "change", "refine", "import", "keywords", "rescore", "chat")
PER_MINUTE = 10
# a call still running after this died with its process, and no longer keeps the user from asking again
LEASE = timedelta(minutes=2)


def refuse(detail: str, seconds: int) -> HTTPException:
    return HTTPException(429, detail, headers={"Retry-After": str(seconds)})


def count(db: Session, since: timedelta, *where) -> int:
    return db.scalar(select(func.count()).select_from(AiCall)
                     .where(AiCall.started_at > datetime.now(timezone.utc) - since, *where))


def check_limits(db: Session, user: User, purpose: Purpose) -> None:
    """429 before the model is asked: `rate_limited` (one at a time, 10 a minute) or `daily_limit`. The daily ones cap
    what we spend, so they hold even with RATE_LIMITS_ENABLED off."""
    if purpose in ASKED:
        lock_user(user, db)  # two requests at once can't both find the turn free
        asked = AiCall.user_id == user.id, AiCall.purpose.in_(ASKED)
        if count(db, LEASE, *asked, AiCall.status == "running"):
            raise refuse("rate_limited", 60)
        if settings.rate_limits_enabled and count(db, timedelta(minutes=1), *asked) >= PER_MINUTE:
            raise refuse("rate_limited", 60)
        if count(db, timedelta(days=1), *asked) >= settings.ai_calls_per_day:
            raise refuse("daily_limit", 3600)
    # the FAQ is left out: it has its own hourly cap, and visitors must not be able to use up the users' day
    if count(db, timedelta(days=1), AiCall.purpose != "faq") >= settings.ai_calls_per_day_total:
        raise refuse("daily_limit", 3600)


@contextmanager
def ai_call(db: Session, user: User | None, purpose: Purpose, fails: str | None, model: str | None = None) -> Iterator[AiCall]:
    """Run the block as one recorded AI call. Tell it what the model used with `call.used(...)`.

    When the model fails (httpx.HTTPError or ValueError) the row says so and the route answers 502 `fails`; with
    `fails=None` the block just ends, for a call its caller can do without. Everything loaded before the block can be
    read inside it without a query; after it, every object is stale and reads itself again."""
    if user is not None and purpose != "fit":  # a visitor's FAQ has its own limits; a fit is part of a save that passed
        check_limits(db, user, purpose)
    call = AiCall(user_id=user and user.id, purpose=purpose, model=model or settings.ai_model, status="running",
                  started_at=datetime.now(timezone.utc))
    db.add(call)
    # commit lets go of the connection; not expiring keeps what the block reads in memory, or reading it would take one back
    expire, db.expire_on_commit = db.expire_on_commit, False
    try:
        db.commit()
    finally:
        db.expire_on_commit = expire
    try:
        yield call
        call.status = "ok"
    except BaseException as e:
        call.status = "failed"
        # the kind of failure only (an AI 429 or 503, a timeout, output that fails validation), never its text
        status = e.response.status_code if isinstance(e, httpx.HTTPStatusError) else None
        call.error = type(e).__name__ + (f" {status}" if status else "")
        if not isinstance(e, (httpx.HTTPError, ValueError)):
            raise
        if fails is not None:
            raise HTTPException(502, fails) from None
    finally:
        # its own commit: whatever the route saves next can fail without losing the call or keeping the turn
        call.finished_at = datetime.now(timezone.utc)
        db.commit()
