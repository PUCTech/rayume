"""Render dispatcher: claims queued renders, has the LaTeX worker compile them, stores the PDFs.

Runs as its own process: `uv run python -m backend.dispatcher`, from backend/. It holds the database and
storage; the worker holds neither and runs the TeX. Several dispatchers are fine: a claim is FOR UPDATE SKIP LOCKED.

A row goes queued -> running -> ok | failed. On failure the user sees one short message (the row's error's first line,
via the API); the worker's error lines stay in the database. Events go to the logs table with ids and status codes
only: never resume content, LaTeX or the token.
"""

import logging
import sys
import threading
import time
from datetime import datetime, timedelta, timezone

import httpx
import psycopg
from sqlalchemy import func, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, undefer

from . import cleanup, reminders
from .compile_client import compile_pdf
from .config import settings
from .db import engine
from .latex import document
from .dispatcher_channel import RENDERS_CHANNEL
from .models import Log, LogLevel, RenderStatus, Resume, ResumeRender, Template
from .schemas import ResumeContent
from .storage import get_storage, render_key

log = logging.getLogger("backend.dispatcher")

# what the user sees; the first line of the row's error is these, the rest is kept in the database only
MSG_LAYOUT = "The LaTeX didn't compile. Check the resume's text and try again."
MSG_TOO_LONG = "The resume is too long to render."
MSG_TIMEOUT = "The render timed out. Try again."
MSG_UNAVAILABLE = "The renderer is unavailable. Try again later."
MSG_NO_TEMPLATE = "This template can't be rendered yet."
MSG_STORE = "The PDF couldn't be saved. Try again."
MSG_ERROR = "The render failed. Try again."

HEARTBEAT_EVERY_SECONDS = 60
CLEANUP_SECONDS = 24 * 3600


def claim_next(db: Session) -> ResumeRender | None:
    row = db.scalars(
        select(ResumeRender)
        .where(ResumeRender.status == RenderStatus.queued)
        .order_by(ResumeRender.created_at)
        .limit(1)
        .with_for_update(skip_locked=True)
    ).first()
    if row is None:
        db.rollback()
        return None
    row.status = RenderStatus.running
    db.commit()
    return row


def requeue_stale(db: Session, now: datetime) -> int:
    """Renders stuck in `running` (a dispatcher died mid-compile) go back to `queued`."""
    cutoff = now - timedelta(seconds=settings.render_stale_seconds)
    result = db.execute(
        update(ResumeRender)
        .where(ResumeRender.status == RenderStatus.running, ResumeRender.updated_at < cutoff)
        .values(status=RenderStatus.queued, updated_at=func.now())
    )
    db.commit()
    return result.rowcount


# when process_one claimed its row; one render at a time per process, so a module value is enough
_claimed_at = 0.0


def _record(db: Session, row: ResumeRender, resume: Resume, event: str, level: LogLevel, **data) -> None:
    db.add(Log(user_id=resume.user_id, level=level, event=event, entity_type="resume_render",
               entity_id=row.id, data=data))
    ship_render_log(event, round((time.monotonic() - _claimed_at) * 1000), data)


def ship_render_log(event: str, duration_ms: int, data: dict) -> None:
    """Sends one line about a finished render to Better Stack, for the status page. No ids, no user, no content."""
    if not settings.render_logs_token or not settings.render_logs_url:
        return
    line = {"dt": datetime.now(timezone.utc).isoformat(), "message": event, "event": event, "ok": event == "render.ok",
            "duration_ms": duration_ms, "template": data.get("template"), "kind": data.get("kind")}
    try:
        httpx.post(settings.render_logs_url, json=line, timeout=2,
                   headers={"Authorization": f"Bearer {settings.render_logs_token}"})
    except httpx.HTTPError as exc:  # a lost line only thins the chart; never hold up rendering over it
        log.warning("render log not sent: %s", type(exc).__name__)


def _finish_failed(db, row, resume, message, detail, event, level=LogLevel.warning, **data):
    row.status = RenderStatus.failed
    row.file_url = None
    row.error = "\n".join([message, *detail])
    _record(db, row, resume, event, level, **data)
    db.commit()
    return "done"


def _compile(template: Template, tex: str, body: str | None):
    # settings are read at call time, so a test or a restart sees the current values
    return compile_pdf(
        url=settings.render_worker_url,
        token=settings.compile_token,
        template=template.slug,
        tex=tex,
        body=body,
        timeout=settings.render_timeout_seconds,
    )


def process_one(db: Session) -> str:
    """Handles one queued render. Returns "idle" (nothing queued), "done" (ok or failed) or "requeued" (worker busy)."""
    global _claimed_at
    row = claim_next(db)
    if row is None:
        return "idle"
    _claimed_at = time.monotonic()
    resume = db.get(Resume, row.resume_id)
    template = db.get(Template, row.template_id, options=[undefer(Template.tex_source)])
    base = {"kind": row.kind.value, "template": template.slug}
    try:
        content = ResumeContent.model_validate(resume.content)
        # hand-written LaTeX (content.tex) compiles on any template; otherwise the template must set the shared body
        if not content.tex and not template.fills:
            return _finish_failed(db, row, resume, MSG_NO_TEMPLATE, [], "render.unsupported_template",
                                  **base)
        result = _compile(template, *document(template.tex_source, content))
    except httpx.TimeoutException:
        return _finish_failed(db, row, resume, MSG_TIMEOUT,
                              [f"worker did not answer within {settings.render_timeout_seconds:g} s"],
                              "render.timeout", **base)
    except httpx.HTTPError as exc:
        return _finish_failed(db, row, resume, MSG_UNAVAILABLE, [type(exc).__name__],
                              "render.unavailable", **base)
    except Exception as exc:  # the row must never stay `running` on a bug
        return _finish_failed(db, row, resume, MSG_ERROR, [type(exc).__name__], "render.error",
                              level=LogLevel.error, **base)

    if result.status_code == 200:
        key = render_key(row.id)
        try:
            get_storage().put(key, result.pdf)
        except Exception as exc:  # any storage failure leaves the row failed, not running
            return _finish_failed(db, row, resume, MSG_STORE, [type(exc).__name__], "render.store_failed",
                                  level=LogLevel.error, **base)
        row.status = RenderStatus.ok
        row.file_url = key
        row.error = None
        _record(db, row, resume, "render.ok", LogLevel.info, **base)
        db.commit()
        return "done"
    if result.status_code == 422:
        return _finish_failed(db, row, resume, MSG_LAYOUT, result.error_lines, "render.layout_error",
                              status_code=422, **base)
    if result.status_code == 413:
        return _finish_failed(db, row, resume, MSG_TOO_LONG, [], "render.too_long", status_code=413, **base)
    if result.status_code == 429:
        # the worker's compile slots are full: put it back and let the next poll try again
        row.status = RenderStatus.queued
        db.commit()
        return "requeued"
    level = LogLevel.error if result.status_code in (401, 403) else LogLevel.warning
    return _finish_failed(db, row, resume, MSG_UNAVAILABLE, [f"worker answered {result.status_code}"],
                          "render.failed", level=level, status_code=result.status_code, **base)


def ping_heartbeat(last: float, now: float) -> float:
    """Tells the dead-man's switch the loop is alive and reached the database. Returns the time of the last ping."""
    if not settings.dispatcher_heartbeat_url or now - last < HEARTBEAT_EVERY_SECONDS:
        return last
    try:
        httpx.get(settings.dispatcher_heartbeat_url, timeout=5)
    except httpx.HTTPError as exc:  # a missed ping alerts by itself; never stop rendering over it
        log.warning("heartbeat ping failed: %s", type(exc).__name__)
    return now


def listen() -> psycopg.Connection | None:
    """A connection LISTENing for queued renders, or None (then the loop just polls)."""
    try:
        conn = psycopg.connect(engine.url.set(drivername="postgresql").render_as_string(hide_password=False), autocommit=True)
        conn.execute(f"LISTEN {RENDERS_CHANNEL}")
        return conn
    except psycopg.Error as exc:
        log.warning("can't listen for renders, polling only: %s", type(exc).__name__)
        return None


def wait_for_work(conn: psycopg.Connection | None, seconds: float) -> psycopg.Connection | None:
    """Sleeps until a render is queued or `seconds` pass. Returns the listening connection, reopened if it broke."""
    if conn is None or conn.closed:
        conn = listen()
        if conn is None:
            time.sleep(seconds)
            return None
    try:
        for _ in conn.notifies(timeout=seconds, stop_after=1):
            pass
        return conn
    except psycopg.Error as exc:
        log.warning("render listener dropped: %s", type(exc).__name__)
        conn.close()
        return None


def clean_daily(last: float, now: float) -> float:
    """Old rows go once a day, from here because this is the one process that's always running. Returns when it last ran."""
    if now - last < CLEANUP_SECONDS:
        return last
    try:
        cleanup.main()
    except SQLAlchemyError as exc:  # renders matter more: try again tomorrow
        log.error("cleanup failed: %s", type(exc).__name__)
    return now


def run_forever() -> None:
    last_ping = last_cleanup = float("-inf")
    listener = listen()
    while True:
        with Session(engine) as db:
            requeued = requeue_stale(db, datetime.now(timezone.utc))
            if requeued:
                log.warning("requeued %d stale renders", requeued)
        last_ping = ping_heartbeat(last_ping, time.monotonic())
        last_cleanup = clean_daily(last_cleanup, time.monotonic())
        with Session(engine) as db:
            outcome = process_one(db)
        if outcome != "done":
            listener = wait_for_work(listener, settings.render_poll_seconds)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    if not settings.render_worker_url or len(settings.compile_token) < 32:
        sys.exit("RENDER_WORKER_URL and COMPILE_TOKEN (32+ characters) must be set")
    log.info("dispatcher started, worker %s", settings.render_worker_url)
    # beside the loop, not in it: a slow email never holds up a render
    threading.Thread(target=reminders.run_forever, daemon=True).start()
    run_forever()


if __name__ == "__main__":
    main()
