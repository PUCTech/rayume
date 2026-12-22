"""Resumes and their versions, docs/backend/endpoints/resumes.md. Renders of them are in renders.py.

Every row is one immutable version; all versions of a resume share its public_id and the highest is current.
Writes take the user lock, so two saves can't both claim the next version number.
"""

from datetime import datetime, timezone
from time import monotonic
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Path, Response
from sqlalchemy import delete, select, update
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.orm import Session, defer, lazyload, selectinload

from .. import resume_tailor
from ..latex import _SECTIONS
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import ChatMessage, ChatRole, Experience, JobPosting, Log, LogLevel, Resume, Template, User
from ..schemas import (ResumeChange, ResumeChangeOut, ResumeContent, ResumeCreate, ResumeListItem, ResumeOut, ResumeRegenerate,
                       ResumeRename, ResumeVersionCreate, VersionSummary)
from .experiences import check_ai_quota, lock_user, mine
from .renders import find_resume

router = APIRouter(prefix="/resumes", tags=["Resumes"])
DbSession = Annotated[Session, Depends(get_db)]
VersionNumber = Annotated[int, Path(ge=1)]

AUTH = {401: {"description": "invalid_token"}}
NOT_FOUND = {404: {"description": "resume_not_found"}}
AI = {400: {"description": "no_experiences"}, 429: {"description": "rate_limited"},
      502: {"description": "tailor_failed"}}


def to_out(resume: Resume, model=ResumeOut):
    """The public shape: the template's slug and the posting's public id, never a uuid."""
    return model.model_validate({
        "public_id": resume.public_id, "version": resume.version, "title": resume.title,
        "template": resume.template.slug,
        "job_posting_id": resume.job_posting.public_id if resume.job_posting else None,
        "created_at": resume.created_at, "updated_at": resume.updated_at,
        # the list item has no content, and its query doesn't load it
        **({"content": resume.content} if "content" in model.model_fields else {}),
    })


def find_template(db: Session, slug: str) -> Template:
    template = db.scalar(select(Template).where(Template.slug == slug))
    if template is None:
        raise HTTPException(404, "template_not_found")
    return template


def pick_experiences(db: Session, user: User, ids: list[str] | None) -> list[Experience]:
    """The live entries the AI may choose from: all of them, or only `ids` (each must be the user's)."""
    rows = db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)).all()
    if not rows:
        raise HTTPException(400, "no_experiences")
    if ids is None:
        return list(rows)
    by_id = {e.public_id: e for e in rows}
    if any(i not in by_id for i in ids):
        raise HTTPException(404, "experience_not_found")
    return [by_id[i] for i in dict.fromkeys(ids)]


def tailor(db: Session, user: User, experiences: list[Experience], job: JobPosting | None,
           change: tuple[dict, str] | None = None) -> tuple[dict, Log, str | None]:
    """Run the AI. Returns the content, its ai.call log (for the caller to add once it has the row) and, on a change,
    the model's reply.

    On failure, logs the failed call, commits it (it counts toward the quota) and answers 502, saving nothing else.
    """
    audit = Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="resume",
                created_at=datetime.now(timezone.utc), data={"model": settings.ai_model, "tokens": None})
    started = monotonic()
    try:
        content, tokens, stripped, reply = resume_tailor.tailor_resume(user, experiences, job, change)
    except (httpx.HTTPError, ValueError) as e:
        audit.level = LogLevel.error
        # the kind of failure only (an AI 429 or 503, a timeout, output that fails validation), never its text
        audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        db.commit()
        raise HTTPException(502, "tailor_failed") from None
    audit.data.update(success=True, tokens=tokens, contacts_removed=stripped,
                      latency_ms=round((monotonic() - started) * 1000))
    return content, audit, reply


def save_version(db: Session, user: User, resume: Resume, audit: Log | None = None) -> ResumeOut:
    """Insert a version, log it (never its content) and commit. Returns the response, built before the commit."""
    db.add(resume)
    db.flush()
    if audit is not None:
        audit.entity_id = resume.id
        db.add(audit)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="resume.version_created", entity_type="resume",
               entity_id=resume.id, data={"version": resume.version}))
    db.flush()
    snapshot = to_out(resume)
    db.commit()
    return snapshot


def rewritten(current: Resume, content: dict) -> dict:
    """Content the AI wrote, kept in the current version's font, size and margins. Hand-written LaTeX (tex) isn't
    carried over: it was written for the old content."""
    # an older version has no language: the AI's word for it, else the current one's
    return content | {"setup": current.content.get("setup"), "tex": None,
                      "language": content.get("language") or current.content.get("language")}


def printed(content: dict) -> dict:
    """Content as the PDF prints it: entries grouped by section (which always come in the same order) and in their
    order within it, so moving the degree above a job, which prints the same, isn't a change."""
    out = ResumeContent.model_validate(content).model_dump(mode="json", exclude={"language", "tex"})
    order = [kind for kind, _, _ in _SECTIONS]
    out["entries"].sort(key=lambda e: order.index(e["type"]))  # stable: an entry keeps its place in its section
    return out


def next_version(current: Resume, **changes) -> Resume:
    """current + 1, with its title, posting, template and content unless changed."""
    fields = {"title": current.title, "job_posting_id": current.job_posting_id, "template_id": current.template_id,
              "content": current.content} | changes
    return Resume(public_id=current.public_id, version=current.version + 1, user_id=current.user_id, **fields)


@router.get("", summary="List resumes", response_model=list[ResumeListItem], responses=AUTH)
def list_resumes(user: CurrentUser, db: DbSession, job_posting_id: str | None = None):
    """The current version of each resume, without `content`, newest `updated_at` first. `?job_posting_id=` keeps the
    ones tailored to that posting (an unknown id gives an empty list)."""
    query = (select(Resume).where(Resume.user_id == user.id)
             .options(defer(Resume.content), selectinload(Resume.template),
                      selectinload(Resume.job_posting).lazyload(JobPosting.sent_resume))
             .ext(distinct_on(Resume.public_id)).order_by(Resume.public_id, Resume.version.desc()))
    if job_posting_id is not None:
        query = query.join(JobPosting, JobPosting.id == Resume.job_posting_id).where(
            JobPosting.public_id == job_posting_id)
    rows = sorted(db.scalars(query), key=lambda r: r.updated_at, reverse=True)
    return [to_out(r, ResumeListItem) for r in rows]


@router.post("", summary="Create resume", status_code=201, response_model=ResumeOut, responses={
    **AUTH, **AI, 404: {"description": "template_not_found, job_posting_not_found or experience_not_found"},
})
def create_resume(body: ResumeCreate, user: CurrentUser, db: DbSession):
    """Version 1, written by the AI from the current Master Resume (synchronous). With `job_posting_id` it's tailored to
    that posting. `experience_ids` limits the entries the AI may pick from. On 429 or 502 nothing is saved."""
    lock_user(user, db, nowait=True)
    template = find_template(db, body.template)
    job = None
    if body.job_posting_id is not None:
        job = db.scalar(select(JobPosting).where(JobPosting.public_id == body.job_posting_id,
                                                 JobPosting.user_id == user.id))
        if job is None:
            raise HTTPException(404, "job_posting_not_found")
    experiences = pick_experiences(db, user, body.experience_ids)  # every check before the AI spends no call
    check_ai_quota(user, db)
    content, audit, _ = tailor(db, user, experiences, job)
    resume = Resume(user_id=user.id, template_id=template.id, job_posting_id=job.id if job else None,
                    title=body.title, content=content, version=1)
    return save_version(db, user, resume, audit)


@router.get("/{public_id}", summary="Get resume", response_model=ResumeOut, responses={**AUTH, **NOT_FOUND})
def get_resume(public_id: str, user: CurrentUser, db: DbSession):
    """The current version, with `content`."""
    return to_out(find_resume(db, user, public_id, None))


@router.patch("/{public_id}", summary="Rename resume", response_model=ResumeOut, responses={**AUTH, **NOT_FOUND})
def rename_resume(public_id: str, body: ResumeRename, user: CurrentUser, db: DbSession):
    """Rename only: sets `title` on every version, without making a new one."""
    lock_user(user, db)
    resume = find_resume(db, user, public_id, None)
    db.execute(update(Resume).where(Resume.user_id == user.id, Resume.public_id == public_id)
               .values(title=body.title))
    db.refresh(resume)
    snapshot = to_out(resume)
    db.commit()
    return snapshot


@router.delete("/{public_id}", summary="Delete resume", status_code=204, response_class=Response,
               responses={**AUTH, **NOT_FOUND})
def delete_resume(public_id: str, user: CurrentUser, db: DbSession):
    """Deletes every version and, by cascade, their renders. 204 has no body. A job that recorded it as sent keeps
    the application, without the resume."""
    lock_user(user, db)
    find_resume(db, user, public_id, None)
    # shortcut: the renders' PDFs stay in storage until R2's 90-day rule deletes them; a cleanup job would free them sooner
    db.execute(delete(Resume).where(Resume.user_id == user.id, Resume.public_id == public_id))
    db.commit()


@router.post("/{public_id}/duplicate", summary="Duplicate resume", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **NOT_FOUND})
def duplicate_resume(public_id: str, user: CurrentUser, db: DbSession):
    """A new resume, version 1, with the current version's content, template and job. No AI call: a copy to edit."""
    lock_user(user, db)
    source = find_resume(db, user, public_id, None)
    copy = Resume(user_id=user.id, template_id=source.template_id, job_posting_id=source.job_posting_id,
                  title=f"Copy of {source.title}"[:200], content=source.content, version=1)
    return save_version(db, user, copy)


@router.get("/{public_id}/versions", summary="List versions", response_model=list[VersionSummary],
            responses={**AUTH, **NOT_FOUND})
def list_versions(public_id: str, user: CurrentUser, db: DbSession):
    """Every version, newest first, without `content`."""
    rows = db.execute(select(Resume.version, Template.slug.label("template"), Resume.created_at)
                      .join(Template, Template.id == Resume.template_id)
                      .where(Resume.user_id == user.id, Resume.public_id == public_id)
                      .order_by(Resume.version.desc())).all()
    if not rows:
        raise HTTPException(404, "resume_not_found")
    return [row._asdict() for row in rows]


@router.post("/{public_id}/versions", summary="Save version", status_code=201, response_model=ResumeOut, responses={
    **AUTH, 400: {"description": "nothing_to_save"}, 404: {"description": "resume_not_found or template_not_found"},
    409: {"description": "version_conflict"},
})
def save_resume_version(public_id: str, body: ResumeVersionCreate, user: CurrentUser, db: DbSession):
    """Save a user edit (`content`) and/or a template switch (`template`) as a new version. No AI call.

    `base_version` is the version the client edited from: 409 `version_conflict` when it's no longer the current one
    (another tab saved first), so the client reloads instead of overwriting."""
    lock_user(user, db)
    current = find_resume(db, user, public_id, None)
    if body.content is None and body.template is None:
        raise HTTPException(400, "nothing_to_save")
    if body.base_version != current.version:
        raise HTTPException(409, "version_conflict")
    changes = {}
    if body.content is not None:
        changes["content"] = body.content.model_dump(mode="json")
    if body.template is not None:
        changes["template_id"] = find_template(db, body.template).id
        # hand-written LaTeX is for the old template's class and macros: a switch goes back to the template's own
        if body.content is None and current.content.get("tex") and changes["template_id"] != current.template_id:
            changes["content"] = current.content | {"tex": None}
    return save_version(db, user, next_version(current, **changes))


@router.get("/{public_id}/versions/{n}", summary="Get version", response_model=ResumeOut,
            responses={**AUTH, **NOT_FOUND})
def get_version(public_id: str, n: VersionNumber, user: CurrentUser, db: DbSession):
    """One version, current or old, with `content`."""
    return to_out(find_resume(db, user, public_id, n))


@router.post("/{public_id}/versions/{n}/restore", summary="Restore version", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **NOT_FOUND})
def restore_version(public_id: str, n: VersionNumber, user: CurrentUser, db: DbSession):
    """Copy version `n`'s `content` and template into a new version. No body. The versions in between stay."""
    lock_user(user, db)
    current = find_resume(db, user, public_id, None)
    old = find_resume(db, user, public_id, n)
    return save_version(db, user, next_version(current, content=old.content, template_id=old.template_id))


@router.post("/{public_id}/regenerate", summary="Regenerate resume", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **AI, 404: {"description": "resume_not_found or experience_not_found"}})
def regenerate_resume(public_id: str, user: CurrentUser, db: DbSession, body: ResumeRegenerate | None = None):
    """A new AI version from the current Master Resume and the linked job posting (if it still exists), with the
    current template. The body is optional: `experience_ids` works as on create. On 429 or 502 nothing is saved."""
    lock_user(user, db, nowait=True)
    current = find_resume(db, user, public_id, None)
    experiences = pick_experiences(db, user, body.experience_ids if body else None)
    check_ai_quota(user, db)
    content, audit, _ = tailor(db, user, experiences, current.job_posting)
    return save_version(db, user, next_version(current, content=rewritten(current, content)), audit)


@router.post("/{public_id}/changes", summary="Change resume", status_code=201, response_model=ResumeChangeOut,
             responses={**AUTH, **AI, 404: {"description": "resume_not_found"}})
def change_resume(public_id: str, body: ResumeChange, user: CurrentUser, db: DbSession):
    """A change asked for in words ("make the summary shorter"): one AI call on the current version, under the same
    rules as tailoring (facts copied from the database, no new links or contacts), saved as a new version; when it
    changes nothing, no version is saved and the current one comes back with `reply` saying why. `reply` is
    the model's one line for the chat. The message is never logged. On 429 or 502 nothing is saved."""
    lock_user(user, db, nowait=True)
    current = find_resume(db, user, public_id, None)
    experiences = pick_experiences(db, user, None)
    check_ai_quota(user, db)
    content, audit, reply = tailor(db, user, experiences, current.job_posting, (current.content, body.message))
    content = rewritten(current, content)
    if printed(content) == printed(current.content):
        # nothing to change (a request it can't do, or one already done): the reply says so, and the exchange stays
        # on the current version instead of a copy of it
        audit.entity_id = current.id
        db.add_all([audit, ChatMessage(user_id=user.id, resume_id=current.id, role=ChatRole.user, text=body.message),
                    ChatMessage(user_id=user.id, resume_id=current.id, role=ChatRole.assistant, text=reply)])
        out = to_out(current)
        db.commit()
        return ResumeChangeOut(**out.model_dump(), reply=reply)
    version = next_version(current, content=content)
    db.add(version)
    db.flush()
    # the resume's chat (GET /chat): the request and the reply, on the version they made; committed with it
    db.add_all([ChatMessage(user_id=user.id, resume_id=version.id, role=ChatRole.user, text=body.message),
                ChatMessage(user_id=user.id, resume_id=version.id, role=ChatRole.assistant, text=reply)])
    return ResumeChangeOut(**save_version(db, user, version, audit).model_dump(), reply=reply)
