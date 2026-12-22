"""What is recorded about how people use Rayume, for whom, and the views that count it. Needs Postgres."""

from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select, text

from backend import events
from backend.models import AiCall, Event, JobPosting, JobSkill, UserSkill
from conftest import asks
from test_chat import draft, says
from test_mcp import call, client, new_token  # noqa: F401 (fixtures)
from test_renders import auth, db, make_resume, make_user, world  # noqa: F401 (fixtures)

EXTENSION = {"Origin": "chrome-extension://zz"}


def agree(db, user):
    user.preferences = {"usage_events": True}
    db.flush()
    return user


def names(db, user):
    return [e.name for e in rows(db, user)]


def rows(db, user):
    return db.scalars(select(Event).where(Event.user_id == user.id).order_by(Event.created_at, Event.name)).all()


def use_everything(client, user, fake_ai, resume):
    """One of each thing that records something."""
    headers = auth(user)
    says(fake_ai, draft=draft())
    suggestion = client.post("/chat", json={"message": "a kafka consumer"}, headers=headers).json()["suggestion"]
    client.post("/events", json={"name": "suggestion.added", "suggestion": suggestion, "edited": True}, headers=headers)
    client.post("/events", json={"name": "suggestion.undone", "suggestion": suggestion}, headers=headers)
    fake_ai.return_value.text = asks("Python")
    job = client.post("/job-postings", json={"title": "Secret title", "company": "Secret co", "description": "Python"},
                      headers=headers | EXTENSION).json()
    client.patch(f"/job-postings/{job['public_id']}", json={"applied_on": datetime.now(timezone.utc).date().isoformat()}, headers=headers)
    client.post(f"/resumes/{resume.public_id}/duplicate", headers=headers)
    client.post("/events", json={"name": "resume.downloaded", "resume_id": resume.public_id}, headers=headers)
    client.patch("/me", json={"onboarded": True}, headers=headers)
    call(client, new_token(client, user)["token"], "list_jobs")
    return suggestion


def test_each_thing_done_leaves_one_event_without_what_was_written(client, db, world, fake_ai):  # noqa: F811
    user = agree(db, world.alice)
    suggestion = use_everything(client, user, fake_ai, world.resume)
    assert sorted(names(db, user)) == sorted([
        "suggestion.shown", "suggestion.added", "suggestion.undone", "job.saved", "job.stage_changed", "resume.created",
        "resume.downloaded", "onboarding.finished", "visit"])
    by = {e.name: e for e in rows(db, user)}
    assert by["suggestion.added"].props == {"suggestion": suggestion, "edited": True}
    # the answer is tied to the call that wrote the line
    chat = db.scalar(select(AiCall.id).where(AiCall.user_id == user.id, AiCall.purpose == "chat"))
    assert by["suggestion.shown"].ai_call_id == by["suggestion.added"].ai_call_id == chat
    assert by["job.stage_changed"].props == {"from": "saved", "to": "applied"}
    assert (by["job.saved"].source, by["resume.created"].source, by["visit"].source) == ("extension", "web", "mcp")
    listed = client.get("/events", headers=auth(user))
    assert len(listed.json()) == 9 and set(listed.json()[0]) == {"name", "source", "props", "created_at"}
    assert "Secret" not in listed.text and "kafka" not in listed.text.lower()


@pytest.mark.parametrize("preferences", [None, {}, {"template": "classic"}, {"usage_events": False}])
def test_nothing_is_recorded_without_a_yes(client, db, world, fake_ai, preferences):  # noqa: F811
    world.alice.preferences = preferences
    use_everything(client, world.alice, fake_ai, world.resume)
    assert rows(db, world.alice) == []


def test_switching_off_deletes_what_was_recorded(client, db, world):  # noqa: F811
    user, other = agree(db, world.alice), agree(db, world.bob)
    for u in (user, other):
        events.record(db, u, "visit")
    patch = lambda **p: client.patch("/me", json={"preferences": p}, headers=auth(user))  # noqa: E731
    patch(side_panel=True)
    assert names(db, user) == ["visit"]
    # in one request with something that records
    client.patch("/me", json={"preferences": {"usage_events": False}, "onboarded": True}, headers=auth(user))
    assert names(db, user) == [] and names(db, other) == ["visit"]
    patch(usage_events=True)
    events.visit(db, user)
    events.visit(db, user)
    assert names(db, user) == ["visit"]


def test_the_browser_reports_only_its_own(client, db, world, fake_ai):  # noqa: F811
    alice, bob = agree(db, world.alice), agree(db, world.bob)
    says(fake_ai, draft=draft())
    theirs = client.post("/chat", json={"message": "x"}, headers=auth(alice)).json()["suggestion"]
    post = lambda **body: client.post("/events", json=body, headers=auth(bob)).status_code  # noqa: E731
    assert post(name="suggestion.added", suggestion=theirs) == 204
    assert post(name="suggestion.added", suggestion="made-up") == 204
    assert post(name="resume.downloaded", resume_id=world.resume.public_id) == 204
    assert post(name="account.deleted") == 422
    assert post(name="resume.downloaded", resume_id="x", note="hi") == 422
    assert rows(db, bob) == []


def test_a_name_or_field_not_on_the_list_is_refused(db):  # noqa: F811
    user = agree(db, make_user(db))
    with pytest.raises(KeyError):
        events.record(db, user, "page.viewed")
    for props in ({"company": "Acme"}, {"count": "Acme"}, {"count": True}, {"how": "by hand"}):
        with pytest.raises(ValueError):
            events.record(db, user, "experience.added", **props)
    with pytest.raises(ValueError):
        events.record(db, user, "resume.created", template="a line someone wrote")


def zig(user, status):
    skill = UserSkill(user_id=user.id, key="zig", kind="tool", names={"en": "Zig", "pt-BR": "Zig"}, status=status, checked_at=datetime.now(timezone.utc))
    return JobSkill(skill=skill, label="Zig", position=0)


def test_the_views_count_only_who_agreed_and_name_nobody(client, db, world):  # noqa: F811
    db.execute(text("DELETE FROM events"))  # rolled back, like the next: the dev database has its own
    db.execute(text("UPDATE job_postings SET stage = 'applied' WHERE stage = 'offer'"))
    alice, bob = agree(db, world.alice), world.bob
    now = datetime.now(timezone.utc)
    for user in (alice, bob):
        user.created_at = now - timedelta(days=20)
        for days in (20, 12):
            db.add(Event(user_id=user.id, name="visit", source="web", props={}, created_at=now - timedelta(days=days)))
        db.add(JobPosting(user_id=user.id, title="T", company="C", description="D", keywords=["Zig"], applied_on=now.date(),
                          stage="offer", skills=[zig(user, "missing")]))
    db.flush()
    read = lambda view: db.execute(text(f"SELECT * FROM analytics.{view}")).mappings().all()  # noqa: E731
    mine = {alice.id, bob.id}
    assert {p["person"] for p in read("people")} & mine == {alice.id}
    week = [r for r in read("retention") if r["joined_week"] == next(p for p in read("people") if p["person"] == alice.id)["joined_week"]]
    assert [(r["week"], r["came_back"]) for r in week] == [(1, 1)]  # the 2nd week isn't over
    assert sum(r["offers"] for r in read("outcomes")) == 1
    assert "zig" not in [r["skill"] for r in read("demand")]  # one person: hidden
    for i in range(9):
        other = agree(db, make_user(db))
        db.add(JobPosting(user_id=other.id, title="T", company="C", description="D", keywords=["zig"], skills=[zig(other, "shown")]))
    db.flush()
    row = next(r for r in read("demand") if r["skill"] == "zig")
    assert (row["people"], row["people_missing_it"]) == (10, 1)
    read("activation"), read("ai_quality"), read("ai_cost")
    columns = set(db.scalars(text("SELECT column_name FROM information_schema.columns WHERE table_schema = 'analytics'")))
    assert not columns & {"name", "email", "username", "phone", "address", "title", "company", "content", "raw_text", "data", "target_role"}
