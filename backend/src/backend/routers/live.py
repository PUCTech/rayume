"""Live preview: POST /renders/live, docs/backend/api.md.

The editor's page as it's written: the LaTeX the browser built (the template with the resume's body written
in, its font, size and margins, or whatever Code mode holds) goes to the compile sandbox, and the PDF comes
straight back. Nothing is stored and nothing is queued. This LaTeX can't be escaped (Code mode is raw), so the
sandbox, which holds no secrets and has no network, is its only defence; it never runs here
(docs/backend/render-worker.md, docs/security/README.md).

The route is the browser's only door to the sandbox: it checks the bearer token, the template and the sizes,
limits each user to LIVE_PREVIEW_PER_SECOND compiles a second (burst LIVE_PREVIEW_BURST), and keeps
COMPILE_TOKEN on the server.
"""
import logging

import hashlib
import threading
import time
from collections import Counter
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..compile_client import compile_pdf, worker_client
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import Log, LogLevel, Template
from ..schemas import MAX_TEX

# slugs seen to exist: templates are only ever added, so a hit skips a database round trip on every keystroke
known_templates: set[str] = set()

router = APIRouter(prefix="/renders", tags=["Renders"])
DbSession = Annotated[Session, Depends(get_db)]



class LivePreviewIn(BaseModel):
    template: str = Field(min_length=1, max_length=64, description="Template slug: the class and support files the LaTeX is compiled with.")
    tex: str = Field(min_length=1, max_length=MAX_TEX, description="The whole document, with the body written in.")


class TokenBuckets:
    """Per-user token buckets, in this process: `rate` compiles a second, up to `burst` at once.

    The API runs as one process on Render; with more, each would allow its own share. Users idle long enough
    to have a full bucket again are dropped, so the table only holds the ones typing now.
    """

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.buckets: dict[object, tuple[float, float]] = {}

    def take(self, key: object, rate: float, burst: int, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        with self.lock:
            if len(self.buckets) > 10_000:
                full = burst / rate
                self.buckets = {k: v for k, v in self.buckets.items() if now - v[1] < full}
            tokens, last = self.buckets.get(key, (float(burst), now))
            tokens = min(float(burst), tokens + (now - last) * rate)
            if tokens < 1:
                self.buckets[key] = (tokens, now)
                return False
            self.buckets[key] = (tokens - 1, now)
            return True


buckets = TokenBuckets()


class InFlight:
    """Compiles each user has running, on this instance, so no one holds every slot of the sandbox (4)."""

    def __init__(self):
        self.running: Counter = Counter()
        self.lock = threading.Lock()

    def start(self, key: object, most: int) -> bool:
        with self.lock:
            if self.running[key] >= most:
                return False
            self.running[key] += 1
            return True

    def end(self, key: object) -> None:
        with self.lock:
            self.running[key] -= 1
            if self.running[key] <= 0:
                del self.running[key]


compiling = InFlight()
COMPILES_EACH = 3

_client: httpx.Client | None = None
log = logging.getLogger(__name__)
_client_lock = threading.Lock()


def client() -> httpx.Client:
    """One client for the process, so each keystroke reuses the open connection to the worker."""
    global _client
    with _client_lock:
        if _client is None:
            _client = worker_client(settings.render_worker_url, settings.live_preview_timeout_seconds)
        return _client


def session_for(user_id: object, template: str) -> str:
    """The worker's warm directory for this user and template: an opaque id that names neither."""
    return hashlib.sha256(f"live:{user_id}:{template}".encode()).hexdigest()[:32]


def unavailable(db: Session, user, template: str, reason: str) -> HTTPException:
    # metadata only: never the LaTeX, the worker's lines or the token
    db.add(Log(user_id=user.id, level=LogLevel.warning, event="render.live_unavailable",
               data={"template": template, "reason": reason}))
    db.commit()
    return HTTPException(status_code=502, detail="preview_failed")


@router.post(
    "/live",
    summary="Live preview",
    response_class=Response,
    responses={
        200: {"content": {"application/pdf": {}}, "description": "The PDF."},
        401: {"description": "invalid_token"},
        404: {"description": "template_not_found"},
        422: {"description": "latex_error (with the compiler's error lines), or a body that fails validation"},
        429: {"description": "rate_limited, or preview_busy when the sandbox's compile slots, or the 3 one person can hold, are full"},
        502: {"description": "preview_failed: the sandbox didn't answer"},
        503: {"description": "preview_unavailable: no sandbox configured"},
    },
)
def live_preview(body: LivePreviewIn, user: CurrentUser, db: DbSession):
    """Compiles the LaTeX in the sandbox and returns the PDF, for the editor's page as it's written.

    Nothing is stored. A LaTeX error answers 422 with the compiler's `error: file.tex:LINE: message` lines
    only, never its transcript."""
    if not (settings.render_worker_url and settings.compile_token):
        raise HTTPException(status_code=503, detail="preview_unavailable")
    if body.template not in known_templates:
        if db.scalar(select(Template.id).where(Template.slug == body.template)) is None:
            raise HTTPException(status_code=404, detail="template_not_found")
        known_templates.add(body.template)
    if settings.rate_limits_enabled and not buckets.take(user.id, settings.live_preview_per_second, settings.live_preview_burst):
        raise HTTPException(status_code=429, detail="rate_limited", headers={"Retry-After": "1"})

    if not compiling.start(user.id, COMPILES_EACH):
        raise HTTPException(status_code=429, detail="preview_busy", headers={"Retry-After": "1"})
    # end the transaction so the connection goes back to the pool for the compile (up to
    # live_preview_timeout_seconds); only a failure log takes one again
    session, key = session_for(user.id, body.template), user.id
    try:
        db.commit()
        result = compile_pdf(
            url=settings.render_worker_url,
            token=settings.compile_token,
            template=body.template,
            tex=body.tex,
            body=None,
            timeout=settings.live_preview_timeout_seconds,
            session=session,
            client=client(),
        )
    except httpx.TimeoutException:
        raise unavailable(db, user, body.template, "timeout") from None
    except httpx.HTTPError as exc:
        # which failure it was (ConnectError, ConnectTimeout, RemoteProtocolError...), by class only: the message
        # can quote the request's headers, the compile token among them
        reason = f"connection: {type(exc).__name__}"
        log.warning("live preview: worker unreachable: %s", reason)
        raise unavailable(db, user, body.template, reason) from None
    finally:
        compiling.end(key)

    if result.status_code == 200:
        return Response(result.pdf, media_type="application/pdf", headers={"Cache-Control": "private, no-store"})
    if result.status_code == 422:
        return JSONResponse({"detail": "latex_error", "lines": result.error_lines}, status_code=422)
    if result.status_code == 429:
        raise HTTPException(status_code=429, detail="preview_busy", headers={"Retry-After": "1"})
    if result.status_code == 400:
        # the worker doesn't have this template (a slug in the database the image wasn't built with)
        raise HTTPException(status_code=404, detail="template_not_found")
    if result.status_code == 413:
        raise HTTPException(status_code=413, detail="too_large")
    raise unavailable(db, user, body.template, f"status {result.status_code}")
