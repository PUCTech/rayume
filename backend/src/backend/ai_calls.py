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
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from . import billing
from .config import settings
from .dependencies import lock_user
from .models import AiCall, User
from .rate_limits import refuse

Purpose = Literal["tailor", "change", "translate", "refine", "import", "keywords", "rescore", "chat", "chat_search", "fit", "fit_preview", "keywords_preview", "skills_preview", "skills", "faq", "prep", "page", "search"]
# what a user asks for, one at a time; a score made with a save, the extension's previews, the home page's skill check, the FAQ and
# the links and searches read before a chat's answer (several at once, with a limit of their own) aren't in it
ASKED = ("tailor", "change", "translate", "refine", "import", "keywords", "rescore", "chat", "chat_search", "prep")
PER_MINUTE = 10
# the production checks' own account (docs/backend/smoke-tests.md): it writes a resume at every deploy, more than Free's month
SMOKE_ACCOUNT = "delivered+rayume-smoke@resend.dev"
# a call still running after this died with its process, and no longer keeps the user from asking again
LEASE = timedelta(minutes=2)


def count(db: Session, since: timedelta, *where) -> int:
    return db.scalar(select(func.count()).select_from(AiCall)
                     .where(AiCall.started_at > datetime.now(timezone.utc) - since, *where))


def tailored(db: Session, user: User) -> int:
    """How many resumes our AI wrote for them this calendar month, the ones being written included. A failed one isn't
    counted, nor one that ended with nothing saved (a version_conflict) once its turn is over."""
    now = datetime.now(timezone.utc)
    return db.scalar(select(func.count()).select_from(AiCall).where(
        AiCall.user_id == user.id, AiCall.purpose == "tailor", AiCall.status != "failed",
        AiCall.started_at >= billing.month(now)[0],
        or_(AiCall.entity_id.is_not(None), AiCall.started_at > now - LEASE)))


def chatted(db: Session, user: User) -> int:
    return db.scalar(select(func.count()).select_from(AiCall).where(
        AiCall.user_id == user.id, AiCall.purpose == "chat", AiCall.status != "failed",
        AiCall.started_at >= billing.month(datetime.now(timezone.utc))[0]))


def check_plan(db: Session, user: User, purpose: Purpose) -> None:
    """429 `plan_limit` when the month's tailored resumes are used up, or `chat_limit` when its chat messages are, with
    the seconds until the next month. Never while the plans aren't on sale."""
    if not settings.plans_on_sale or user.email == SMOKE_ACCOUNT:
        return
    running = billing.periods(db, user)
    plan = billing.PLANS[running[0][0] if running else "free"]
    if (chatted(db, user) >= plan.chat) if purpose == "chat" else (tailored(db, user) >= plan.tailored):
        now = datetime.now(timezone.utc)
        raise refuse("chat_limit" if purpose == "chat" else "plan_limit", int((billing.month(now)[1] - now).total_seconds()) + 1)


def check_limits(db: Session, user: User, purpose: Purpose) -> None:
    """429 before the model is asked: `rate_limited` (one at a time, 10 a minute), `plan_limit`, `chat_limit` or `daily_limit`. The daily
    ones cap what we spend, so they hold even with RATE_LIMITS_ENABLED off."""
    if purpose in ASKED:
        lock_user(user, db)  # two requests at once can't both find the turn free
        asked = AiCall.user_id == user.id, AiCall.purpose.in_(ASKED)
        if count(db, LEASE, *asked, AiCall.status == "running"):
            raise refuse("rate_limited", 60)
        if settings.rate_limits_enabled and count(db, timedelta(minutes=1), *asked) >= PER_MINUTE:
            raise refuse("rate_limited", 60)
        if purpose in ("tailor", "chat"):
            check_plan(db, user, purpose)  # under the lock: two requests can't both take the last one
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
