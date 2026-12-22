"""How many tries a key gets in a window (docs/database/README.md, rate_limits). A key names what is limited and whose
it is, like `login:ip:203.0.113.7`; every API instance shares them.

A try is counted before the thing it guards is checked, in one statement, so guesses sent at the same moment can't all
read the same count and get through."""

from datetime import timedelta

from fastapi import HTTPException, Request
from sqlalchemy import case, func, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .config import settings
from .dependencies import client_ip
from .models import RateLimit

Limit = tuple[int, timedelta]  # tries, in a window that starts at the first one


def by_ip(name: str, request: Request) -> str:
    return f"{name}:ip:{client_ip(request)}"


def refuse(detail: str, seconds: int) -> HTTPException:
    return HTTPException(429, detail, headers={"Retry-After": str(seconds)})


def seconds_to_wait(db: Session, key: str, limit: Limit) -> int:
    """Count one try. 0 when it's within the limit, else how long until the window ends.

    The row stays locked until the caller commits: commit before slow work, or the next try waits for it."""
    if not settings.rate_limits_enabled:
        return 0
    tries, window = limit
    over = RateLimit.window_start <= func.now() - window
    count, left = db.execute(
        insert(RateLimit).values(key=key, window_start=func.now(), count=1)
        .on_conflict_do_update(index_elements=[RateLimit.key], set_={
            "count": case((over, 1), else_=RateLimit.count + 1),
            "window_start": case((over, func.now()), else_=RateLimit.window_start),
        })
        .returning(RateLimit.count, RateLimit.window_start + window - func.now())
    ).one()
    return max(1, int(left.total_seconds())) if count > tries else 0


def count_try(db: Session, key: str, limit: Limit, detail: str = "rate_limited") -> None:
    """Count one try, or 429. A refused one isn't saved: raising ends the request's transaction."""
    if wait := seconds_to_wait(db, key, limit):
        raise refuse(detail, wait)


def give_back(db: Session, key: str) -> None:
    """The try was right, so it doesn't count: these limits are on failures."""
    db.execute(update(RateLimit).where(RateLimit.key == key, RateLimit.count > 0).values(count=RateLimit.count - 1))
