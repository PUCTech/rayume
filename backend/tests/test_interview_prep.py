import json
from datetime import UTC, datetime

import pytest
from sqlalchemy import select

from backend.models import AiCall, Experience, ExperienceType, JobSkill, Template, UserSkill
from test_calendar import make_job
from test_renders import auth, client, db, make_resume, make_user, new_slug


def entry(title, *bullets, skills=()):
    return {"title": title, "organization": "Acme", "start": "2024", "end": None, "bullets": list(bullets), "hard_skills": list(skills), "soft_skills": []}


def experience(db, user, title, *bullets):
    db.add(Experience(user_id=user.id, type=ExperienceType.professional, position=0, raw_text="x", data=entry(title, *bullets)))
    db.flush()


def missing(db, user, job, label, status="missing"):
    skill = UserSkill(user_id=user.id, key=label.lower(), kind="tool", names={"en": label, "pt-BR": label}, status=status, checked_at=datetime.now(UTC))
    db.add(skill)
    db.flush()
    db.add(JobSkill(job_posting_id=job.id, user_skill_id=skill.id, label=label, position=len(label)))
    db.flush()
    db.expire(job)


def answer(fake_ai, **over):
    fake_ai.return_value.text = json.dumps({"questions": [{"question": "Tell me about the API.", "from": [0], "tip": "Say what it served."}],
                                            "gaps": [], "ask": ["Who reviews code?"]} | over)


def prep(client, user, job):
    return client.post(f"/job-postings/{job.public_id}/prep", headers=auth(user))


def test_it_quotes_the_users_lines_and_is_kept_on_the_job(client, db, fake_ai):
    user = make_user(db)
    job = make_job(db, user, description="We want someone with Python", notes="SECRET NOTE")
    experience(db, user, "Intern", "Built an <b>API</b> with Python")
    answer(fake_ai, questions=[{"question": "Tell me about the API.", "from": [0, 0, 7, -1], "tip": "Say what it served."},
                               {"question": "Why us?", "from": [], "tip": "Say you love it."}])
    res = prep(client, user, job)
    assert res.status_code == 200
    made = res.json()["prep"]
    assert made["questions"][0]["lines"] == [{"title": "Intern", "organization": "Acme", "text": "Built an API with Python", "sent": False}]
    assert made["questions"][1] == {"question": "Why us?", "lines": [], "tip": None}
    assert made["resume"] is None
    assert client.get(f"/job-postings/{job.public_id}", headers=auth(user)).json()["prep"] == made
    assert "prep" not in client.get("/job-postings", headers=auth(user)).json()[0]
    assert "SECRET NOTE" not in str(fake_ai.call_args)
    call = db.scalar(select(AiCall).where(AiCall.user_id == user.id, AiCall.purpose == "prep"))
    assert (call.status, call.entity_id) == ("ok", job.id)


def test_a_tip_with_something_they_never_wrote_is_dropped(client, db, fake_ai):
    user = make_user(db)
    job = make_job(db, user)
    experience(db, user, "Intern", "Built an API with Python")
    missing(db, user, job, "Kafka")
    missing(db, user, job, "Redis")
    missing(db, user, job, "Python", status="shown")
    answer(fake_ai, questions=[{"question": "Scale?", "from": [0], "tip": "Say it served 9000 people."},
                               {"question": "Cloud?", "from": [0], "tip": "Mention you ran it on Kubernetes."}],
           gaps=[{"i": 0, "near": 0}, {"i": 1, "near": 9}, {"i": 9, "near": 0}])
    made = prep(client, user, job).json()["prep"]
    assert [q["tip"] for q in made["questions"]] == [None, None]
    assert [(g["requirement"], g["line"] and g["line"]["text"]) for g in made["gaps"]] == [("Kafka", "Built an API with Python"), ("Redis", None)]


def test_the_resume_that_was_sent_comes_first(client, db, fake_ai):
    user = make_user(db)
    template = Template(slug=new_slug(), name="zz", tags=[], tex_source="%")
    db.add(template)
    db.flush()
    resume = make_resume(db, user, template)
    resume.content = resume.content | {"entries": [entry("Intern", "Built an API with Python") | {"type": "professional"}]}
    today = datetime.now(UTC).date()
    job = make_job(db, user, applied_on=today, stage_on=today, stage="applied", sent_resume_id=resume.id)
    experience(db, user, "Intern", "Built an API with Python", "Wrote the docs")
    answer(fake_ai, questions=[{"question": "Q?", "from": [0, 1, 2], "tip": ""}])
    made = prep(client, user, job).json()["prep"]
    assert [(line["text"], line["sent"]) for line in made["questions"][0]["lines"]] == [("Built an API with Python", True), ("Wrote the docs", False)]
    assert made["resume"] == {"public_id": resume.public_id, "version": resume.version}


@pytest.mark.parametrize("text", ["not json", '{"questions": [], "gaps": [], "ask": []}'])
def test_a_failed_one_leaves_the_old_sheet(client, db, fake_ai, text):
    user = make_user(db)
    job = make_job(db, user)
    experience(db, user, "Intern", "Built an API")
    answer(fake_ai)
    made = prep(client, user, job).json()["prep"]
    fake_ai.return_value.text = text
    res = prep(client, user, job)
    assert (res.status_code, res.json()["detail"]) == (502, "prep_failed")
    assert client.get(f"/job-postings/{job.public_id}", headers=auth(user)).json()["prep"] == made


def test_whose_and_from_what(client, db, fake_ai):
    owner, other = make_user(db), make_user(db)
    job = make_job(db, owner)
    assert prep(client, owner, job).json()["detail"] == "no_experiences"
    assert prep(client, other, job).status_code == 404
    fake_ai.assert_not_called()
