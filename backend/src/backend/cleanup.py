"""Deletes what the privacy policy says we don't keep: `python -m backend.cleanup`. The dispatcher runs it once a day.

Every rule is by age only, so it can run at any time, twice, or after weeks without running."""

import logging
import re
from datetime import timedelta

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from .db import engine
from .models import (SENT, AiCall, ChatMessage, Event, JobPosting, Log, OAuthCode, PasskeyChallenge, PasswordResetToken, Payment, RateLimit, RefreshToken,
                     Resume, ResumeDocument, ResumeRender, SignInCode, User, UserSession)
from .storage import get_storage, render_key

log = logging.getLogger("backend.cleanup")

RECORDS = timedelta(days=90)  # frontend/app/[lang]/legal/info.ts, logRetentionDays
EVENTS = timedelta(days=761)  # 25 months: this semester beside the same one a year ago (eventMonths)
DELETED = timedelta(days=30)  # how long a deleted resume can come back
OURS = re.compile(r"/((?:pictures|logos)/[A-Za-z0-9_-]{22}\.webp)$")
BOOKS = timedelta(days=5 * 365 + 2)  # five years of payments, what tax authorities can ask about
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
        (SignInCode, older(SignInCode.expires_at, SPENT)),
        (PasskeyChallenge, older(PasskeyChallenge.expires_at)),
        (OAuthCode, older(OAuthCode.expires_at, SPENT)),
        (RateLimit, older(RateLimit.window_start, 2 * SPENT)),
        (Payment, older(Payment.created_at, BOOKS)
         | (Payment.status.in_(("pending", "failed", "expired")) & older(Payment.created_at, DELETED))),
    )}
    # what a call cost stays; whose it was goes
    gone["ai_calls"] = db.execute(update(AiCall).where(AiCall.user_id.is_not(None), older(AiCall.started_at, RECORDS))
                                  .values(user_id=None, entity_id=None)).rowcount
    db.commit()
    # a deleted resume, but for the versions jobs were sent: those stay, without their chat, until no job holds them
    deleted = older(ResumeDocument.deleted_at, DELETED)
    erase(db, Resume, Resume.document.has(deleted) & ~SENT)
    db.execute(delete(ChatMessage).where(ChatMessage.resume_id.in_(select(Resume.id).where(Resume.document.has(deleted)))))
    gone["resume_documents"] = db.execute(delete(ResumeDocument).where(
        deleted, ~select(Resume.id).where(Resume.document_id == ResumeDocument.id).exists())
        .execution_options(synchronize_session=False)).rowcount
    db.commit()
    gone["users"] = erase(db, User, older(User.erase_after))
    return gone


def erase(db: Session, model: type[User] | type[Resume], where) -> int:
    """Accounts or resume versions, each with everything in it. Its files go first: if one can't be deleted, the row stays and
    the next run tries again. The rest of the database follows by cascade; logs, AI calls and events lose their owner."""
    done = 0
    while (row := db.scalar(select(model).where(where).limit(1).with_for_update(skip_locked=True, of=model))) is not None:
        inside = (Resume.user_id if model is User else Resume.id) == row.id
        files = [render_key(id) for id in db.scalars(select(ResumeRender.id).join(Resume, Resume.id == ResumeRender.resume_id).where(inside))]
        if model is User:
            urls = [row.picture_url, *db.scalars(select(JobPosting.logo_url).where(JobPosting.user_id == row.id))]
            # by the end of the URL: API_PUBLIC_URL may not be set where this runs. A provider's avatar isn't ours
            files += [found[1] for url in urls if (found := OURS.search(url or ""))]
        for key in files:
            get_storage().delete(key)
        db.execute(delete(model).where(model.id == row.id))
        db.commit()
        done += 1
    return done


def main() -> None:
    with Session(engine) as db:
        log.info("cleaned up: %s", ", ".join(f"{table} {n}" for table, n in clean(db).items()))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    main()
