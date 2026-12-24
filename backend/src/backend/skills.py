"""What a person's jobs ask for (user_skills, job_skills): each skill once, checked against the Master Resume once, and
again only after the Master Resume changed."""

from datetime import datetime
from typing import NamedTuple

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .job_keywords import Asked
from .models import Experience, JobPosting, JobSkill, User, UserSkill, new_public_id


class Checked(NamedTuple):
    """An answer from job_fit.shows, by skill key. `at` is from before the resume was read: a change since makes it stale."""

    at: datetime
    shown: dict[str, bool]


def now(db: Session) -> datetime:
    return db.scalar(select(func.clock_timestamp()))  # the clock experiences.updated_at is written with


def known(db: Session, user: User) -> list[UserSkill]:
    """The skills to match a new posting's names with, the last used first."""
    # shortcut: past 300 the older ones may come back under a second key, raise it when someone gets there
    return list(db.scalars(select(UserSkill).where(UserSkill.user_id == user.id).order_by(UserSkill.updated_at.desc()).limit(300)))


def changed_at(db: Session, user: User) -> datetime | None:
    """When the Master Resume last changed, a deleted entry included."""
    return db.scalar(select(func.max(Experience.updated_at)).where(Experience.user_id == user.id))


def stale(skill: UserSkill, changed: datetime | None) -> bool:
    return skill.checked_at is None or (changed is not None and changed > skill.checked_at)


def fresh(db: Session, user: User, asked: list[Asked]) -> dict[str, bool]:
    """Whether the resume shows each, by key, for the ones checked since it last changed."""
    changed = changed_at(db, user)
    return {s.key: s.status == "shown" for s in db.scalars(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.key.in_([a.key for a in asked])))
            if not stale(s, changed)}


def unchecked(db: Session, user: User, asked: list[Asked]) -> dict[str, str]:
    """The names of the skills nobody has checked since the resume changed, by key."""
    answered = fresh(db, user, asked)
    return {a.key: a.called for a in asked if a.key not in answered}


def mark(skills: list[UserSkill], checked: Checked | None) -> None:
    for s in skills:
        if checked and s.key in checked.shown:
            s.status, s.checked_at = "shown" if checked.shown[s.key] else "missing", checked.at


def attach(db: Session, user: User, job: JobPosting, asked: list[Asked], checked: Checked | None) -> None:
    """Make `asked` what the job asks for. Call it with the user locked and the job flushed."""
    if asked:
        db.execute(insert(UserSkill).on_conflict_do_nothing(constraint="uq_user_skills_user_key"), [
            {"public_id": new_public_id(), "user_id": user.id, "key": a.key, "kind": a.kind, "names": {"en": a.en, "pt-BR": a.pt}} for a in asked])
    rows = {s.key: s for s in db.scalars(select(UserSkill).where(UserSkill.user_id == user.id, UserSkill.key.in_([a.key for a in asked])))}
    mark(list(rows.values()), checked)
    job.skills.clear()
    db.flush()  # the old rows go first: a skill the job keeps has the same key
    job.skills.extend(JobSkill(skill=rows[a.key], label=a.label, position=i) for i, a in enumerate(asked))
    job.keywords = [a.label for a in asked]
    # shortcut: `keywords` and `fit.met` are written for code from before job_skills, drop both a release after it
    if job.fit:
        job.fit = job.fit_now
