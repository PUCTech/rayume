"""Usage events, docs/backend/endpoints/events.md. The API records what it sees itself; the browser reports the rest here."""

from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Body, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import events
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import LIVE, AiCall, Event, Resume
from ..rate_limits import Limit, count_try
from ..schemas import DownloadReport, EventOut, SuggestionReport

router = APIRouter(prefix="/events", tags=["Events"], responses={401: {"description": "invalid_token"}})
Db = Annotated[Session, Depends(get_db)]
REPORTS_LIMIT: Limit = 60, timedelta(minutes=1)


@router.post("", summary="Report event", status_code=204, response_class=Response, responses={429: {"description": "rate_limited"}})
def report(body: Annotated[SuggestionReport | DownloadReport, Body(discriminator="name")], user: CurrentUser, db: Db):
    """Tell Rayume what only the browser sees: a suggested line added or undone, a PDF downloaded. Always `204`: with
    usage recording off, or for a suggestion or resume that isn't the user's, nothing is recorded."""
    if not events.agreed(user):
        return
    count_try(db, f"events:user:{user.id}", REPORTS_LIMIT)
    if isinstance(body, DownloadReport):
        resume = db.scalar(select(Resume).where(Resume.user_id == user.id, Resume.public_id == body.resume_id, LIVE)
                           .order_by(Resume.version.desc()).limit(1))
        if resume is not None:
            events.record(db, user, body.name, resume)
    else:
        shown = db.scalar(select(Event).where(Event.user_id == user.id, Event.name == "suggestion.shown",
                                              Event.props["suggestion"].astext == body.suggestion).limit(1))
        if shown is not None:
            edited = body.edited if body.name == "suggestion.added" else None
            events.record(db, user, body.name, call=db.get(AiCall, shown.ai_call_id), suggestion=body.suggestion, edited=edited)
    db.commit()


@router.get("", summary="List events", response_model=list[EventOut])
def list_events(user: CurrentUser, db: Db):
    """Everything recorded about how the user uses Rayume, oldest first: part of the download of their data."""
    return db.scalars(select(Event).where(Event.user_id == user.id).order_by(Event.created_at, Event.id)).all()
