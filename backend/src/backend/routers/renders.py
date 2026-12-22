"""PDF and preview renders, docs/backend/api.md.

This router only queues and reports. The compile (LaTeX in the sandbox) and the storage upload are the
dispatcher's job (dispatcher.py); `url` is a signed link to GET /files/{token} once a render is `ok`.
"""

import hashlib
import json
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import func, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, undefer

from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..dispatcher_channel import RENDERS_CHANNEL
from ..models import LIVE, SENT, JobPosting, RenderKind, RenderStatus, Resume, ResumeDocument, ResumeRender, Template
from ..schemas import RenderOut
from .. import signing

VersionParam = Annotated[int | None, Query(description="Resume version. Default: the current version.")]
KindParam = Annotated[str, Path(description="`pdf` or `preview`.")]
TemplateParam = Annotated[str | None, Query(description="Template slug, preview only. Leave it off for a PDF.")]

router = APIRouter(prefix="/resumes", tags=["Renders"])
DbSession = Annotated[Session, Depends(get_db)]


def parse_kind(kind: str) -> RenderKind:
    try:
        return RenderKind(kind)
    except ValueError:
        raise HTTPException(status_code=404, detail="render_kind_not_found") from None


def check_template_param(kind: RenderKind, template: str | None) -> None:
    # the gallery's other templates exist for previews only; a PDF is always the version's own template
    if kind == RenderKind.pdf and template is not None:
        raise HTTPException(status_code=400, detail="template_only_for_preview")


def wake_dispatcher(db: Session) -> None:
    """Tells a listening dispatcher a render is queued, when this transaction commits (it polls too, as a fallback)."""
    db.execute(text(f"NOTIFY {RENDERS_CHANNEL}"))


def find_resume(db: Session, user, public_id: str, version: int | None, sent: bool = False) -> Resume:
    """The version asked for, or the current one (the highest). Someone else's resume is a 404, and so is a deleted one,
    unless `sent` (to read it) and a job was sent that version."""
    # to_out reads the template's slug and the posting's id: one query, not three
    stmt = (select(Resume).where(Resume.public_id == public_id, Resume.user_id == user.id, or_(LIVE, SENT) if sent and version is not None else LIVE)
            .options(joinedload(Resume.template), joinedload(Resume.document).joinedload(ResumeDocument.job_posting)
                     .lazyload(JobPosting.sent_resume)))
    stmt = stmt.where(Resume.version == version) if version is not None else stmt.order_by(Resume.version.desc())
    resume = db.scalar(stmt.limit(1))
    if resume is None:
        raise HTTPException(status_code=404, detail="resume_not_found")
    return resume


def resolve_template(db: Session, resume: Resume, template: str | None) -> Template:
    template_row = (
        db.get(Template, resume.template_id, options=[undefer(Template.tex_source)])
        if template is None
        else db.scalar(select(Template).options(undefer(Template.tex_source)).where(Template.slug == template))
    )
    if template_row is None:
        raise HTTPException(status_code=404, detail="template_not_found")
    return template_row


def content_hash(content: dict, tex_source: str) -> str:
    """sha256 of the canonical JSON [content, template source]: the same input always gives the same hash."""
    canonical = json.dumps([content, tex_source], sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def find_render(db: Session, resume: Resume, kind: RenderKind, template: Template, key: str, lock: bool = False):
    stmt = select(ResumeRender).where(
        ResumeRender.resume_id == resume.id,
        ResumeRender.kind == kind,
        ResumeRender.template_id == template.id,
        ResumeRender.content_hash == key,
    )
    return db.scalar(stmt.with_for_update() if lock else stmt)


EXPIRED = "The file expired. Render it again."


def is_expired(render: ResumeRender) -> bool:
    # a day early: R2 deletes within a day of the lifecycle deadline, so no URL outlives its file
    deadline = timedelta(days=settings.render_retention_days - 1)
    return render.status == RenderStatus.ok and render.updated_at < datetime.now(UTC) - deadline


def to_out(render: ResumeRender, resume: Resume, template: Template) -> RenderOut:
    # an expired file reads as failed, so the client's usual retry (POST again) re-renders it
    expired = is_expired(render)
    status = RenderStatus.failed if expired else render.status
    error = EXPIRED if expired else render.error
    # error is the first line only: the full compile log is never returned
    first_line = error.splitlines()[0][:200] if error else None
    # a fresh signed URL only when the file exists; the storage key itself is never returned
    url = signing.file_url(render.id) if status == RenderStatus.ok and render.file_url else None
    return RenderOut(
        kind=render.kind,
        version=resume.version,
        template=template.slug,
        status=status,
        url=url,
        error=first_line,
        queued_at=render.created_at,
        updated_at=render.updated_at,
    )


def enforce_queue_limit(db: Session, user) -> None:
    queued = db.scalar(
        select(func.count())
        .select_from(ResumeRender)
        .join(Resume, Resume.id == ResumeRender.resume_id)
        .where(Resume.user_id == user.id, ResumeRender.status == RenderStatus.queued)
    )
    if queued >= settings.render_queue_limit_per_user:
        raise HTTPException(status_code=429, detail="render_queue_full")


RENDER_ERRORS = {
    400: {"description": "template_only_for_preview"},
    401: {"description": "invalid_token"},
    404: {"description": "resume_not_found, render_kind_not_found, template_not_found or render_not_found"},
}


@router.post(
    "/{public_id}/renders/{kind}",
    status_code=202,
    summary="Queue render",
    response_model=RenderOut,
    responses={**RENDER_ERRORS, 429: {"description": "render_queue_full"}},
)
def queue_render(
    public_id: str,
    kind: KindParam,
    user: CurrentUser,
    db: DbSession,
    response: Response,
    version: VersionParam = None,
    template: TemplateParam = None,
):
    """Queue a PDF or a gallery preview of a resume version, or return the existing render for identical input.

    202 when a row is queued (new, or a failed one reset); 200 when the same input is already queued, running or ok.
    """
    render_kind = parse_kind(kind)
    check_template_param(render_kind, template)
    resume = find_resume(db, user, public_id, version, sent=True)
    tpl = resolve_template(db, resume, template)
    key = content_hash(resume.content, tpl.tex_source)

    existing = find_render(db, resume, render_kind, tpl, key, lock=True)
    if existing is not None:
        if existing.status != RenderStatus.failed and not is_expired(existing):
            response.status_code = 200
            return to_out(existing, resume, tpl)
        enforce_queue_limit(db, user)  # a re-queued failure or expired file counts like a new render
        existing.status = RenderStatus.queued
        existing.error = None
        existing.file_url = None
        wake_dispatcher(db)
        db.commit()
        db.refresh(existing)
        return to_out(existing, resume, tpl)

    enforce_queue_limit(db, user)
    render = ResumeRender(resume_id=resume.id, template_id=tpl.id, kind=render_kind, content_hash=key)
    db.add(render)
    try:
        wake_dispatcher(db)  # flushes the insert first, so a concurrent duplicate lands in the except below
        db.commit()
    except IntegrityError:
        # a concurrent request queued the same input between our lookup and insert: return that row
        db.rollback()
        response.status_code = 200
        return to_out(find_render(db, resume, render_kind, tpl, key), resume, tpl)
    db.refresh(render)
    return to_out(render, resume, tpl)


@router.get(
    "/{public_id}/renders/{kind}",
    summary="Get render",
    response_model=RenderOut,
    responses={**RENDER_ERRORS, 404: {"description": "render_not_found, resume_not_found or template_not_found"}},
)
def get_render(
    public_id: str,
    kind: KindParam,
    user: CurrentUser,
    db: DbSession,
    version: VersionParam = None,
    template: TemplateParam = None,
):
    """The latest render for this resume version (and template, for previews). 404 when nothing was queued for this input yet.

    Poll it until `status` is `ok`, then download `url` (signed, expires after a few minutes).
    """
    render_kind = parse_kind(kind)
    check_template_param(render_kind, template)
    resume = find_resume(db, user, public_id, version, sent=True)
    tpl = resolve_template(db, resume, template)
    render = find_render(db, resume, render_kind, tpl, content_hash(resume.content, tpl.tex_source))
    if render is None:
        raise HTTPException(status_code=404, detail="render_not_found")
    return to_out(render, resume, tpl)
