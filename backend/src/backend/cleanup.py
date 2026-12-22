"""Deletes what the privacy policy says we don't keep: `python -m backend.cleanup`. The dispatcher runs it once a day.

Every rule is by age only, so it can run at any time, twice, or after weeks without running."""

import logging
from datetime import timedelta

from sqlalchemy import delete, func, update
from sqlalchemy.orm import Session

from .db import engine
from .models import AiCall, Event, Log, OAuthCode, PasswordResetToken, RateLimit, RefreshToken, UserSession

log = logging.getLogger("backend.cleanup")

RECORDS = timedelta(days=90)  # frontend/app/[lang]/legal/info.ts, logRetentionDays
EVENTS = timedelta(days=761)  # 25 months: this semester beside the same one a year ago (eventMonths)
SPENT = timedelta(days=1)  # longer than any limit looks back


def clean(db: Session) -> dict[str, int]:
    """How many rows went, by table."""
    def older(column, than=timedelta(0)):
        return column < func.now() - than

    gone = {model.__tablename__: db.execute(delete(model).where(where)).rowcount for model, where in (
        (Log, older(Log.created_at, RECORDS)),
        (Event, older(Event.created_at, EVENTS)),
        (RefreshToken, older(RefreshToken.expires_at)),
        (UserSession, older(UserSession.expires_at)),  # an ended one stays until its deadline
        (PasswordResetToken, older(PasswordResetToken.expires_at, SPENT)),
        (OAuthCode, older(OAuthCode.expires_at, SPENT)),
        (RateLimit, older(RateLimit.window_start, 2 * SPENT)),
    )}
    # what a call cost stays; whose it was goes
    gone["ai_calls"] = db.execute(update(AiCall).where(AiCall.user_id.is_not(None), older(AiCall.started_at, RECORDS))
                                  .values(user_id=None, entity_id=None)).rowcount
    db.commit()
    return gone


def main() -> None:
    with Session(engine) as db:
        log.info("cleaned up: %s", ", ".join(f"{table} {n}" for table, n in clean(db).items()))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    main()
