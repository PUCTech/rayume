import logging
import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import DateTime, cast, func, select
from sqlalchemy.orm import Session, contains_eager, defer, lazyload

from .. import ics
from ..caps import check_room
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import CalendarEvent, JobPosting, Log, LogLevel, User
from ..schemas import CalendarEventCreate, CalendarEventOut, CalendarEventUpdate, CalendarFeedOut, CalendarOut
from .job_postings import get_job_posting
from .tokens import hash_token

router = APIRouter(prefix="/calendar", tags=["Calendar"])
DbSession = Annotated[Session, Depends(get_db)]

FEED = "/calendar/feed/"
# a week without news is when a follow-up helps; past a month it's too late to be worth suggesting
FOLLOW_UP_AFTER = timedelta(days=7)
FOLLOW_UP_UNTIL = timedelta(days=30)
# a job without what makes it heavy: its text, its skills and the resume that was sent
LIGHT = (defer(JobPosting.description), defer(JobPosting.prep), lazyload(JobPosting.skills), lazyload(JobPosting.sent_resume))


SECRET_PATHS = (FEED, "/reminders/unsubscribe/")


class HideFeedSecret(logging.Filter):
    """The server logs every request's path, and the private address and an unsubscribe link each carry a secret in theirs."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.args, tuple):
            record.args = tuple(next((path + "[hidden]" for path in SECRET_PATHS if isinstance(a, str) and path in a), a) for a in record.args)
        return True


logging.getLogger("uvicorn.access").addFilter(HideFeedSecret())


def events_of(db: Session, user: User) -> list[CalendarEvent]:
    """The user's events with their jobs, in order; on one day, the ones without a time first."""
    return list(db.scalars(
        select(CalendarEvent).join(CalendarEvent.job)
        .options(contains_eager(CalendarEvent.job).options(*LIGHT))
        .where(CalendarEvent.user_id == user.id)
        .order_by(func.coalesce(CalendarEvent.starts_at, func.timezone("UTC", cast(CalendarEvent.day, DateTime))), CalendarEvent.id)))


def follow_ups(db: Session, user: User) -> list[JobPosting]:
    """Jobs applied to a week ago or more with no word since, newest first: still "applied", nothing on the calendar
    since that day, not dismissed, and from the current search."""
    today = datetime.now(timezone.utc).date()
    query = (select(JobPosting).options(*LIGHT)
             .where(JobPosting.user_id == user.id, JobPosting.stage == "applied", JobPosting.follow_up_dismissed_at.is_(None),
                    JobPosting.applied_on.between(today - FOLLOW_UP_UNTIL, today - FOLLOW_UP_AFTER),
                    ~select(CalendarEvent.id).where(
                        CalendarEvent.job_posting_id == JobPosting.id,
                        func.coalesce(CalendarEvent.day, func.date(CalendarEvent.starts_at)) >= JobPosting.applied_on).exists())
             .order_by(JobPosting.applied_on.desc(), JobPosting.id))
    if until := (user.preferences or {}).get("past_jobs_until"):
        query = query.where(JobPosting.created_at > datetime.fromisoformat(until))
    return list(db.scalars(query))


def find(public_id: str, user: User, db: Session) -> CalendarEvent:
    event = db.scalar(select(CalendarEvent).where(CalendarEvent.public_id == public_id, CalendarEvent.user_id == user.id))
    if event is None:
        raise HTTPException(404, "event_not_found")
    return event


def check_when(day: date | None, starts_at: datetime | None, minutes: int | None) -> None:
    if (day is None) == (starts_at is None):
        raise HTTPException(422, "day_or_starts_at")
    if minutes and starts_at is None:
        raise HTTPException(422, "minutes_need_starts_at")


def saved(event: CalendarEvent, db: Session) -> CalendarEventOut:
    db.flush()
    db.refresh(event)
    out = CalendarEventOut.model_validate(event)
    db.commit()
    return out


def ics_response(events: list[CalendarEvent], user: User) -> Response:
    return Response(ics.calendar(events, user.language), media_type="text/calendar; charset=utf-8", headers={
        "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff",
        "Content-Disposition": 'attachment; filename="rayume.ics"'})


@router.get("", summary="Get calendar", response_model=CalendarOut, responses={401: {"description": "invalid_token"}})
def get_calendar(user: CurrentUser, db: DbSession):
    """Every event in order, the jobs worth a follow-up, and whether the private address is on."""
    return {"events": events_of(db, user), "follow_ups": [job.public_id for job in follow_ups(db, user)], "feed": user.calendar_feed_hash is not None}


@router.post("/events", summary="Add event", status_code=201, response_model=CalendarEventOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"}, 409: {"description": "too_many_events"},
    422: {"description": "day_or_starts_at, minutes_need_starts_at"},
})
def add_event(body: CalendarEventCreate, user: CurrentUser, db: DbSession):
    """An event of a saved job: a `day` for all day, or `starts_at`, a moment with its offset. It never moves the job."""
    job = get_job_posting(body.job_posting_id, user, db)
    check_when(body.day, body.starts_at, body.minutes)
    check_room(db, user, CalendarEvent)
    event = CalendarEvent(user_id=user.id, job_posting_id=job.id, **body.model_dump(exclude={"job_posting_id"}))
    db.add(event)
    return saved(event, db)


@router.patch("/events/{public_id}", summary="Update event", response_model=CalendarEventOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "event_not_found"},
    422: {"description": "day_or_starts_at, minutes_need_starts_at"},
})
def update_event(public_id: str, body: CalendarEventUpdate, user: CurrentUser, db: DbSession):
    """Partial edit. Sending `day` alone makes it all day, and `starts_at` alone gives it a time."""
    event = find(public_id, user, db)
    if body.get("day") and "starts_at" not in body:
        body = {"minutes": None, **body, "starts_at": None}
    elif body.get("starts_at") and "day" not in body:
        body = {**body, "day": None}
    check_when(*(body.get(field, getattr(event, field)) for field in ("day", "starts_at", "minutes")))
    for field, value in body.items():
        setattr(event, field, value)
    return saved(event, db)


@router.delete("/events/{public_id}", summary="Delete event", status_code=204, response_class=Response, responses={
    401: {"description": "invalid_token"}, 404: {"description": "event_not_found"},
})
def delete_event(public_id: str, user: CurrentUser, db: DbSession):
    db.delete(find(public_id, user, db))
    db.commit()


@router.get("/events/{public_id}/ics", summary="Download event", response_class=Response, responses={
    200: {"content": {"text/calendar": {}}}, 401: {"description": "invalid_token"}, 404: {"description": "event_not_found"},
})
def download_event(public_id: str, user: CurrentUser, db: DbSession):
    """One event as an .ics file, to add to another calendar once."""
    return ics_response([find(public_id, user, db)], user)


@router.delete("/follow-ups/{job_posting_id}", summary="Dismiss follow-up", status_code=204, response_class=Response, responses={
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"},
})
def dismiss_follow_up(job_posting_id: str, user: CurrentUser, db: DbSession):
    """Stop suggesting a follow-up for a job, for good."""
    get_job_posting(job_posting_id, user, db).follow_up_dismissed_at = datetime.now(timezone.utc)
    db.commit()


@router.put("/feed", summary="Turn on calendar address", response_model=CalendarFeedOut, responses={401: {"description": "invalid_token"}})
def turn_on_feed(user: CurrentUser, db: DbSession, response: Response):
    """A new private address for other calendars to subscribe to. It's in this response only; the previous one stops working."""
    token = secrets.token_urlsafe(32)
    user.calendar_feed_hash = hash_token(token)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="calendar_feed.created"))
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    return {"url": f"{settings.api_public_url.rstrip('/')}{FEED}{token}.ics"}


@router.delete("/feed", summary="Turn off calendar address", status_code=204, response_class=Response, responses={401: {"description": "invalid_token"}})
def turn_off_feed(user: CurrentUser, db: DbSession):
    """The address stops working at once. Off already: nothing happens."""
    if user.calendar_feed_hash:
        user.calendar_feed_hash = None
        db.add(Log(user_id=user.id, level=LogLevel.info, event="calendar_feed.removed"))
        db.commit()


@router.get("/feed/{token}.ics", summary="Calendar feed", response_class=Response, responses={
    200: {"content": {"text/calendar": {}}}, 404: {"description": "feed_not_found"},
})
def get_feed(token: str, db: DbSession):
    """What a subscribed calendar reads. No sign-in: the address is the secret. Company, role, kind, time and place only."""
    user = db.scalar(select(User).where(User.calendar_feed_hash == hash_token(token), User.disabled_at.is_(None)))
    if user is None:
        raise HTTPException(404, "feed_not_found")
    return ics_response(events_of(db, user), user)
