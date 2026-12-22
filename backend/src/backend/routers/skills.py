"""What the user's jobs ask for, docs/backend/endpoints/skills.md: the home page's chat asks about the missing ones."""

from datetime import datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import skills
from ..ai_calls import LEASE, ai_call, count
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser, lock_user
from ..job_fit import shows
from ..models import AiCall, JobPosting, JobSkill, User, UserSkill
from ..rate_limits import refuse
from ..schemas import SkillOut, SkillUpdate
from .job_postings import master

router = APIRouter(prefix="/skills", tags=["Skills"], responses={401: {"description": "invalid_token"}})
Db = Annotated[Session, Depends(get_db)]
# the chat asks "What have you done with …?", which only makes sense for these, and only when more than one job wants it
ASKED_ABOUT, JOBS = ("tool", "practice"), 2
CHECKS_PER_DAY, MOST = 100, 60


def asked_for(db: Session, user: User) -> list[SkillOut]:
    """The skills of the current job search, the most wanted first."""
    until = (user.preferences or {}).get("past_jobs_until")
    jobs = func.count(JobSkill.job_posting_id)
    query = (select(UserSkill, jobs).join(JobSkill).join(JobPosting, JobPosting.id == JobSkill.job_posting_id)
             .where(UserSkill.user_id == user.id).group_by(UserSkill.id).order_by(jobs.desc(), UserSkill.created_at, UserSkill.id))
    if until:
        query = query.where(JobPosting.created_at > datetime.fromisoformat(until))
    changed = skills.changed_at(db, user)
    return [SkillOut(public_id=s.public_id, names=s.names, kind=s.kind, status=s.status, hidden=s.hidden_at is not None,
                     jobs=n, stale=skills.stale(s, changed)) for s, n in db.execute(query)]


@router.get("", summary="List skills", response_model=list[SkillOut])
def list_skills(user: CurrentUser, db: Db):
    """What the jobs of the current search ask for, each skill once, with how many jobs want it and whether the Master
    Resume shows it."""
    return asked_for(db, user)


@router.post("/check", summary="Check skills", response_model=list[SkillOut], responses={
    429: {"description": "rate_limited"}, 502: {"description": "skills_check_failed"},
})
def check_skills(user: CurrentUser, db: Db):
    """Check the skills the chat could ask about (tools and practices two or more jobs want) that the Master Resume wasn't
    checked for since it last changed, then list them all. With nothing to check, or a check already running, no AI."""
    at = skills.now(db)
    ids = [s.public_id for s in asked_for(db, user) if s.stale and not s.hidden and s.kind in ASKED_ABOUT and s.jobs >= JOBS][:MOST]
    experiences = master(db, user)
    checks = AiCall.user_id == user.id, AiCall.purpose == "skills"
    if not ids or not experiences or count(db, LEASE, *checks, AiCall.status == "running"):
        return asked_for(db, user)
    if count(db, timedelta(days=1), *checks) >= CHECKS_PER_DAY:
        raise refuse("rate_limited", 3600)
    query = select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.public_id.in_(ids))
    names = {s.key: " / ".join(dict.fromkeys(s.names.values())) for s in db.scalars(query)}
    with ai_call(db, user, "skills", "skills_check_failed", settings.decision_model) as call:
        try:
            shown, usage = shows(user, experiences, names)
        except KeyError as e:
            raise ValueError("Unexpected decision answer") from e
        call.used(usage)
    lock_user(user, db)
    skills.mark(list(db.scalars(query)), skills.Checked(at, shown))
    db.commit()
    return asked_for(db, user)


@router.patch("/{public_id}", summary="Update skill", response_model=SkillOut, responses={404: {"description": "skill_not_found"}})
def update_skill(public_id: str, body: SkillUpdate, user: CurrentUser, db: Db):
    """`hidden`: "Not yet", so the chat stops asking about it. Only a skill a job of the current search asks for."""
    skill = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.public_id == public_id))
    if skill is None:
        raise HTTPException(404, "skill_not_found")
    skill.hidden_at = (skill.hidden_at or func.now()) if body.hidden else None
    db.flush()
    out = next((s for s in asked_for(db, user) if s.public_id == public_id), None)
    if out is None:
        raise HTTPException(404, "skill_not_found")
    db.commit()
    return out
