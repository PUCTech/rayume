"""Loads the frontend's template gallery and one fake demo user with an experience, a resume and saved jobs. Safe to re-run.

Run from backend/: uv run python -m backend.seed
Add --demo-token to print an access token for the demo user (no password exists for it).
Add --demo-password PASSWORD to let the demo user log in, so Postman can refresh its session. Local databases only.
"""

import sys
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .db import engine
from .models import Experience, ExperienceType, JobPosting, Resume, Template, User
from .schemas import ResumeContent
from .security import create_access_token, hash_password

RESUMES = Path(__file__).parents[3] / "frontend" / "resumes"

# mirrors frontend/app/templates/data.ts; its author, license and abstract have no column yet (open team question)
TEMPLATES = [
    ("classic", "Classic", ["one-column", "rayume"]),
    ("jake", "Jake's Resume", ["one-column", "overleaf"]),
    ("awesome", "Awesome CV", ["one-column", "overleaf"]),
    ("altacv", "AltaCV", ["two-column", "overleaf"]),
    ("moderncv", "moderncv", ["one-column", "overleaf"]),
    ("modern", "Modern", ["one-column", "rayume"]),
]


# fake data only: nothing here is a real person or a real credential
DEMO_USER_PUBLIC_ID = "demouser0001"
DEMO_RESUME_PUBLIC_ID = "demoresume001"
DEMO_CONTENT = ResumeContent.model_validate({
    "profile": {
        "name": "Demo Person",
        "profession": "Software Engineer",
        "summary": "Fake demo data for the API.",
        "email": "demo@example.com",
        "phone": None,
        "address": None,
        "links": [],
    },
    "entries": [
        {
            "type": ExperienceType.professional,
            "title": "Software Engineer",
            "organization": "Example Corp",
            "start": "2022-01",
            "end": None,
            "location": "Remote",
            "bullets": ["Built a demo feature used by the example team."],
            "hard_skills": ["Python"],
            "soft_skills": [],
        }
    ],
})


# made-up jobs for Postman's Job postings folder; keywords are written here, not by the AI.
# demojob00001 is the environment's default jobPostingPublicId.
DEMO_JOBS = [
    ("demojob00001", "Backend Engineer Intern", "Example Corp", "https://jobs.example.com/backend-intern",
     "Example Corp is hiring a backend engineering intern to help build REST APIs with Python, FastAPI and "
     "PostgreSQL. You will write tests with pytest, review pull requests and ship small features with a mentor. "
     "Nice to have: Docker, CI pipelines and some SQL tuning.",
     ["Python", "FastAPI", "PostgreSQL", "REST APIs", "pytest", "Docker", "CI", "code review"]),
    ("demojob00002", "Frontend Developer", "Sample Labs", None,
     "Sample Labs needs a frontend developer to build accessible interfaces with React, TypeScript and Next.js. "
     "You will turn designs into components, work with Tailwind CSS and care about Core Web Vitals.",
     ["React", "TypeScript", "Next.js", "Tailwind CSS", "accessibility", "Core Web Vitals"]),
    ("demojob00003", "Data Engineering Intern", "Placeholder Analytics", "https://jobs.example.com/data-intern",
     "Placeholder Analytics is looking for a data engineering intern to maintain ETL pipelines in Python and SQL, "
     "schedule jobs with Airflow and keep dashboards accurate. Fluent Portuguese and intermediate English.",
     ["Python", "SQL", "ETL", "Airflow", "data pipelines", "Portuguese", "English"]),
]


def seed_demo(db: Session) -> None:
    if db.scalar(select(User).where(User.public_id == DEMO_USER_PUBLIC_ID)) is None:
        db.add(User(public_id=DEMO_USER_PUBLIC_ID, username="demo-user", email="demo@example.com",
                    name="Demo Person", password_hash=None, links=[]))
        db.flush()
    user = db.scalar(select(User).where(User.public_id == DEMO_USER_PUBLIC_ID))
    if db.scalar(select(Resume).where(Resume.public_id == DEMO_RESUME_PUBLIC_ID, Resume.version == 1)) is None:
        template = db.scalar(select(Template).where(Template.slug == "classic"))
        db.add(Resume(public_id=DEMO_RESUME_PUBLIC_ID, version=1, user_id=user.id, template_id=template.id,
                      title="Demo resume", content=DEMO_CONTENT.model_dump(mode="json")))
    # one Master Resume entry, so Postman's Create resume and Regenerate have something to write from
    if db.scalar(select(Experience.id).where(Experience.user_id == user.id, Experience.deleted_at.is_(None))) is None:
        entry = DEMO_CONTENT.entries[0]
        db.add(Experience(user_id=user.id, type=entry.type, raw_text="", position=0,
                          data=entry.model_dump(mode="json", exclude={"type"})))
    # recreates any job a Postman Delete removed; edited ones stay as they are
    existing = set(db.scalars(select(JobPosting.public_id).where(JobPosting.user_id == user.id)))
    for public_id, title, company, url, description, keywords in DEMO_JOBS:
        if public_id not in existing:
            db.add(JobPosting(public_id=public_id, user_id=user.id, title=title, company=company, url=url,
                              description=description, keywords=keywords))


def main():
    if "--demo-password" in sys.argv:
        password = sys.argv[sys.argv.index("--demo-password") + 1]
        with Session(engine) as db:
            seed_demo(db)
            user = db.scalar(select(User).where(User.public_id == DEMO_USER_PUBLIC_ID))
            user.password_hash = hash_password(password)
            # a DELETE /me sent with the demo token (Postman) disables it; this brings it back
            user.disabled_at = None
            db.commit()
        print("demo@example.com can log in with that password")
        return
    if "--demo-token" in sys.argv:
        with Session(engine) as db:
            seed_demo(db)
            db.commit()
        print(create_access_token(DEMO_USER_PUBLIC_ID))
        return

    rows = [
        {
            "slug": slug,
            "name": name,
            "tags": tags,
            # shortcut: stored as-is, so its \input{common} / \input{body} still need frontend/resumes/ to compile
            "tex_source": (RESUMES / f"{slug}.tex").read_text(),
            # shortcut: served by the Next.js app from public/, move to object storage once renders exist
            "preview_url": f"/resumes/{slug}.png",
        }
        for slug, name, tags in TEMPLATES
    ]
    stmt = insert(Template)
    stmt = stmt.on_conflict_do_update(
        index_elements=["slug"],
        set_={c: stmt.excluded[c] for c in ("name", "tags", "tex_source", "preview_url")} | {"updated_at": func.now()},
    )
    with Session(engine) as db, db.begin():
        db.execute(stmt, rows)
        seed_demo(db)
    print(f"seeded {len(rows)} templates and the demo user with one experience, one resume and {len(DEMO_JOBS)} jobs")


if __name__ == "__main__":
    main()
