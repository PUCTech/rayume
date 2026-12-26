from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session, defer, joinedload, load_only

from .. import skills
from ..ai_calls import Purpose, ai_call, count
from ..caps import check_room
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser, lock_user
from ..events import record
from ..interview_prep import lines_of, prepare
from ..job_fit import score_fit, shows
from ..job_keywords import extract_keywords
from ..languages import language_of, supported
from ..logos import LOGO_NAME, copy_logo, drop_logo
from ..storage import get_storage
from ..models import LIVE, AiCall, Experience, JobPosting, Log, LogLevel, Resume, User
from ..rate_limits import refuse
from ..schemas import JobFitPreview, JobFitRequest, JobPostingCreate, JobPostingListItem, JobPostingOut, JobPostingUpdate, JobSkillsPreview
from .experiences import mine

router = APIRouter(prefix="/job-postings", tags=["Job postings"])
# the stored logos sit outside /job-postings: public, with random names
logos = APIRouter(tags=["Job postings"])

# the sent resume is shown by public id and version only; its content stays in the database
SENT = joinedload(JobPosting.sent_resume).load_only(Resume.public_id, Resume.version, Resume.title)


def master(db: Session, user: User) -> list[Experience]:
    return list(db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)))


def scored(db: Session, user: User, title: str, company: str, description: str, names: dict[str, str],
           asked: bool = False) -> tuple[dict | None, AiCall | None, skills.Checked | None]:
    """The job's `fit` from the user's live Master Resume, the call, and which of `names` the resume shows (None when
    that part failed). `asked` is the rescore route's: it takes the
    user's AI turn and answers 502 when the model fails. Made with a save, it does neither, and a failure is None: a
    score is never worth failing a save for. With no experience there's nothing to score, so no call is made (None):
    the rescore route answers 400."""
    at = skills.now(db)
    experiences, fit, checked = master(db, user), None, None
    if not experiences:
        if asked:
            raise HTTPException(400, "no_experiences")
        return None, None, None
    with ai_call(db, user, "rescore" if asked else "fit", "fit_failed" if asked else None, settings.decision_model) as call:
        result, usage = score_fit(user, experiences, title, company, description)
        try:
            shown, more = shows(user, experiences, names)
            checked = skills.Checked(at, shown)
            usage = usage.plus(more)
        except (httpx.HTTPError, ValueError, KeyError) as e:
            call.error = f"met: {type(e).__name__}"  # the score stands without it
        call.used(usage)
        fit = result
    return fit, call, checked


# The extension scores each job the user opens; its own limits, apart from the AI quota. The day cap is a cost cap,
# so it applies even with RATE_LIMITS_ENABLED off (the minute one follows that switch, as in ai_calls.py).
FIT_PREVIEWS_PER_MINUTE = 30
FIT_PREVIEWS_PER_DAY = 300
# reading what a job asks for costs more than a score, and is only asked for with the popup or the side panel open
SKILL_PREVIEWS_PER_MINUTE = 10
SKILL_PREVIEWS_PER_DAY = 100


def check_preview_quota(user: User, db: Session, purpose: Purpose, per_minute: int, per_day: int) -> None:
    """429 past the preview's own caps. No user lock: a preview must not wait on, or 429 because of, a
    tailoring in flight, so two parallel ones can pass the cap by one."""
    previews = AiCall.user_id == user.id, AiCall.purpose == purpose
    if count(db, timedelta(days=1), *previews) >= per_day:
        raise refuse("rate_limited", 3600)
    if settings.rate_limits_enabled and count(db, timedelta(minutes=1), *previews) >= per_minute:
        raise refuse("rate_limited", 60)


@router.post("/fit", summary="Preview job fit", response_model=JobFitPreview, responses={
    400: {"description": "no_experiences"}, 401: {"description": "invalid_token"},
    429: {"description": "rate_limited"}, 502: {"description": "fit_failed"},
})
def preview_fit(body: JobFitRequest, user: CurrentUser, db: Session = Depends(get_db)):
    """Score how well the Master Resume fits a job without saving it (the extension, on the job the user opened).
    Saves nothing but a record of the call, never the job's text."""
    check_preview_quota(user, db, "fit_preview", FIT_PREVIEWS_PER_MINUTE, FIT_PREVIEWS_PER_DAY)
    experiences = master(db, user)
    if not experiences:
        raise HTTPException(400, "no_experiences")
    with ai_call(db, user, "fit_preview", "fit_failed", settings.decision_model) as call:
        fit, usage = score_fit(user, experiences, body.title, body.company, body.description)
        call.used(usage)
    return {"fit": fit}


@router.post("/skills", summary="Preview job skills", response_model=JobSkillsPreview, responses={
    400: {"description": "no_experiences"}, 401: {"description": "invalid_token"},
    429: {"description": "rate_limited, daily_limit"}, 502: {"description": "skills_failed"},
})
def preview_skills(body: JobFitRequest, user: CurrentUser, db: Session = Depends(get_db)):
    """What a job asks for, in the posting's order, and whether the Master Resume shows each, without saving it (the
    extension, open on that job). Traits like teamwork are left out: a resume doesn't list them."""
    check_preview_quota(user, db, "keywords_preview", SKILL_PREVIEWS_PER_MINUTE, SKILL_PREVIEWS_PER_DAY)
    if not master(db, user):
        raise HTTPException(400, "no_experiences")
    known = skills.known(db, user)
    with ai_call(db, user, "keywords_preview", "skills_failed") as call:
        asked, usage, stripped = extract_keywords(body.description, known)
        call.used(usage, stripped)
    asked = [a for a in asked if a.kind != "trait"]
    # what the user's saved jobs already had checked isn't asked again
    met, names, experiences = skills.fresh(db, user, asked), skills.unchecked(db, user, asked), master(db, user)
    if names:
        with ai_call(db, user, "skills_preview", "skills_failed", settings.decision_model) as call:
            try:
                shown, usage = shows(user, experiences, names)
            except KeyError as e:
                raise ValueError("Unexpected decision answer") from e
            call.used(usage)
        met |= shown
    return {"skills": [{"label": a.label, "met": met[a.key]} for a in asked]}


@router.post("", summary="Create job posting", status_code=201, response_model=JobPostingOut, responses={
    401: {"description": "invalid_token"}, 409: {"description": "too_many_jobs"}, 429: {"description": "rate_limited"},
    502: {"description": "keyword_extraction_failed"},
})
def create_job_posting(body: JobPostingCreate, user: CurrentUser, db: Session = Depends(get_db)):
    """Save a job, extract its keywords and score its fit (synchronous). On 502 nothing is saved; a failed
    score only leaves `fit` null, and so does having no experience."""
    check_room(db, user, JobPosting)
    known = skills.known(db, user)
    with ai_call(db, user, "keywords", "keyword_extraction_failed") as call:
        asked, usage, stripped = extract_keywords(body.description, known)
        call.used(usage, stripped)
        # still no connection held. A failed copy only costs the logo, never the save (logos.py)
        logo = copy_logo(body.logo_source and str(body.logo_source))
    fit, score, checked = scored(db, user, body.title, body.company, body.description, skills.unchecked(db, user, asked))
    lock_user(user, db)
    job = JobPosting(user_id=user.id, keywords=[], logo_url=logo, fit=fit, language=supported(language_of(body.description)), **body.model_dump(mode="json"))
    db.add(job)
    db.flush()
    skills.attach(db, user, job, asked, checked)
    call.entity_id = job.id
    if score:
        score.entity_id = job.id
    db.add(Log(user_id=user.id, level=LogLevel.info, event="job_posting.created",
               entity_type="job_posting", entity_id=job.id))
    record(db, user, "job.saved", job, call)
    db.flush()
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


@router.get("", summary="List job postings", response_model=list[JobPostingListItem], responses={401: {"description": "invalid_token"}})
def list_job_postings(user: CurrentUser, db: Session = Depends(get_db)):
    """The signed-in user's jobs, newest first, without `description`."""
    query = (select(JobPosting)
             .options(defer(JobPosting.description), defer(JobPosting.prep), SENT)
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
    422: {"description": "applied_on_out_of_range, stage_on_out_of_range, not_applied"},
    429: {"description": "rate_limited"}, 502: {"description": "keyword_extraction_failed"},
})
def update_job_posting(public_id: str, body: JobPostingUpdate, user: CurrentUser, db: Session = Depends(get_db)):
    """Partial edit: send only the fields to change; `"url": null` clears the link.

    Changing `description` re-extracts the keywords and rescores the fit, so only then can it answer 429 or 502 (on 502 nothing changes).
    `applied_on` (a day) marks the job applied, `sent_resume` (`{"public_id"}`, optional `version`) records the resume sent with it,
    and `"applied_on": null` moves it back to saved. `stage` (`interviewing`, `offer`, `rejected`, `withdrawn`) says how it
    went after that, and `stage_on` the day it got there (today when left out).
    """
    job = get_job_posting(public_id, user, db)
    application_changes(body, job, user, db)  # checked first, so a 404 or 422 spends no AI call
    asked = fit = None
    if "description" in body and body["description"] != job.description:
        title, company = body.get("title", job.title), body.get("company", job.company)
        known = skills.known(db, user)
        with ai_call(db, user, "keywords", "keyword_extraction_failed") as call:
            asked, usage, stripped = extract_keywords(body["description"], known)
            call.used(usage, stripped)
        fit, score, checked = scored(db, user, title, company, body["description"], skills.unchecked(db, user, asked))
    lock_user(user, db)
    job = db.scalar(select(JobPosting).options(SENT).where(JobPosting.public_id == public_id, JobPosting.user_id == user.id)
                    .execution_options(populate_existing=True))
    if job is None:
        raise HTTPException(404, "job_posting_not_found")
    application = application_changes(body, job, user, db)
    if asked is not None:
        call.entity_id = job.id
        if score:
            score.entity_id = job.id
        job.fit = fit or job.fit  # on a failure the old one stays
        job.language = supported(language_of(body["description"]))
        skills.attach(db, user, job, asked, checked)
    for field, value in body.items():
        if field not in ("applied_on", "sent_resume", "stage", "stage_on"):
            setattr(job, field, str(value) if field == "url" and value is not None else value)
    if application.get("stage", job.stage) != job.stage:
        record(db, user, "job.stage_changed", job, **{"from": job.stage, "to": application["stage"]})
    for field, value in application.items():
        setattr(job, field, value)
    db.flush()
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


@router.post("/{public_id}/fit", summary="Rescore job posting", response_model=JobPostingOut, responses={
    400: {"description": "no_experiences"},
    401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"},
    429: {"description": "rate_limited"}, 502: {"description": "fit_failed"},
})
def rescore_job_posting(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Score how well the Master Resume fits the job again (after the Master changed). Counts toward the AI quota."""
    job = get_job_posting(public_id, user, db)
    changed = skills.changed_at(db, user)
    # a job from before job_skills only has its keywords
    names = ({s.skill.key: " / ".join(dict.fromkeys([s.label, *s.skill.names.values()])) for s in job.skills if skills.stale(s.skill, changed)}
             if job.skills else {k: k for k in job.keywords})
    fit, call, checked = scored(db, user, job.title, job.company, job.description, names, asked=True)
    lock_user(user, db)
    job = get_job_posting(public_id, user, db)  # deleted meanwhile: 404
    job.fit, call.entity_id = fit | {"met": checked and [k for k in job.keywords if checked.shown.get(k)]}, job.id
    if job.skills:
        skills.mark([s.skill for s in job.skills], checked)
        job.fit = job.fit_now
    db.flush()
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


@router.post("/{public_id}/prep", summary="Prepare for interview", response_model=JobPostingOut, responses={
    400: {"description": "no_experiences"}, 401: {"description": "invalid_token"}, 404: {"description": "job_posting_not_found"},
    429: {"description": "rate_limited"}, 502: {"description": "prep_failed"},
})
def prepare_interview(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Write the job's interview sheet, `prep`, from the resume that was sent and the Master Resume; asking again replaces it.
    Counts toward the AI quota. On 502 the old one stays."""
    job = get_job_posting(public_id, user, db)
    lines = lines_of(job, master(db, user))
    if not lines:
        raise HTTPException(400, "no_experiences")
    with ai_call(db, user, "prep", "prep_failed") as call:
        prep, usage = prepare(user, job, lines)
        call.used(usage)
    lock_user(user, db)
    job = get_job_posting(public_id, user, db)  # deleted meanwhile: 404
    job.prep, call.entity_id = prep, job.id
    db.flush()
    snapshot = JobPostingOut.model_validate(job)
    db.commit()
    return snapshot


# people apply first and save the job here later: an application may be this much older than its row
BEFORE_SAVING = timedelta(days=365)


def day_of(job: JobPosting, value: date, error: str) -> date:
    """A day the user picked, not in the future. A day of slack each way: their calendar day can differ from UTC's."""
    today = datetime.now(timezone.utc).date()
    if not job.created_at.date() - BEFORE_SAVING - timedelta(days=1) <= value <= today + timedelta(days=1):
        raise HTTPException(422, error)
    return value


def application_changes(body: JobPostingUpdate, job: JobPosting, user: User, db: Session) -> dict:
    """applied_on, stage, stage_on and sent_resume from a PATCH body, validated, as attributes to set on the job."""
    changes = {}
    stage = body.get("stage", job.stage)
    if body.get("applied_on", job.applied_on) is None:
        if body.get("stage", "saved") != "saved":
            raise HTTPException(422, "not_applied")
        stage = "saved"
    elif body.get("applied_on") and stage == "saved":
        stage = "applied"  # how a page from before stages says it
    if stage == "saved":
        if "applied_on" in body or "stage" in body:
            changes = {"applied_on": None, "sent_resume": None, "stage": "saved", "stage_on": None}
    elif body.keys() & {"applied_on", "stage", "stage_on"}:
        applied_on = body.get("applied_on") or job.applied_on
        if "applied_on" in body:
            changes["applied_on"] = day_of(job, applied_on, "applied_on_out_of_range")
        changes["stage"] = stage
        if stage == "applied":
            changes["stage_on"] = applied_on
        elif "stage_on" in body:
            changes["stage_on"] = day_of(job, body["stage_on"], "stage_on_out_of_range")
        elif stage != job.stage:
            changes["stage_on"] = datetime.now(timezone.utc).date()
    if "sent_resume" in body:
        ref = body["sent_resume"]
        if ref is None:
            changes["sent_resume"] = None
        else:
            if changes.get("applied_on", job.applied_on) is None:
                raise HTTPException(422, "not_applied")
            query = select(Resume).where(Resume.public_id == ref.public_id, Resume.user_id == user.id)
            # a version named is kept even from a deleted resume: the application's day can still be corrected
            query = query.where(Resume.version == ref.version) if ref.version else query.where(LIVE).order_by(Resume.version.desc())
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
    lock_user(user, db)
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
