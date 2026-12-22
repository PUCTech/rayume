from datetime import datetime, timedelta, timezone

import httpx
import pytest
from sqlalchemy import func, select

from backend import backfill_skills
from backend.config import settings
from backend.models import Experience, ExperienceType, JobPosting, JobSkill, UserSkill
from backend.routers import skills as route
from conftest import DECISION, asks, calls
from test_renders import auth, client, db, make_user, world

JOB = {"title": "Engineer", "company": "Acme", "description": "Build things"}


@pytest.fixture
def user(db):
    user = make_user(db)
    db.add(Experience(user_id=user.id, type=ExperienceType.professional, raw_text="", position=0, updated_at=func.now() - timedelta(hours=1),
                      data={"title": "Intern", "organization": "Acme", "bullets": ["Built an API"], "hard_skills": [], "soft_skills": []}))
    db.flush()
    return user


def says(*yes):
    """Decisions that find only the skills whose question names one of `yes`."""
    def answer(*, questions, **_):
        return DECISION if "score" in questions else {k: {"noul": 0.9 if any(y in q["instructions"] for y in yes) else 0.1} for k, q in questions.items()}
    return answer


def save(client, user, fake_ai, *labels, **over):
    fake_ai.return_value.text = asks(*labels, **over)
    res = client.post("/job-postings", json=JOB, headers=auth(user))
    assert res.status_code == 201, res.text
    return res.json()


def touch(db, user):
    """An edit to the Master Resume, after everything checked so far."""
    db.scalar(select(Experience).where(Experience.user_id == user.id)).updated_at = func.clock_timestamp()
    db.flush()


def listed(client, user):
    return {s["names"]["en"]: s for s in client.get("/skills", headers=auth(user)).json()}


def test_one_skill_under_two_names_is_checked_once(client, db, user, fake_ai, fake_decide):
    fake_decide.side_effect = says("Computer Science")
    first = save(client, user, fake_ai, "Ciência da Computação", key="computer-science", kind="field", en="Computer Science", pt="Ciência da Computação")
    assert first["keywords"] == ["Ciência da Computação"] and first["fit"]["met"] == ["Ciência da Computação"]
    fake_decide.reset_mock()
    # another key from the model, the same name: the same skill, already checked, so only the score is asked for
    second = save(client, user, fake_ai, "computer science", key="cs-degree", kind="field")
    assert second["fit"]["met"] == ["computer science"] and fake_decide.call_count == 1
    [skill] = listed(client, user).values()
    assert (skill["jobs"], skill["status"], skill["names"]["pt-BR"]) == (2, "shown", "Ciência da Computação")
    # the model is told which keys exist
    assert "computer-science" in fake_ai.call_args.kwargs["contents"]


def test_a_skill_found_later_lights_up_on_every_job(client, db, user, fake_ai, fake_decide):
    fake_decide.side_effect = says()
    first = save(client, user, fake_ai, "Docker", "Kafka")
    assert first["fit"]["met"] == []
    touch(db, user)
    fake_decide.side_effect = says("Docker", "docker")
    save(client, user, fake_ai, "docker")
    assert client.get(f"/job-postings/{first['public_id']}", headers=auth(user)).json()["fit"]["met"] == ["Docker"]


def test_check_asks_only_what_the_chat_would_and_only_when_the_resume_changed(client, db, user, fake_ai, fake_decide):
    fake_decide.side_effect = says("React")
    for _ in range(2):
        save(client, user, fake_ai, "Docker", "React")
        save(client, user, fake_ai, "Teamwork", kind="trait")
    save(client, user, fake_ai, "Go")  # one job's business
    fake_decide.reset_mock()
    assert client.post("/skills/check", headers=auth(user)).json() == client.get("/skills", headers=auth(user)).json()
    assert fake_decide.call_count == 0 and not calls(db, user, "skills")  # nothing changed since

    touch(db, user)
    assert all(s["stale"] for s in listed(client, user).values())
    fake_decide.side_effect = says("Docker", "docker")
    after = {s["names"]["en"]: s for s in client.post("/skills/check", headers=auth(user)).json()}
    asked = " ".join(q["instructions"] for q in fake_decide.call_args.kwargs["questions"].values())
    assert "Docker" in asked and "React" in asked and "Teamwork" not in asked and '"Go' not in asked
    assert (after["Docker"]["status"], after["React"]["status"], after["Docker"]["stale"], after["Go"]["stale"]) == ("shown", "missing", False, True)
    [call] = calls(db, user, "skills")
    assert (call.status, call.model) == ("ok", settings.decision_model)


def test_a_failed_check_changes_nothing_and_a_day_has_a_limit(client, db, user, fake_ai, fake_decide, monkeypatch):
    for _ in range(2):
        save(client, user, fake_ai, "Docker")
    touch(db, user)
    before = client.get("/skills", headers=auth(user)).json()
    fake_decide.side_effect = httpx.ReadTimeout("upstream")
    res = client.post("/skills/check", headers=auth(user))
    assert res.status_code == 502 and res.json()["detail"] == "skills_check_failed"
    assert client.get("/skills", headers=auth(user)).json() == before
    monkeypatch.setattr(route, "CHECKS_PER_DAY", 1)
    assert client.post("/skills/check", headers=auth(user)).status_code == 429


def test_many_skills_are_asked_in_parts(client, db, user, fake_ai, fake_decide):
    names = [f"tool-{i}" for i in range(25)], [f"tool-{i}" for i in range(20, 45)]
    for part in (*names, *names):
        save(client, user, fake_ai, *part)
    touch(db, user)
    fake_decide.reset_mock()
    after = client.post("/skills/check", headers=auth(user)).json()
    assert [len(c.kwargs["questions"]) for c in fake_decide.call_args_list] == [30, 15]
    assert len(after) == 45 and all(s["status"] == "shown" and not s["stale"] for s in after)


def test_not_yet_is_kept_on_the_account_and_can_be_undone(client, db, user, fake_ai):
    save(client, user, fake_ai, "Docker")
    id = listed(client, user)["Docker"]["public_id"]
    assert client.patch(f"/skills/{id}", json={"hidden": True}, headers=auth(user)).json()["hidden"] is True
    save(client, user, fake_ai, "Docker")  # another job asking for it doesn't bring the question back
    assert listed(client, user)["Docker"]["hidden"] is True
    assert client.patch(f"/skills/{id}", json={"hidden": False}, headers=auth(user)).json()["hidden"] is False
    assert client.patch(f"/skills/{id}", json={"hidden": True}, headers=auth(make_user(db))).status_code == 404
    assert client.patch(f"/skills/{id}", json={"status": "shown"}, headers=auth(user)).status_code == 422
    assert client.get("/skills").status_code == 401


def test_only_the_current_search_counts(client, db, user, fake_ai):
    old = save(client, user, fake_ai, "Docker")
    db.scalar(select(JobPosting).where(JobPosting.public_id == old["public_id"])).created_at = datetime.now(timezone.utc) - timedelta(days=90)
    db.flush()
    save(client, user, fake_ai, "Docker", "Go")
    until = (datetime.now(timezone.utc) - timedelta(days=60)).isoformat()
    assert listed(client, user)["Docker"]["jobs"] == 2
    client.patch("/me", json={"preferences": {"past_jobs_until": until}}, headers=auth(user))
    assert {k: s["jobs"] for k, s in listed(client, user).items()} == {"Docker": 1, "Go": 1}


def test_a_new_description_replaces_the_skills_and_a_deleted_job_takes_its_own(client, db, user, fake_ai):
    job = save(client, user, fake_ai, "Docker", "Go")
    fake_ai.return_value.text = asks("Go", "Rust")
    path = f"/job-postings/{job['public_id']}"
    res = client.patch(path, json={"description": "Other"}, headers=auth(user)).json()
    assert res["keywords"] == ["Go", "Rust"] and set(listed(client, user)) == {"Go", "Rust"}
    assert client.delete(path, headers=auth(user)).status_code == 204
    assert client.get("/skills", headers=auth(user)).json() == []
    assert db.scalar(select(func.count()).select_from(UserSkill).where(UserSkill.user_id == user.id)) == 3  # what was learned stays


def test_rescore_checks_only_what_is_stale(client, db, user, fake_ai, fake_decide):
    job = save(client, user, fake_ai, "Docker")
    path = f"/job-postings/{job['public_id']}/fit"
    fake_decide.reset_mock()
    client.post(path, headers=auth(user))
    assert fake_decide.call_count == 1  # the score
    touch(db, user)
    fake_decide.side_effect = says()
    assert client.post(path, headers=auth(user)).json()["fit"]["met"] == []


def test_c_and_its_cousins_stay_apart(client, db, user, fake_ai):
    assert len(save(client, user, fake_ai, "C", "C++", "C#", ".NET")["keywords"]) == 4
    assert len(listed(client, user)) == 4


def test_backfill_gives_old_jobs_their_skills_once(client, db, user, fake_ai, monkeypatch):
    job = JobPosting(user_id=user.id, keywords=["Docker"], fit=None, **JOB)
    db.add(job)
    db.flush()
    mine = select(JobSkill.label).where(JobSkill.job_posting_id == job.id)
    fake_ai.side_effect = httpx.ReadTimeout("upstream")
    backfill_skills.backfill(db)
    assert db.scalars(mine).all() == [] and job.keywords == ["Docker"]
    fake_ai.side_effect = None
    fake_ai.return_value.text = asks("Docker", "Go")
    done, failed = backfill_skills.backfill(db)
    assert done >= 1 and failed == 0 and db.scalars(mine).all() == ["Docker", "Go"]
    assert backfill_skills.backfill(db) == (0, 0)


def test_a_change_to_the_profiles_skills_makes_the_answers_stale(client, db, user, fake_ai, fake_decide):
    fake_decide.side_effect = says()
    save(client, user, fake_ai, "SQL")
    row = db.scalar(select(UserSkill).where(UserSkill.user_id == user.id))
    assert row.status == "missing"
    client.patch("/me", json={"phone": "+55 11 98888-1234"}, headers=auth(user))
    db.refresh(row)
    assert row.status == "missing"
    client.patch("/me", json={"skills": ["SQL"]}, headers=auth(user))
    db.refresh(row)
    assert (row.status, row.checked_at) == ("unknown", None)
