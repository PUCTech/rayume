"""ai_calls.py: a call holds no connection while the model works, is recorded however it ends, and its limits hold.
Needs Postgres. These tests commit (another connection has to see the rows), so each user is deleted afterwards."""
import json
from datetime import datetime, timedelta, timezone

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from backend.ai_calls import ai_call
from backend.config import settings
from backend.db import engine
from backend.main import app
from backend.models import AiCall, Experience, ExperienceType, JobPosting, Log, Resume, Template, User
from conftest import asks, calls
from test_experiences import DATA
from test_job_postings import BODY
from test_renders import CONTENT, auth, make_user, new_slug


@pytest.fixture
def db():
    with Session(engine, expire_on_commit=False) as s:
        yield s


@pytest.fixture
def user(db):
    """With an entry, a job and a resume tailored to it."""
    user, template = make_user(db), Template(slug=new_slug(), name="Zz", tags=[], tex_source="% a")
    db.add(template)
    db.flush()
    user.entry = Experience(user_id=user.id, type=ExperienceType.professional, raw_text="Built it", position=0, data=DATA)
    user.job = JobPosting(user_id=user.id, title="Dev", company="Acme", description="Python", keywords=["Python"])
    db.add_all([user.entry, user.job])
    db.flush()
    user.resume = Resume(version=1, user_id=user.id, template_id=template.id, title="Zz", content=CONTENT, job_posting_id=user.job.id)
    db.add(user.resume)
    db.commit()
    user.template = template.slug
    yield user
    db.rollback()
    ids = user.id, template.id
    for query in (delete(AiCall).where(AiCall.user_id == ids[0]), delete(Log).where(Log.user_id == ids[0]),
                  delete(Resume).where(Resume.user_id == ids[0]),
                  delete(User).where(User.id == ids[0]), delete(Template).where(Template.id == ids[1])):
        db.execute(query)
    db.commit()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def during(fake_ai, fake_decide):
    """Run something while the model works: `during(fn)`. Returns what fn returned, per call."""
    def set_up(fn):
        seen = []
        out, decision = fake_ai.return_value, fake_decide.side_effect
        fake_ai.side_effect = lambda **kw: (seen.append(fn()), out)[1]
        fake_decide.side_effect = lambda **kw: (seen.append(fn()), decision(**kw))[1]
        return seen
    fake_ai.tokens = 5
    return set_up


ROUTES = [
    ("POST", "/experiences", lambda u: {"type": "professional", "raw_text": "Built it"}, DATA),
    ("POST", "/experiences/import", lambda u: {"text": "CV"}, {"experiences": [], "profile": {}}),
    ("POST", "/experiences/{entry}/refine", lambda u: None, DATA),
    ("POST", "/job-postings", lambda u: BODY, ["Python"]),
    ("PATCH", "/job-postings/{job}", lambda u: {"description": "Rust"}, ["Rust"]),
    ("POST", "/job-postings/{job}/fit", lambda u: None, None),
    ("POST", "/job-postings/fit", lambda u: BODY, None),
    ("POST", "/job-postings/skills", lambda u: BODY, json.loads(asks("Python"))),
    ("POST", "/resumes", lambda u: {"title": "T", "template": u.template, "job_posting_id": u.job.public_id}, None),
    ("POST", "/resumes/{resume}/regenerate", lambda u: None, None),
    ("POST", "/resumes/{resume}/changes", lambda u: {"message": "shorter"}, None),
    ("POST", "/chat", lambda u: {"message": "hi"}, {"reply": "Hello", "draft": None, "job": None, "title": None}),
]


@pytest.mark.parametrize("method, path, body, answer", ROUTES, ids=[f"{m} {p}" for m, p, *_ in ROUTES])
def test_no_connection_and_no_lock_while_the_model_works(client, db, user, fake_ai, during, method, path, body, answer):
    fake_ai.return_value.text = json.dumps(answer)
    before = engine.pool.checkedout()

    def look():
        held = engine.pool.checkedout() - before
        with engine.connect() as other:  # what a refresh or a saved chat needs: no wait for the user's row
            other.execute(text("SELECT 1 FROM users WHERE id = :id FOR UPDATE NOWAIT"), {"id": user.id})
        return held
    seen = during(look)
    url = path.format(entry=user.entry.public_id, job=user.job.public_id, resume=user.resume.public_id)
    res = client.request(method, url, json=body(user), headers=auth(user))
    assert seen and set(seen) == {0}, res.text
    made = calls(db, user)
    assert made and all(c.status != "running" and c.finished_at for c in made)


def test_an_edit_saved_during_a_refine_wins(client, db, user, fake_ai, during):
    fake_ai.return_value.text = json.dumps({**DATA, "title": "From the AI"})
    path = f"/experiences/{user.entry.public_id}"
    edit = {"data": {**DATA, "title": "From the user"}}
    during(lambda: client.patch(path, json=edit, headers=auth(user)).raise_for_status())
    res = client.post(f"{path}/refine", headers=auth(user))
    assert res.status_code == 409 and res.json() == {"detail": "experience_changed"}
    assert client.get(path, headers=auth(user)).json()["data"]["title"] == "From the user"
    assert calls(db, user)[0].status == "ok"  # it ran and cost money, saved or not


@pytest.mark.parametrize("delete_it, status, detail", [(False, 409, "version_conflict"), (True, 404, "resume_not_found")])
def test_a_resume_saved_or_deleted_during_a_change(client, db, user, monkeypatch, delete_it, status, detail):
    from backend import resume_tailor
    from backend.ai import Usage
    path = f"/resumes/{user.resume.public_id}"

    def tailor(*_):
        if delete_it:
            client.delete(path, headers=auth(user)).raise_for_status()
        else:
            client.post(f"{path}/versions", json={"base_version": 1, "content": CONTENT}, headers=auth(user)).raise_for_status()
        return CONTENT, Usage(), False, "Done"
    monkeypatch.setattr(resume_tailor, "tailor_resume", tailor)
    res = client.post(f"{path}/changes", json={"message": "shorter"}, headers=auth(user))
    assert res.status_code == status and res.json() == {"detail": detail}
    versions = db.scalars(select(Resume.version).where(Resume.public_id == user.resume.public_id)).all()
    assert sorted(versions) == ([1] if delete_it else [1, 2])


def test_one_call_at_a_time_and_a_dead_one_lets_go_after_two_minutes(client, db, user, fake_ai):
    fake_ai.return_value.text = json.dumps(DATA)
    now = datetime.now(timezone.utc)
    stuck = AiCall(user_id=user.id, purpose="tailor", model="zz", status="running", started_at=now - timedelta(seconds=100))
    db.add(stuck)
    db.commit()
    path = f"/experiences/{user.entry.public_id}/refine"
    res = client.post(path, headers=auth(user))
    assert res.status_code == 429 and res.json() == {"detail": "rate_limited"} and res.headers["Retry-After"] == "60"
    fake_ai.assert_not_called()
    stuck.started_at = now - timedelta(seconds=121)
    db.commit()
    assert client.post(path, headers=auth(user)).status_code == 200


@pytest.mark.parametrize("name", ["ai_calls_per_day", "ai_calls_per_day_total"])
def test_daily_limits_hold_even_without_rate_limits(client, db, user, fake_ai, fake_decide, monkeypatch, name):
    monkeypatch.setattr(settings, "rate_limits_enabled", False)
    monkeypatch.setattr(settings, name, 1)
    db.add(AiCall(user_id=user.id, purpose="chat", model="zz", status="ok", started_at=datetime.now(timezone.utc) - timedelta(hours=23)))
    db.commit()
    res = client.post(f"/experiences/{user.entry.public_id}/refine", headers=auth(user))
    assert res.status_code == 429 and res.json() == {"detail": "daily_limit"} and res.headers["Retry-After"] == "3600"
    # a preview only counts toward everyone's day
    assert client.post("/job-postings/fit", json=BODY, headers=auth(user)).status_code == (200 if name == "ai_calls_per_day" else 429)
    fake_ai.assert_not_called()


def test_a_failure_keeps_its_kind_and_never_its_text(db, user):
    response = httpx.Response(429, request=httpx.Request("POST", "https://x"), text="secret prompt")
    with pytest.raises(Exception, match="tailor_failed"):
        with ai_call(db, user, "tailor", "tailor_failed"):
            response.raise_for_status()
    with pytest.raises(KeyError):  # a bug of ours: recorded, not turned into a 502
        with ai_call(db, user, "tailor", "tailor_failed"):
            raise KeyError("secret")
    with ai_call(db, user, "fit", None):
        raise ValueError("secret")
    assert [(c.status, c.error) for c in calls(db, user)] == [
        ("failed", "HTTPStatusError 429"), ("failed", "KeyError"), ("failed", "ValueError")]
