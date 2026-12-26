"""The reminder emails of Plus and Pro, on the mornings something is due: an interview tomorrow, any other date today, and
on Mondays and Thursdays the jobs that went quiet, each once. The bell on the site shows the same to everyone
(frontend/app/[lang]/bell.tsx).

The dispatcher runs it, as the one process that's always up. It looks every 15 minutes through the morning, so a restart
or a failed send only delays an email."""

import logging
import secrets
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .billing import SAO_PAULO, periods
from .config import settings
from .db import engine
from .mail import Reminder, send_reminder
from .models import CalendarEvent, JobPosting, Payment, User
from .routers.calendar import events_of, follow_ups

log = logging.getLogger("backend.reminders")

MORNING = range(9, 12)  # hours in São Paulo: we don't know anyone's time zone
QUIET_DAYS = (0, 3)  # Monday and Thursday: someone applying every day would get the same email every day
LOOK_SECONDS = 15 * 60

WORDS = {
    "en": {"interview": "Interview tomorrow", "follow_up": "Follow up today", "deadline": "Due today", "other": "Today",
           "quiet": "Time to follow up", "ago": "{title}, applied {n} days ago", "at": "{title}, {time} Brasília time"},
    "pt-BR": {"interview": "Entrevista amanhã", "follow_up": "Cobrar resposta hoje", "deadline": "Prazo hoje", "other": "Hoje",
              "quiet": "Hora de cobrar resposta", "ago": "{title}, candidatura enviada há {n} dias", "at": "{title}, {time} no horário de Brasília"},
}


def due(db: Session, user: User, now: datetime) -> tuple[list[CalendarEvent], list[JobPosting]]:
    """The dates and the quiet jobs to email about today."""
    today = now.astimezone(SAO_PAULO).date()
    dates = [e for e in events_of(db, user)
             if (e.day or e.starts_at.astimezone(SAO_PAULO).date()) == today + timedelta(days=e.kind == "interview")]
    quiet = [j for j in follow_ups(db, user) if j.follow_up_emailed_at is None] if today.weekday() in QUIET_DAYS else []
    return dates, quiet


def remind(db: Session, user: User, now: datetime) -> bool:
    """Emails what's due, if anything is. Marked only once sent: a failure is tried again at the next look, and Resend
    drops a repeat by its key."""
    dates, quiet = due(db, user, now)
    if not dates and not quiet:
        return False
    if user.unsubscribe_token is None:
        user.unsubscribe_token = secrets.token_urlsafe(32)
        db.commit()
    today, words = now.astimezone(SAO_PAULO).date(), WORDS[user.language]

    def item(kind: str, job: JobPosting, detail: str) -> Reminder:
        page = f"/prep/{job.public_id}?" if kind == "interview" else f"/jobs?job={job.public_id}&"
        # a posting's text: on one line, and short enough for a subject
        company, title = (" ".join(text.split())[:80] for text in (job.company, job.title))
        return Reminder(f"{words[kind]}: {company}", detail.replace("{title}", title),
                        f"{settings.frontend_url.rstrip('/')}{page}lang={user.language.lower()}")

    sent = send_reminder(
        user.email,
        [item(e.kind, e.job, words["at"].replace("{time}", f"{e.starts_at.astimezone(SAO_PAULO):%H:%M}") if e.starts_at else "{title}") for e in dates],
        [item("quiet", j, words["ago"].replace("{n}", str((today - j.applied_on).days))) for j in quiet],
        user.unsubscribe_token, f"reminder/{user.id}/{today}", user.language)
    if sent:
        user.reminded_on = today
        for job in quiet:
            job.follow_up_emailed_at = now
        db.commit()
    return sent


def run(db: Session, now: datetime) -> int:
    """How many emails went out."""
    local = now.astimezone(SAO_PAULO)
    if local.hour not in MORNING or not settings.resend_api_key:
        return 0
    ids = db.scalars(select(User.id).where(
        User.disabled_at.is_(None), User.email_verified_at.is_not(None),
        or_(User.reminded_on.is_(None), User.reminded_on < local.date()),
        User.preferences["reminder_emails"].astext.is_distinct_from("false"),
        select(Payment.id).where(Payment.user_id == User.id, Payment.status == "paid").exists())).all()
    sent = 0
    for user_id in ids:
        user = db.get(User, user_id)
        try:
            sent += user is not None and bool(periods(db, user)) and remind(db, user, now)
        except Exception as exc:  # one person's data never costs the others their email
            db.rollback()
            log.error("reminder failed: %s", type(exc).__name__)
    return sent


def run_forever() -> None:
    while True:
        try:
            with Session(engine) as db:
                if sent := run(db, datetime.now(timezone.utc)):
                    log.info("sent %d reminders", sent)
        except Exception as exc:  # the database blinked: look again later
            log.error("reminders failed: %s", type(exc).__name__)
        time.sleep(LOOK_SECONDS)
