"""Loads the frontend's template gallery and one fake demo user with an experience, a resume and saved jobs. Safe to re-run.

Run from backend/: uv run python -m backend.seed
Add --demo-token to print an access token for the demo user (no password exists for it).
Add --demo-password PASSWORD to let the demo user log in, so Postman can refresh its session.
The demo user is only written to a local database (LOCAL_HOSTS); against any other host, only the templates are.
"""

import sys
from pathlib import Path

from sqlalchemy import func, or_, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from . import skills
from .db import engine
from .job_keywords import Asked, slug
from .models import Experience, ExperienceType, JobPosting, Resume, Template, User
from .schemas import ResumeContent
from .security import create_access_token, hash_password

RESUMES = Path(__file__).parents[3] / "frontend" / "resumes"

# the templates Rayume fills that were set by hand (the rest are imports, resumes/overleaf/), with the metadata the API now serves (docs/backend/api.md).
# Kept in sync with frontend/app/templates/data.ts, which lists the same ones for the signed-in app.
TEMPLATES = [
    {
        "slug": "classic", "name": "Classic", "tags": ["one-column", "rayume"],
        "source": "Rayume", "author": "Rayume", "license": "MIT",
        "layout": "One column", "color": "Black & white", "density": "Compact", "language": "English", "ats": True, "popular": 5,
        "abstract": "Our own one-column template: a Times serif, uppercase name, bold section titles over a thin rule, and 0.45 inch margins so a full first job fits on one page.",
    },
    {
        "slug": "jake", "name": "Jake's Resume", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Jake Gutierrez", "license": "MIT",
        "layout": "One column", "color": "Black & white", "density": "Compact", "language": "English", "ats": True, "popular": 1,
        "abstract": "A one-column resume based on sb2nov/resume, and one of the most used resume templates on Overleaf. Small caps section titles, a dense, scannable layout and nothing a parser can trip on.",
    },
    {
        "slug": "awesome", "name": "Awesome CV", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Byungjin Park", "license": "LaTeX Project Public License 1.3c",
        "layout": "One column", "color": "Color", "density": "Roomy", "language": "English", "ats": True, "popular": 2,
        "abstract": "A modern CV class with a large Roboto name, colored section titles and right-aligned places and dates. Ours is a renamed copy that builds with XeTeX.",
    },
    {
        "slug": "altacv", "name": "AltaCV", "tags": ["two-column", "overleaf"],
        "source": "Overleaf", "author": "LianTze Lim", "license": "LaTeX Project Public License 1.3c",
        "layout": "Two column", "color": "Color", "density": "Compact", "language": "English", "ats": False, "popular": 4,
        "abstract": "This is a bare bones CV created using altacv.cls (v1.7.4, 30 Jul 2025), which is based on the style of Marissa Mayer's CV created by BusinessInsider using enhancv.",
    },
    {
        "slug": "moderncv", "name": "moderncv", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Xavier Danaus", "license": "LaTeX Project Public License 1.3c",
        "layout": "One column", "color": "Black & white", "density": "Roomy", "language": "English", "ats": True, "popular": 3,
        "abstract": "One of the most used CV classes on CTAN and Overleaf, here in its banking style: a centered header with the contact line under it, and section titles set over a full-width rule.",
    },
    {
        "slug": "modern", "name": "Modern", "tags": ["one-column", "rayume"],
        "source": "Rayume", "author": "Rayume", "license": "MIT",
        "layout": "One column", "color": "Color", "density": "Compact", "language": "English", "ats": True, "popular": 6,
        "abstract": "Classic's content in Helvetica, with a larger left-aligned name and vermilion section titles and rules. Same margins, same one page.",
    },
    # Imported by load_overleaf.py first, then rewritten for the shared body: the same slug, so this takes the row
    # over. Their licences (CC BY, LPPL) ask that changes are said, which each abstract does.
    {
        "slug": "cv-harvard-like", "name": "Harvard-like CV", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Aline R. Antunes", "license": "LaTeX Project Public License 1.3c",
        "layout": "One column", "color": "Black & white", "density": "Roomy", "language": "English", "ats": True, "popular": 7,
        "abstract": "Latin Modern with centered section titles, the organization and title in bold, and places and dates on the right. Rewritten by Rayume from the Overleaf original.",
    },
    {
        "slug": "clean-resume", "name": "Clean Resume", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Vinayak Sharma", "license": "Creative Commons CC BY 4.0",
        "layout": "One column", "color": "Black & white", "density": "Compact", "language": "English", "ats": True, "popular": 8,
        "abstract": "Small Helvetica under a very large name, with uppercase section titles over a thin rule. A good fit when you have a lot to say on one page. Rewritten by Rayume from the Overleaf original.",
    },
    {
        "slug": "mbzuai-resume-template", "name": "MBZUAI Resume", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "MBZUAI Library", "license": "Creative Commons CC BY 4.0",
        "layout": "One column", "color": "Color", "density": "Compact", "language": "English", "ats": True, "popular": 9,
        "abstract": "Source Sans, everything on the left, with the name and section titles in deep blue. Rewritten by Rayume from the Overleaf original, with a darker second blue.",
    },
    {
        "slug": "minimal-cv-template", "name": "Minimal CV", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Matheus Hostert", "license": "Creative Commons CC BY 4.0",
        "layout": "One column", "color": "Color", "density": "Roomy", "language": "English", "ats": True, "popular": 10,
        "abstract": "Times, with a quiet centered name in blue and light section titles over a full-width rule. Rewritten by Rayume from the Overleaf original.",
    },
    {
        "slug": "sde-template-sharath", "name": "SDE Resume", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Sharath B Pai", "license": "Creative Commons CC BY 4.0",
        "layout": "One column", "color": "Color", "density": "Compact", "language": "English", "ats": True, "popular": 11,
        "abstract": "Made for software engineers: Palatino, section titles in blue capitals with a rule running to the margin, and blue bullets. Rewritten by Rayume from the Overleaf original, without its grades table.",
    },
    {
        "slug": "dtu-sample-resume", "name": "DTU Resume", "tags": ["one-column", "overleaf"],
        "source": "Overleaf", "author": "Tridev", "license": "LaTeX Project Public License 1.3c",
        "layout": "One column", "color": "Black & white", "density": "Compact", "language": "English", "ats": True, "popular": 12,
        "abstract": "The campus placement look from Delhi Technological University: section titles on grey bars, dense and easy to scan. Rewritten by Rayume from the Overleaf original, without its grades table.",
    },
]


# Compose's db service, CI and a local Postgres. Anything else (Supabase) is treated as production.
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "db"}


def is_local() -> bool:
    return engine.url.host in LOCAL_HOSTS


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
                    name="Demo Person", password_hash=None, links=[], email_verified_at=func.now()))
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
    existing = {job.public_id: job for job in db.scalars(select(JobPosting).where(JobPosting.user_id == user.id))}
    for public_id, title, company, url, description, keywords in DEMO_JOBS:
        job = existing.get(public_id)
        if job is None:
            job = JobPosting(public_id=public_id, user_id=user.id, title=title, company=company, url=url,
                             description=description, keywords=keywords)
            db.add(job)
            db.flush()
        if not job.skills:
            skills.attach(db, user, job, [Asked(label=k, key=slug(k), kind="tool", en=k, pt=k) for k in keywords], None)


def upsert(db: Session, rows: list[dict]):
    """Adds the templates, or brings theirs up to date. One already the same keeps its updated_at: every deploy seeds, and
    browsers typeset a person's gallery page again when it moves (frontend/lib/kept.ts)."""
    stmt = insert(Template)
    new = {c: stmt.excluded[c] for c in ("name", "tags", "tex_source", "preview_url", "pdf_url", "author", "license", "abstract",
                                         "source", "layout", "color", "density", "language", "ats", "popular")}
    db.execute(stmt.on_conflict_do_update(
        index_elements=["slug"], set_=new | {"updated_at": func.now()},
        where=or_(*(getattr(Template, c).is_distinct_from(v) for c, v in new.items())),
    ), rows)


def main():
    if ("--demo-password" in sys.argv or "--demo-token" in sys.argv) and not is_local():
        sys.exit(f"refusing to create the demo user on {engine.url.host}: local databases only")
    if "--demo-password" in sys.argv:
        password = sys.argv[sys.argv.index("--demo-password") + 1]
        with Session(engine) as db:
            seed_demo(db)
            user = db.scalar(select(User).where(User.public_id == DEMO_USER_PUBLIC_ID))
            user.password_hash = hash_password(password)
            # a DELETE /me sent with the demo token (Postman) disables it; this brings it back
            user.disabled_at = user.erase_after = None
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
            **t,
            # shortcut: stored as-is, so its \input{common} / \input{body} still need frontend/resumes/ to compile
            "tex_source": (RESUMES / f"{t['slug']}.tex").read_text(),
            # shortcut: served by the Next.js app from public/, move to object storage once renders exist
            "preview_url": f"/resumes/{t['slug']}.png",
            "pdf_url": f"/resumes/{t['slug']}.pdf",
        }
        for t in TEMPLATES
    ]
    adapted = {f.stem: f.read_text() for f in (RESUMES / "overleaf").glob("*.tex")}
    with Session(engine) as db, db.begin():
        upsert(db, rows)
        # imports rewritten so Rayume can fill them (scripts/overleaf/adapt.py): load_overleaf made their rows, and
        # only the LaTeX of the ones that differ is set here
        for slug, tex in adapted.items():
            db.execute(update(Template).where(Template.slug == slug, Template.tex_source != tex).values(tex_source=tex))
        if is_local():
            seed_demo(db)
    if is_local():
        print(f"seeded {len(rows)} templates and the demo user with one experience, one resume and {len(DEMO_JOBS)} jobs")
    else:
        print(f"seeded {len(rows)} templates; skipped the demo user ({engine.url.host} isn't a local database)")


if __name__ == "__main__":
    main()
