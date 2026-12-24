"""How many of each thing an account keeps: far past what a job hunt needs, so only a script meets them."""

from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import CalendarEvent, Experience, JobPosting, ResumeDocument, User

EXPERIENCES, RESUMES, JOBS, EVENTS = 200, 1000, 2000, 2000
KEPT = {
    Experience: (EXPERIENCES, "too_many_experiences"),
    ResumeDocument: (RESUMES, "too_many_resumes"),
    JobPosting: (JOBS, "too_many_jobs"),
    CalendarEvent: (EVENTS, "too_many_events"),
}
VERSIONS_PER_DAY = 2000, timedelta(days=1)


def check_room(db: Session, user: User, kind: type) -> None:
    """409 when the account already keeps as many as it may. Asked before the AI writes one, so none is paid for and
    then refused."""
    most, detail = KEPT[kind]
    mine = select(func.count()).select_from(kind).where(kind.user_id == user.id)
    if kind is ResumeDocument:
        mine = mine.where(ResumeDocument.deleted_at.is_(None))
    if db.scalar(mine) >= most:
        raise HTTPException(409, detail)
