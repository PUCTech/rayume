"""Resumes and their versions, docs/backend/api.md. Renders of them are in renders.py.

Every row of `resumes` is one immutable version; all versions share a document (its title, job and whether it was
deleted) and the highest is current.
Writes take the user lock, so two saves can't both claim the next version number.
"""

from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Response
from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.orm import Session, defer, selectinload

from .. import one_page, resume_tailor, translate
from ..ai_calls import ai_call, check_plan
from ..caps import VERSIONS_PER_DAY, check_room
from ..cleanup import DELETED
from ..db import get_db
from ..dependencies import CurrentUser, lock_user
from ..events import record
from ..languages import language_of, master_language, supported
from ..latex import grouped
from ..models import (LIVE, AiCall, ChatMessage, ChatRole, Experience, JobPosting, Log, LogLevel, Resume, ResumeDocument,
                      Template, User)
from ..rate_limits import count_try
from ..schemas import (DeletedResume, ResumeChange, ResumeChangeOut, ResumeContent, ResumeCreate, ResumeListItem, ResumeOut, ResumeRegenerate,
                       ResumeRename, ResumeTranslate, ResumeVersionCreate, VersionSummary)
from .experiences import mine
from .renders import find_resume

router = APIRouter(prefix="/resumes", tags=["Resumes"])
DbSession = Annotated[Session, Depends(get_db)]
VersionNumber = Annotated[int, Path(ge=1)]

AUTH = {401: {"description": "invalid_token"}}
NOT_FOUND = {404: {"description": "resume_not_found"}}
AI = {400: {"description": "no_experiences"}, 429: {"description": "rate_limited, daily_limit or plan_limit (the month's resumes)"},
      502: {"description": "tailor_failed"}}


def to_out(resume: Resume, model=ResumeOut):
    """The public shape: the template's slug and the posting's public id, never a uuid."""
    return model.model_validate({
        "public_id": resume.public_id, "version": resume.version, "title": resume.document.title,
        "template": resume.template.slug,
        "job_posting_id": resume.document.job_posting.public_id if resume.document.job_posting else None,
        "deleted_at": resume.document.deleted_at,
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


def language_for(user: User, experiences: list[Experience], job: JobPosting | None) -> str:
    """What a resume is written in when nobody chose: the job's language, else the Master Resume's."""
    asked = job and (job.language or supported(language_of(job.description)))  # no column on a job from before 2026-12
    return asked or master_language(user, experiences)


def tailor(db: Session, user: User, experiences: list[Experience], job: JobPosting | None, language: str,
           change: tuple[dict, str] | None = None, template: Template | None = None, setup: dict | None = None) -> tuple[dict, AiCall, str | None]:
    """Run the AI on the Master Resume in `language` (translated first where it isn't). Returns the content, the call (save_version links it to the version) and, on a change, the model's
    reply. 502 when it fails, saving nothing. With a `template` (and the `setup` it will print in), it is set tighter or cut to one page
    where one_page.wanted. Everything read before it is stale after it: lock, then read again."""
    if not change:
        check_plan(db, user, "tailor")  # ai_call checks it again; this one is before a translation that would be for nothing
    # a copy: translating commits, and the job can be deleted meanwhile
    job = job and JobPosting(title=job.title, company=job.company, description=job.description, fit=job.fit)
    page = (template.slug, template.tex_source) if template and template.fills and one_page.wanted(user.career_stage, job) else None
    master = translate.master_in(db, user, experiences, language)
    profile = {**master.profile, "skills": [translate.skill_in(s, master.language) for s in user.skills]}
    with ai_call(db, user, "change" if change else "tailor", "tailor_failed") as call:
        content, usage, stripped, reply = resume_tailor.tailor_resume(user, master.entries, job, change, profile)
        call.used(usage, stripped)
        if page:
            shorter = one_page.one_page(content | {"setup": setup}, job, *page)
            content = resume_tailor.shortened(content, shorter)
    return content | ({"language": master.language} if master.language else {}), call, reply


def still_current(db: Session, user: User, public_id: str, version: int) -> Resume:
    """The resume the AI rewrote, locked for its next version: 404 if it was deleted meanwhile, 409 if a newer version
    was saved, which the AI never saw."""
    lock_user(user, db)
    current = find_resume(db, user, public_id, None)
    if current.version != version:
        raise HTTPException(409, "version_conflict")
    return current


def save_version(db: Session, user: User, resume: Resume, call: AiCall | None = None, origin: str | None = None) -> ResumeOut:
    """Insert a version, log it (never its content) and commit. Returns the response, built before the commit.
    `origin` says who wrote it, when it's neither the AI (`call`) nor a hand."""
    count_try(db, f"versions:user:{user.id}", VERSIONS_PER_DAY)
    resume.origin = origin or ("ai" if call else "mcp" if db.info.get("source") == "mcp" else "user")
    db.add(resume)
    db.flush()
    if call is not None:
        call.entity_id = resume.id
        resume.ai_call_id = call.id
    if resume.version == 1:
        record(db, user, "resume.created", resume, call, how="ai" if call else origin,
               tailored=resume.job_posting_id is not None, template=resume.template.slug)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="resume.version_created", entity_type="resume",
               entity_id=resume.id, data={"version": resume.version}))
    db.flush()
    snapshot = to_out(resume)
    db.commit()
    return snapshot


def rewritten(current: Resume, content: dict) -> dict:
    """Content the AI wrote, kept in the current version's font, size and margins (or the tighter ones that made it one page). Hand-written LaTeX (tex) isn't
    carried over: it was written for the old content."""
    # an older version has no language: the AI's word for it, else the current one's
    return content | {"setup": content.get("setup") or current.content.get("setup"), "tex": None,
                      "language": content.get("language") or current.content.get("language")}


def printed(content: dict) -> dict:
    """Content as the PDF prints it: entries grouped by section (which always come in the same order) and in their
    order within it, so moving the degree above a job, which prints the same, isn't a change."""
    model = ResumeContent.model_validate(content)
    return model.model_dump(mode="json", exclude={"language", "tex", "rewrites", "left_out", "entries"}) | {
        "entries": [e.model_dump(mode="json") for _, entries, _ in grouped(model) for e in entries]}


def next_version(current: Resume, **changes) -> Resume:
    """current + 1, with its title, posting, template and content unless changed."""
    fields = {"title": current.document.title, "job_posting_id": current.document.job_posting_id, "template_id": current.template_id,
              "content": current.content} | changes
    return Resume(public_id=current.public_id, version=current.version + 1, user_id=current.user_id, **fields)


@router.get("", summary="List resumes", response_model=list[ResumeListItem], responses=AUTH)
def list_resumes(user: CurrentUser, db: DbSession, job_posting_id: str | None = None):
    """The current version of each resume, without `content`, newest `updated_at` first. `?job_posting_id=` keeps the
    ones tailored to that posting (an unknown id gives an empty list)."""
    where = [LIVE]
    if job_posting_id is not None:
        where.append(Resume.document.has(ResumeDocument.job_posting.has(JobPosting.public_id == job_posting_id)))
    rows = sorted(current_versions(db, user, *where), key=lambda r: r.updated_at, reverse=True)
    return [to_out(r, ResumeListItem) for r in rows]


def current_versions(db: Session, user: User, *where) -> list[Resume]:
    return list(db.scalars(
        select(Resume).where(Resume.user_id == user.id, *where)
        .options(defer(Resume.content), selectinload(Resume.template),
                 selectinload(Resume.document).selectinload(ResumeDocument.job_posting).lazyload(JobPosting.sent_resume))
        .ext(distinct_on(Resume.public_id)).order_by(Resume.public_id, Resume.version.desc())))


# before /{public_id}, or "deleted" would be read as an id
@router.get("/deleted", summary="List deleted resumes", response_model=list[DeletedResume], responses=AUTH)
def list_deleted(user: CurrentUser, db: DbSession):
    """What `POST /resumes/{public_id}/undelete` can bring back, the last deleted first. Each goes for good 30 days after
    `deleted_at`."""
    rows = current_versions(db, user, Resume.document.has(ResumeDocument.deleted_at > func.now() - DELETED))
    return [to_out(r, DeletedResume) for r in sorted(rows, key=lambda r: r.document.deleted_at, reverse=True)]


@router.post("", summary="Create resume", status_code=201, response_model=ResumeOut, responses={
    **AUTH, **AI, 404: {"description": "template_not_found, job_posting_not_found or experience_not_found"},
    409: {"description": "too_many_resumes"},
})
def create_resume(body: ResumeCreate, user: CurrentUser, db: DbSession):
    """Version 1, written by the AI from the current Master Resume (synchronous). With `job_posting_id` it's tailored to
    that posting. `experience_ids` limits the entries the AI may pick from. On 429 or 502 nothing is saved."""
    check_room(db, user, ResumeDocument)
    template = find_template(db, body.template)
    job = None
    if body.job_posting_id is not None:
        job = db.scalar(select(JobPosting).where(JobPosting.public_id == body.job_posting_id,
                                                 JobPosting.user_id == user.id))
        if job is None:
            raise HTTPException(404, "job_posting_not_found")
    experiences = pick_experiences(db, user, body.experience_ids)  # every check before the AI spends no call
    content, call, _ = tailor(db, user, experiences, job, body.language or language_for(user, experiences, job), template=template)
    lock_user(user, db)
    # the job may have been deleted meanwhile: like any resume whose job is gone, this one stays, unlinked
    job = body.job_posting_id and db.scalar(select(JobPosting).where(JobPosting.public_id == body.job_posting_id, JobPosting.user_id == user.id))
    resume = Resume(user_id=user.id, template_id=template.id, job_posting_id=job.id if job else None,
                    title=body.title, content=content, version=1)
    return save_version(db, user, resume, call)


@router.get("/{public_id}", summary="Get resume", response_model=ResumeOut, responses={**AUTH, **NOT_FOUND})
def get_resume(public_id: str, user: CurrentUser, db: DbSession):
    """The current version, with `content`."""
    return to_out(find_resume(db, user, public_id, None))


@router.patch("/{public_id}", summary="Rename resume", response_model=ResumeOut, responses={**AUTH, **NOT_FOUND})
def rename_resume(public_id: str, body: ResumeRename, user: CurrentUser, db: DbSession):
    """Rename only: sets `title` on every version, without making a new one."""
    lock_user(user, db)
    resume = find_resume(db, user, public_id, None)
    resume.document.title = body.title
    db.execute(update(Resume).where(Resume.document_id == resume.document_id).values(title=body.title))
    db.refresh(resume)
    snapshot = to_out(resume)
    db.commit()
    return snapshot


@router.delete("/{public_id}", summary="Delete resume", status_code=204, response_class=Response,
               responses={**AUTH, **NOT_FOUND})
def delete_resume(public_id: str, user: CurrentUser, db: DbSession):
    """Deletes the resume with every version. `POST /resumes/{public_id}/undelete` brings it back for 30 days; then it's
    gone for good, its PDFs too. 204 has no body. The version a job was sent stays with that job."""
    lock_user(user, db)
    find_resume(db, user, public_id, None).document.deleted_at = datetime.now(timezone.utc)
    db.commit()


@router.post("/{public_id}/undelete", summary="Undelete resume", response_model=ResumeOut, responses={**AUTH, **NOT_FOUND})
def undelete_resume(public_id: str, user: CurrentUser, db: DbSession):
    """Bring back a deleted resume as it was: every version, its chat, and the application it was sent with. No body."""
    lock_user(user, db)
    document = db.scalar(select(ResumeDocument).where(
        ResumeDocument.user_id == user.id, ResumeDocument.public_id == public_id,
        ResumeDocument.deleted_at > func.now() - DELETED))
    if document is None:
        raise HTTPException(404, "resume_not_found")
    document.deleted_at = None
    db.flush()
    snapshot = to_out(find_resume(db, user, public_id, None))
    db.commit()
    return snapshot


@router.post("/{public_id}/duplicate", summary="Duplicate resume", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **NOT_FOUND, 409: {"description": "too_many_resumes"}})
def duplicate_resume(public_id: str, user: CurrentUser, db: DbSession):
    """A new resume, version 1, with the current version's content, template and job. No AI call: a copy to edit."""
    lock_user(user, db)
    source = find_resume(db, user, public_id, None)
    check_room(db, user, ResumeDocument)
    copy = Resume(user_id=user.id, template_id=source.template_id, job_posting_id=source.document.job_posting_id,
                  title=f"Copy of {source.document.title}"[:200], content=source.content, version=1)
    return save_version(db, user, copy, origin="duplicate")


@router.get("/{public_id}/versions", summary="List versions", response_model=list[VersionSummary],
            responses={**AUTH, **NOT_FOUND})
def list_versions(public_id: str, user: CurrentUser, db: DbSession):
    """Every version, newest first, without `content`."""
    rows = db.execute(select(Resume.version, Template.slug.label("template"), Resume.created_at)
                      .join(Template, Template.id == Resume.template_id)
                      .where(Resume.user_id == user.id, Resume.public_id == public_id, LIVE)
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
    """One version, current or old, with `content`. One a job was sent can be read after the resume is deleted."""
    return to_out(find_resume(db, user, public_id, n, sent=True))


@router.post("/{public_id}/versions/{n}/restore", summary="Restore version", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **NOT_FOUND})
def restore_version(public_id: str, n: VersionNumber, user: CurrentUser, db: DbSession):
    """Copy version `n`'s `content` and template into a new version. No body. The versions in between stay."""
    lock_user(user, db)
    current = find_resume(db, user, public_id, None)
    old = find_resume(db, user, public_id, n)
    return save_version(db, user, next_version(current, content=old.content, template_id=old.template_id), origin="restore")


@router.post("/{public_id}/regenerate", summary="Regenerate resume", status_code=201, response_model=ResumeOut,
             responses={**AUTH, **AI, 404: {"description": "resume_not_found or experience_not_found"},
                        409: {"description": "version_conflict"}})
def regenerate_resume(public_id: str, user: CurrentUser, db: DbSession, body: ResumeRegenerate | None = None):
    """A new AI version from the current Master Resume and the linked job posting (if it still exists), with the
    current template. The body is optional: `experience_ids` works as on create. On 429 or 502 nothing is saved, nor on
    409 `version_conflict`: a newer version was saved while the AI worked."""
    current = find_resume(db, user, public_id, None)
    version = current.version
    experiences = pick_experiences(db, user, body.experience_ids if body else None)
    job = current.document.job_posting
    content, call, _ = tailor(db, user, experiences, job, translate.written_in(current.content) or language_for(user, experiences, job),
                              template=current.template, setup=current.content.get("setup"))
    current = still_current(db, user, public_id, version)
    return save_version(db, user, next_version(current, content=rewritten(current, content)), call)


@router.post("/{public_id}/translate", summary="Translate resume", status_code=201, response_model=ResumeOut, responses={
    **AUTH, 400: {"description": "same_language"}, 404: {"description": "resume_not_found"},
    409: {"description": "version_conflict"}, 429: {"description": "rate_limited"}, 502: {"description": "translate_failed"},
})
def translate_resume(public_id: str, body: ResumeTranslate, user: CurrentUser, db: DbSession):
    """The current version in the other language, as a new version: the same entries, bullets and numbers. Texts that are
    still the Master Resume's own use its translation, corrections included. LaTeX written by hand is dropped. On 429 or
    502 nothing is saved, nor on 409 `version_conflict`: a newer version was saved while the AI worked."""
    current = find_resume(db, user, public_id, None)
    base, content = current.version, current.content
    if translate.written_in(content) == body.language:
        raise HTTPException(400, "same_language")
    experiences = db.scalars(select(Experience).where(*mine(user))).all()
    known = translate.pairs(db, user, experiences, body.language)
    with ai_call(db, user, "translate", "translate_failed") as call:
        content, usage = translate.translate_content(content, body.language, known)
        if usage:
            call.used(usage)
    current = still_current(db, user, public_id, base)
    return save_version(db, user, next_version(current, content=rewritten(current, content)), call)


@router.post("/{public_id}/changes", summary="Change resume", status_code=201, response_model=ResumeChangeOut,
             responses={**AUTH, **AI, 404: {"description": "resume_not_found"},
                        409: {"description": "version_conflict"}})
def change_resume(public_id: str, body: ResumeChange, user: CurrentUser, db: DbSession):
    """A change asked for in words ("make the summary shorter"): one AI call on the current version, under the same
    rules as tailoring (facts copied from the database, no new links or contacts), saved as a new version; when it
    changes nothing, no version is saved and the current one comes back with `reply` saying why. `reply` is
    the model's one line for the chat. The message is never logged. On 429 or 502 nothing is saved, nor on
    409 `version_conflict`: a newer version was saved while the AI worked."""
    current = find_resume(db, user, public_id, None)
    base = current.version
    experiences = pick_experiences(db, user, None)
    job = current.document.job_posting
    content, call, reply = tailor(db, user, experiences, job, translate.written_in(current.content) or language_for(user, experiences, job),
                                  (current.content, body.message))
    current = still_current(db, user, public_id, base)
    content = rewritten(current, content) | {k: current.content.get(k) or [] for k in ("rewrites", "left_out")}
    if printed(content) == printed(current.content):
        # nothing to change (a request it can't do, or one already done): the reply says so, and the exchange stays
        # on the current version instead of a copy of it
        call.entity_id = current.id
        db.add_all([ChatMessage(user_id=user.id, resume_id=current.id, role=ChatRole.user, text=body.message),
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
    return ResumeChangeOut(**save_version(db, user, version, call).model_dump(), reply=reply)
