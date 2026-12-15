from datetime import datetime, timedelta, timezone
from time import monotonic

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from google.genai.errors import APIError
from psycopg.errors import LockNotAvailable
from sqlalchemy import func, select
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from .. import experience_import, experience_refine
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import Experience, ExperienceType, Log, LogLevel, User
from ..schemas import (ExperienceCreate, ExperienceImport, ExperienceImportOut, ExperienceOrder, ExperienceOut,
                       ExperienceUpdate)

router = APIRouter(prefix="/experiences", tags=["Experiences"])
AI_CALLS_PER_MINUTE = 10

AUTH = {401: {"description": "invalid_token"}}
NOT_FOUND = {404: {"description": "experience_not_found"}}
AI = {429: {"description": "rate_limited"}, 502: {"description": "refine_failed"}}


def mine(user: User):
    """The user's live experiences: every route filters out soft-deleted ones (deleted_at), so they read as 404."""
    return (Experience.user_id == user.id, Experience.deleted_at.is_(None))


def lock_user(user: User, db: Session, nowait: bool = False) -> None:
    """Serialize this user's writes across API instances: AI quota, new positions and reorders.

    AI routes pass nowait: they hold the lock through the Gemini call, so a second one waiting would sit on a pooled
    connection for up to a minute (a dozen of those drain the pool for everyone). Instead it answers 429 at once:
    one AI call in flight per user."""
    try:
        db.scalar(select(User.id).where(User.id == user.id).with_for_update(nowait=nowait))
    except OperationalError as e:
        if not isinstance(e.orig, LockNotAvailable):
            raise
        db.rollback()
        raise HTTPException(429, "rate_limited", headers={"Retry-After": "60"}) from None


def check_ai_quota(user: User, db: Session) -> None:
    """429 after AI_CALLS_PER_MINUTE ai.call logs in the last minute, from any AI route. Call after lock_user."""
    if not settings.rate_limits_enabled:
        return
    since = datetime.now(timezone.utc) - timedelta(minutes=1)
    calls = db.scalar(select(func.count()).select_from(Log).where(
        Log.user_id == user.id, Log.event == "ai.call", Log.created_at > since,
    ))
    if calls >= AI_CALLS_PER_MINUTE:
        raise HTTPException(429, "rate_limited", headers={"Retry-After": "60"})


def refine(kind: ExperienceType, raw_text: str, user: User, db: Session) -> tuple[dict, Log]:
    """Run the AI on raw_text. Returns the new data and its ai.call log, for the caller to add once it has the row.

    On failure, logs the failed call, commits it (it counts toward the quota) and answers 502, saving nothing else.
    """
    audit = Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="experience",
                created_at=datetime.now(timezone.utc), data={"model": settings.gemini_model, "tokens": None})
    started = monotonic()
    try:
        data, tokens, stripped = experience_refine.refine_experience(kind, raw_text)
    except (APIError, httpx.HTTPError, ValueError) as e:
        audit.level = LogLevel.error
        # the kind of failure only (a Gemini 429 or 503, a timeout, output that fails validation), never its text
        audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        db.commit()
        raise HTTPException(502, "refine_failed") from None
    audit.data.update(success=True, tokens=tokens, contacts_removed=stripped,
                      latency_ms=round((monotonic() - started) * 1000))
    return data, audit


def updated_log(user: User, experience: Experience, fields: list[str]) -> Log:
    """experience.updated with the names of the fields that changed, never their content."""
    return Log(user_id=user.id, level=LogLevel.info, event="experience.updated", entity_type="experience",
               entity_id=experience.id, data={"fields": sorted(fields)})


# Before the /{public_id} routes, so the path reads clearly; no other PUT shares this path.
@router.put("/order", summary="Reorder experiences", response_model=list[ExperienceOut], responses={
    **AUTH, 400: {"description": "invalid_order"},
})
def reorder_experiences(body: ExperienceOrder, user: CurrentUser, db: Session = Depends(get_db)):
    """Set the whole order at once: `ids` holds every one of the user's experiences, once each. `position` becomes the index."""
    lock_user(user, db)
    owned = {e.public_id: e for e in db.scalars(select(Experience).where(*mine(user)))}
    # the length check catches duplicates, the set check missing, extra and foreign ids
    if len(body.ids) != len(owned) or set(body.ids) != owned.keys():
        raise HTTPException(400, "invalid_order")
    for position, public_id in enumerate(body.ids):
        owned[public_id].position = position
    db.flush()
    snapshot = [ExperienceOut.model_validate(owned[public_id]) for public_id in body.ids]
    db.commit()
    return snapshot


@router.post("/import", summary="Import a CV", status_code=201, response_model=ExperienceImportOut, responses={
    **AUTH, 429: {"description": "rate_limited"}, 502: {"description": "import_failed"},
    422: {"description": "text empty or over 20,000 characters"},
})
def import_experiences(body: ExperienceImport, user: CurrentUser, db: Session = Depends(get_db)):
    """One AI call turns the CV's text into entries, saved after the existing ones, and fills the profile fields
    (`profession`, `summary`, `phone`, `address`, `links`) that are still empty. Synchronous; on 429 or 502 nothing is
    saved. Phones and links are kept only when the CV has them."""
    lock_user(user, db, nowait=True)
    check_ai_quota(user, db)
    audit = Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="experience",
                created_at=datetime.now(timezone.utc), data={"model": settings.gemini_model, "tokens": None})
    started = monotonic()
    try:
        entries, profile, tokens, stripped = experience_import.import_cv(body.text)
    except (APIError, httpx.HTTPError, ValueError) as e:
        audit.level = LogLevel.error
        # the kind of failure only (a Gemini 429 or 503, a timeout, output that fails validation), never its text
        audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        db.commit()
        raise HTTPException(502, "import_failed") from None
    audit.data.update(success=True, tokens=tokens, contacts_removed=stripped,
                      latency_ms=round((monotonic() - started) * 1000))

    position = db.scalar(select(func.coalesce(func.max(Experience.position) + 1, 0)).where(*mine(user)))
    created = [Experience(user_id=user.id, type=kind, raw_text=source, data=data, position=position + i)
               for i, (kind, source, data) in enumerate(entries)]
    filled = [name for name, value in profile.items() if not getattr(user, name)]
    for name in filled:
        setattr(user, name, profile[name])
    db.add_all(created)
    db.add_all([audit, Log(user_id=user.id, level=LogLevel.info, event="experience.imported",
                           entity_type="experience", data={"count": len(created), "profile": sorted(filled)})])
    db.flush()
    snapshot = ExperienceImportOut(experiences=[ExperienceOut.model_validate(e) for e in created], profile=sorted(filled))
    db.commit()
    return snapshot


@router.get("", summary="List experiences", response_model=list[ExperienceOut], responses=AUTH)
def list_experiences(user: CurrentUser, type: ExperienceType | None = None, db: Session = Depends(get_db)):
    """The signed-in user's entries, ordered by `position`. `?type=` filters by one type."""
    query = select(Experience).where(*mine(user))
    if type is not None:
        query = query.where(Experience.type == type)
    return db.scalars(query.order_by(Experience.position, Experience.id)).all()


@router.post("", summary="Create experience", status_code=201, response_model=ExperienceOut,
             responses={**AUTH, **AI, 422: {"description": "data_or_raw_text_required, or a field past its cap"}})
def create_experience(body: ExperienceCreate, user: CurrentUser, db: Session = Depends(get_db)):
    """Save an entry at the end of the list. With `data` (the fields filled in) it's saved as is: no AI, no quota.
    With only `raw_text`, Gemini structures it first (synchronous); on 429 or 502 nothing is saved."""
    lock_user(user, db, nowait=body.data is None)
    audit = None
    if body.data is not None:
        data = body.data.model_dump(mode="json")
    else:
        check_ai_quota(user, db)
        data, audit = refine(body.type, body.raw_text, user, db)
    position = db.scalar(select(func.coalesce(func.max(Experience.position) + 1, 0))
                         .where(*mine(user)))
    # raw_text is NOT NULL: an entry filled in by hand keeps "" until the user writes something to /refine from
    experience = Experience(user_id=user.id, type=body.type, raw_text=body.raw_text or "", data=data, position=position)
    db.add(experience)
    db.flush()
    if audit is not None:
        audit.entity_id = experience.id
        db.add(audit)
    snapshot = ExperienceOut.model_validate(experience)
    db.commit()
    return snapshot


@router.get("/{public_id}", summary="Get experience", response_model=ExperienceOut, responses={**AUTH, **NOT_FOUND})
def get_experience(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """One entry. 404 when it doesn't exist or belongs to someone else."""
    experience = db.scalar(select(Experience).where(Experience.public_id == public_id, *mine(user)))
    if experience is None:
        raise HTTPException(404, "experience_not_found")
    return experience


@router.patch("/{public_id}", summary="Update experience", response_model=ExperienceOut,
              responses={**AUTH, **NOT_FOUND})
def update_experience(public_id: str, body: ExperienceUpdate, user: CurrentUser, db: Session = Depends(get_db)):
    """Manual edit: send only the fields to change; `data` replaces the whole object. Never calls the AI (use `/refine`)."""
    lock_user(user, db)  # waits for a /refine in flight, so its result can't overwrite this edit
    experience = get_experience(public_id, user, db)
    if not body:
        return experience
    for field, value in body.items():
        setattr(experience, field, value.model_dump(mode="json") if field == "data" else value)
    db.add(updated_log(user, experience, list(body)))
    db.flush()
    snapshot = ExperienceOut.model_validate(experience)
    db.commit()
    return snapshot


@router.post("/{public_id}/refine", summary="Refine experience", response_model=ExperienceOut,
             responses={**AUTH, **NOT_FOUND, **AI, 422: {"description": "nothing_to_refine"}})
def refine_experience(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Re-run Gemini on the current `raw_text` and replace `data`. No body. On 502 `data` is unchanged.
    An entry filled in by hand has no `raw_text` until a PATCH gives it one: until then, 422 `nothing_to_refine`."""
    lock_user(user, db, nowait=True)
    experience = get_experience(public_id, user, db)  # checked first, so a 404 spends no AI call
    if not experience.raw_text.strip():
        raise HTTPException(422, "nothing_to_refine")
    check_ai_quota(user, db)
    data, audit = refine(experience.type, experience.raw_text, user, db)
    audit.entity_id = experience.id
    experience.data = data
    db.add_all([audit, updated_log(user, experience, ["data"])])
    db.flush()
    snapshot = ExperienceOut.model_validate(experience)
    db.commit()
    return snapshot


@router.delete("/{public_id}", summary="Delete experience", status_code=204, response_class=Response,
               responses={**AUTH, **NOT_FOUND})
def delete_experience(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Soft delete: sets `deleted_at`, and from then on every route answers 404 for it. 204 has no body.
    Saved resume versions keep their copy; other positions aren't renumbered."""
    lock_user(user, db)
    experience = get_experience(public_id, user, db)
    experience.deleted_at = datetime.now(timezone.utc)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="experience.deleted", entity_type="experience",
               entity_id=experience.id))
    db.commit()
