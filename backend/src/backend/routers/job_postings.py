from datetime import datetime, timedelta, timezone
from time import monotonic

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from google.genai.errors import APIError
from sqlalchemy import func, select
from sqlalchemy.orm import Session, defer, joinedload

from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..job_keywords import extract_keywords
from ..logos import LOGO_NAME, copy_logo, drop_logo
from ..storage import get_storage
from ..models import JobPosting, Log, LogLevel, Resume, User
from ..schemas import JobPostingCreate, JobPostingListItem, JobPostingOut, JobPostingUpdate

router = APIRouter(prefix="/job-postings", tags=["Job postings"])
# the stored logos sit outside /job-postings: public, with random names
logos = APIRouter(tags=["Job postings"])

# the sent resume is shown by public id and version only; its content stays in the database
SENT = joinedload(JobPosting.sent_resume).load_only(Resume.public_id, Resume.version)
AI_CALLS_PER_MINUTE = 10


@router.post("", summary="Create job posting", status_code=201, response_model=JobPostingOut, responses={
    401: {"description": "invalid_token"}, 429: {"description": "rate_limited"},
    502: {"description": "keyword_extraction_failed"},
})
def create_job_posting(body: JobPostingCreate, user: CurrentUser, db: Session = Depends(get_db)):
    """Save a job and extract its keywords with Gemini (synchronous). On 502 nothing is saved."""
    if settings.rate_limits_enabled:
        # Serialize this user's quota check and call across API instances.
        db.scalar(select(User.id).where(User.id == user.id).with_for_update())
        since = datetime.now(timezone.utc) - timedelta(minutes=1)
        count = db.scalar(select(func.count()).select_from(Log).where(
            Log.user_id == user.id, Log.event == "ai.call", Log.created_at > since,
        ))
        if count >= AI_CALLS_PER_MINUTE:
            raise HTTPException(429, "rate_limited", headers={"Retry-After": "60"})

    call_started_at = datetime.now(timezone.utc)
    started = monotonic()
    metadata = {"model": settings.gemini_model, "tokens": None, "success": False}
    try:
        keywords, tokens, stripped = extract_keywords(body.description)
    except (APIError, httpx.HTTPError, ValueError):
        metadata["latency_ms"] = round((monotonic() - started) * 1000)
        db.add(Log(user_id=user.id, level=LogLevel.error, event="ai.call", created_at=call_started_at, data=metadata))
        db.commit()
        raise HTTPException(502, "keyword_extraction_failed") from None

    metadata.update(tokens=tokens, contacts_removed=stripped, success=True,
                    latency_ms=round((monotonic() - started) * 1000))
    # a failed copy only costs the logo, never the save (logos.py)
    job = JobPosting(user_id=user.id, keywords=keywords, logo_url=copy_logo(body.logo_source and str(body.logo_source)), **body.model_dump(mode="json"))
    db.add(job)
    db.flush()
    db.add(Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="job_posting",
               entity_id=job.id, created_at=call_started_at, data=metadata))
    db.add(Log(user_id=user.id, level=LogLevel.info, event="job_posting.created",
               entity_type="job_posting", entity_id=job.id))
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


@router.get("", summary="List job postings", response_model=list[JobPostingListItem], responses={401: {"description": "invalid_token"}})
def list_job_postings(user: CurrentUser, db: Session = Depends(get_db)):
    """The signed-in user's jobs, newest first, without `description`."""
    query = (select(JobPosting)
             .options(defer(JobPosting.description), SENT)
             .where(JobPosting.user_id == user.id)
             .order_by(JobPosting.created_at.desc(), JobPosting.id.desc()))
    return db.scalars(query).all()


@router.get("/{public_id}", summary="Get job posting", response_model=JobPostingOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"},
})
def get_job_posting(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """One job with its `description`."""
    job = db.scalar(select(JobPosting).options(SENT).where(JobPosting.public_id == public_id, JobPosting.user_id == user.id))
    if job is None:
        raise HTTPException(404, "job_posting_not_found")
    return job


@router.patch("/{public_id}", summary="Update job posting", response_model=JobPostingOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found, resume_not_found"},
    422: {"description": "applied_on_out_of_range, not_applied"},
    429: {"description": "rate_limited"}, 502: {"description": "keyword_extraction_failed"},
})
def update_job_posting(public_id: str, body: JobPostingUpdate, user: CurrentUser, db: Session = Depends(get_db)):
    """Partial edit: send only the fields to change; `"url": null` clears the link.

    Changing `description` re-extracts the keywords with Gemini, so only then can it answer 429 or 502 (on 502 nothing changes).
    `applied_on` (a day) marks the job applied, `sent_resume` (`{"public_id"}`, optional `version`) records the resume sent with it,
    and `"applied_on": null` moves it back to saved.
    """
    # Read the current description after concurrent edits finish. POST uses this same lock for AI quota.
    db.scalar(select(User.id).where(User.id == user.id).with_for_update())
    job = get_job_posting(public_id, user, db)
    application = application_changes(body, job, user, db)  # checked first, so a 404 or 422 spends no AI call
    if "description" in body and body["description"] != job.description:
        if settings.rate_limits_enabled:
            since = datetime.now(timezone.utc) - timedelta(minutes=1)
            calls = db.scalar(select(func.count()).select_from(Log).where(
                Log.user_id == user.id, Log.event == "ai.call", Log.created_at > since,
            ))
            if calls >= AI_CALLS_PER_MINUTE:
                raise HTTPException(429, "rate_limited", headers={"Retry-After": "60"})

        started = monotonic()
        audit = Log(user_id=user.id, entity_type="job_posting", entity_id=job.id, event="ai.call",
                    created_at=datetime.now(timezone.utc), level=LogLevel.info,
                    data={"model": settings.gemini_model, "tokens": None})
        try:
            keywords, tokens, stripped = extract_keywords(body["description"])
        except (APIError, httpx.HTTPError, ValueError) as e:
            audit.level = LogLevel.error
            # the kind of failure only (a Gemini 429 or 503, a timeout, output that fails validation), never its text
            audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
            db.add(audit)
            db.commit()
            raise HTTPException(502, "keyword_extraction_failed") from None
        audit.data.update(success=True, tokens=tokens, contacts_removed=stripped,
                          latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        job.keywords = keywords

    for field, value in body.items():
        if field not in ("applied_on", "sent_resume"):
            setattr(job, field, str(value) if field == "url" and value is not None else value)
    for field, value in application.items():
        setattr(job, field, value)
    db.flush()
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


def application_changes(body: JobPostingUpdate, job: JobPosting, user: User, db: Session) -> dict:
    """applied_on and sent_resume from a PATCH body, validated, as attributes to set on the job."""
    changes = {}
    if "applied_on" in body:
        applied_on = body["applied_on"]
        if applied_on is None:
            changes = {"applied_on": None, "sent_resume": None}  # back to saved
        else:
            # A day of slack each way: the user's calendar day can differ from UTC's.
            today = datetime.now(timezone.utc).date()
            if not job.created_at.date() - timedelta(days=1) <= applied_on <= today + timedelta(days=1):
                raise HTTPException(422, "applied_on_out_of_range")
            changes["applied_on"] = applied_on
    if "sent_resume" in body:
        ref = body["sent_resume"]
        if ref is None:
            changes["sent_resume"] = None
        else:
            if changes.get("applied_on", job.applied_on) is None:
                raise HTTPException(422, "not_applied")
            query = select(Resume).where(Resume.public_id == ref.public_id, Resume.user_id == user.id)
            query = query.where(Resume.version == ref.version) if ref.version else query.order_by(Resume.version.desc())
            resume = db.scalars(query.limit(1)).first()
            if resume is None:
                raise HTTPException(404, "resume_not_found")
            changes["sent_resume"] = resume
    return changes


@router.delete("/{public_id}", summary="Delete job posting", status_code=204, response_class=Response, responses={
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"},
})
def delete_job_posting(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Delete a job. 204 has no body. Resumes tailored to it stay, unlinked."""
    # Serialize with PATCH and other deletes before checking ownership and existence.
    db.scalar(select(User.id).where(User.id == user.id).with_for_update())
    job = get_job_posting(public_id, user, db)
    db.delete(job)
    db.commit()
    drop_logo(job.logo_url)


@logos.get("/logos/{name}", summary="Logo", include_in_schema=False)
def get_logo(name: str) -> Response:
    """A stored company logo. Public like the company's own; its name is random, so it can be cached for good."""
    if not LOGO_NAME.fullmatch(name):
        raise HTTPException(status_code=404, detail="logo_not_found")
    data = get_storage().get(f"logos/{name}")
    if data is None:
        raise HTTPException(status_code=404, detail="logo_not_found")
    return Response(data, media_type="image/webp", headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})
