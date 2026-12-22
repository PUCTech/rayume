"""Give the jobs saved before job_skills their skills: `python -m backend.backfill_skills`, once, after that deploy.

Each job's description is read again (one AI call a job), because the old keywords have no kind and no second name. A
job that has its skills is skipped, so running it again only retries what failed."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import skills
from .ai_calls import ai_call
from .db import engine
from .dependencies import lock_user
from .job_keywords import extract_keywords
from .models import JobPosting, User


def backfill(db: Session) -> tuple[int, int]:
    done = failed = 0
    todo = (select(JobPosting.id).join(User, User.id == JobPosting.user_id)
            .where(~JobPosting.skills.any(), JobPosting.keywords != [], User.disabled_at.is_(None)).order_by(JobPosting.created_at))
    for id in db.scalars(todo).all():
        job = db.get(JobPosting, id)
        user = db.get(User, job.user_id)
        known, description, asked = skills.known(db, user), job.description, None
        with ai_call(db, user, "skills", None) as call:
            asked, usage, stripped = extract_keywords(description, known)
            call.used(usage, stripped)
        if asked is None:
            failed += 1
            continue
        lock_user(user, db)
        job = db.get(JobPosting, id, populate_existing=True)
        if job and job.description == description and not job.skills:
            skills.attach(db, user, job, asked, None)
            done += 1
        db.commit()
    return done, failed


if __name__ == "__main__":
    with Session(engine) as db:
        print("{} jobs done, {} failed".format(*backfill(db)))
