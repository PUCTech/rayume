from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import experience_import, experience_refine, github_import
from ..ai_calls import ai_call
from ..caps import check_room
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser, lock_user
from ..events import record
from ..exam_codes import exam_code
from ..languages import master_language
from ..models import Experience, ExperienceType, Log, LogLevel, User
from ..rate_limits import count_try
from ..resume_tailor import emphasized
from ..schemas import (ExperienceCreate, GitHubImport, GitHubImportOut, ExperienceImport, ExperienceImportOut, ExperienceOrder, ExperienceOut,
                       ExperienceUpdate)

router = APIRouter(prefix="/experiences", tags=["Experiences"])

AUTH = {401: {"description": "invalid_token"}}
NOT_FOUND = {404: {"description": "experience_not_found"}}
AI = {429: {"description": "rate_limited"}, 502: {"description": "refine_failed"}}


def mine(user: User):
    """The user's live experiences: every route filters out soft-deleted ones (deleted_at), so they read as 404."""
    return (Experience.user_id == user.id, Experience.deleted_at.is_(None))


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
    **AUTH, 409: {"description": "too_many_experiences"}, 429: {"description": "rate_limited"}, 502: {"description": "import_failed"},
    422: {"description": "text empty or over 20,000 characters"},
})
def import_experiences(body: ExperienceImport, user: CurrentUser, db: Session = Depends(get_db)):
    """One AI call turns the CV's text into entries, saved after the existing ones, and fills the profile fields
    (`profession`, `summary`, `phone`, `address`, `links`) that are still empty, and adds to `skills` what the CV lists and no entry names. Synchronous; on 429 or 502 nothing is
    saved. Phones and links are kept only when the CV has them."""
    check_room(db, user, Experience)
    with ai_call(db, user, "import", "import_failed") as call:
        entries, profile, usage, stripped = experience_import.import_cv(body.text, body.language)
        call.used(usage, stripped)
    lock_user(user, db)
    position = db.scalar(select(func.coalesce(func.max(Experience.position) + 1, 0)).where(*mine(user)))
    created = [Experience(user_id=user.id, type=kind, raw_text=source, data=data, position=position + i)
               for i, (kind, source, data) in enumerate(entries)]
    groups = profile.pop("skill_groups", None)  # how the CV lists its skills
    if skills := profile.pop("skills", None):  # a second CV adds to the list
        user.skills = experience_import.merge_skills(user.skills, skills)
    filled = [name for name, value in profile.items() if not getattr(user, name)]
    added = [*filled, "skills"] if skills else filled
    if groups:
        mine_too = experience_import.merge_groups((user.preferences or {}).get("skill_groups") or [], groups)
        user.preferences = {**(user.preferences or {}), "skill_groups": mine_too}
    for name in filled:
        setattr(user, name, profile[name])
    db.add_all(created)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="experience.imported", entity_type="experience",
               data={"count": len(created), "profile": sorted(added)}))
    record(db, user, "experience.added", call=call, how="import", count=len(created))
    db.flush()
    snapshot = ExperienceImportOut(experiences=[ExperienceOut.model_validate(e) for e in created], profile=sorted(added))
    db.commit()
    return snapshot


@router.post("/github", summary="Read GitHub projects", response_model=GitHubImportOut, responses={
    **AUTH, 404: {"description": "github_user_not_found"}, 429: {"description": "rate_limited"},
    502: {"description": "github_failed (GitHub didn't answer) or import_failed (the AI didn't)"},
})
def read_github(body: GitHubImport, user: CurrentUser, db: Session = Depends(get_db)):
    """Read what someone did in public repositories, their own and others' they committed to, or in one (`repository`), and
    write the ones worth showing as project entries. Saves nothing: the user sees them first, and each one they want goes to `POST /experiences`. One that's already an entry isn't proposed
    again. No AI call when there is nothing new to write."""
    count_try(db, f"github:user:{user.id}", (10, timedelta(minutes=10)))
    mine_now = db.scalars(select(Experience).where(*mine(user))).all()
    entries = [(e.raw_text, e.data) for e in mine_now]
    language, github_id = body.language or master_language(user, mine_now), user.github_id
    db.commit()  # lets go of the connection while GitHub answers
    try:
        found = github_import.read(body.username, entries, repository=body.repository, github_id=github_id)
    except httpx.HTTPError:
        raise HTTPException(502, "github_failed") from None
    if found is None:
        raise HTTPException(404, "github_user_not_found")
    proposals = []
    if found.repositories:
        with ai_call(db, user, "import", "import_failed", settings.github_model) as call:
            proposals, usage, stripped = github_import.write(found, entries, language)
            call.used(usage, stripped)
    return GitHubImportOut(username=body.username, proposals=proposals, known=found.known, skipped=found.skipped, bare=found.bare, unread=found.unread)


@router.get("", summary="List experiences", response_model=list[ExperienceOut], responses=AUTH)
def list_experiences(user: CurrentUser, type: ExperienceType | None = None, db: Session = Depends(get_db)):
    """The signed-in user's entries, ordered by `position`. `?type=` filters by one type."""
    query = select(Experience).where(*mine(user))
    if type is not None:
        query = query.where(Experience.type == type)
    return db.scalars(query.order_by(Experience.position, Experience.id)).all()


@router.post("", summary="Create experience", status_code=201, response_model=ExperienceOut,
             responses={**AUTH, **AI, 409: {"description": "too_many_experiences"}, 422: {"description": "data_or_raw_text_required, or a field past its cap"}})
def create_experience(body: ExperienceCreate, user: CurrentUser, db: Session = Depends(get_db)):
    """Save an entry at the end of the list. With `data` (the fields filled in) it's saved as is: no AI, no quota.
    With only `raw_text`, the AI structures it first (synchronous); on 429 or 502 nothing is saved."""
    check_room(db, user, Experience)
    call = None
    if body.data is not None:
        data = body.data.model_dump(mode="json")
        data["code"] = data["code"] or exam_code(body.type, data)
    else:
        with ai_call(db, user, "refine", "refine_failed") as call:
            data, usage, stripped = experience_refine.refine_experience(body.type, body.raw_text)
            call.used(usage, stripped)
        data["bullets"] = emphasized(data["bullets"], data["hard_skills"])
    lock_user(user, db)
    position = db.scalar(select(func.coalesce(func.max(Experience.position) + 1, 0))
                         .where(*mine(user)))
    # raw_text is NOT NULL: an entry filled in by hand keeps "" until the user writes something to /refine from
    experience = Experience(user_id=user.id, type=body.type, raw_text=body.raw_text or "", data=data, position=position)
    db.add(experience)
    db.flush()
    if call is not None:
        call.entity_id = experience.id
    record(db, user, "experience.added", experience, call, how="ai" if call else "form")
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
    lock_user(user, db)
    experience = get_experience(public_id, user, db)
    if not body:
        return experience
    for field, value in body.items():
        if field == "data":
            old, sent = experience.data, "code" in value.model_fields_set
            value = value.model_dump(mode="json")
            # another exam or month has another code; else it's the one they had, wrote or cleared
            if (value["title"], value["start"]) != (old["title"], old.get("start")) and (not sent or value["code"] in (None, old.get("code"))):
                value["code"] = exam_code(experience.type, value)
            elif not sent:
                value["code"] = old.get("code")
        setattr(experience, field, value)
    db.add(updated_log(user, experience, list(body)))
    db.flush()
    snapshot = ExperienceOut.model_validate(experience)
    db.commit()
    return snapshot


@router.post("/{public_id}/refine", summary="Refine experience", response_model=ExperienceOut,
             responses={**AUTH, **NOT_FOUND, **AI, 409: {"description": "experience_changed"},
                        422: {"description": "nothing_to_refine"}})
def refine_experience(public_id: str, user: CurrentUser, db: Session = Depends(get_db)):
    """Re-run the AI on the current `raw_text` and replace `data`. No body. On 502 `data` is unchanged.
    An entry filled in by hand has no `raw_text` until a PATCH gives it one: until then, 422 `nothing_to_refine`.
    An edit saved while the AI worked wins: 409 `experience_changed`, and the entry stays as edited."""
    experience = get_experience(public_id, user, db)  # checked first, so a 404 spends no AI call
    if not experience.raw_text.strip():
        raise HTTPException(422, "nothing_to_refine")
    before = experience.raw_text, experience.data
    with ai_call(db, user, "refine", "refine_failed") as call:
        data, usage, stripped = experience_refine.refine_experience(experience.type, experience.raw_text)
        call.used(usage, stripped)
    lock_user(user, db)
    experience = get_experience(public_id, user, db)  # deleted meanwhile: 404
    if (experience.raw_text, experience.data) != before:
        raise HTTPException(409, "experience_changed")
    call.entity_id = experience.id
    data["bullets"] = emphasized(data["bullets"], data["hard_skills"])
    # the heading and the link the user gave it stay, unless their words name another
    experience.data = data | {k: data.get(k) or experience.data.get(k) for k in ("section", "url", "code")}
    db.add(updated_log(user, experience, ["data"]))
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
