import logging
import re
from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy import inspect

from backend import ics
from backend.models import CalendarEvent, JobPosting, User
from backend.routers.calendar import FEED, HideFeedSecret
from test_renders import auth, client, db, make_user

TODAY = datetime.now(UTC).date()


def make_job(db, user, **over):
    job = JobPosting(user_id=user.id, **{"title": "Backend Engineer", "company": "Acme", "description": "Python", "keywords": []} | over)
    db.add(job)
    db.flush()
    return job


def applied(db, user, days, **over):
    day = TODAY - timedelta(days=days)
    return make_job(db, user, applied_on=day, stage_on=day, **{"stage": "applied"} | over)


def add(client, user, job, **body):
    return client.post("/calendar/events", headers=auth(user), json={"job_posting_id": job.public_id, "kind": "interview"} | body)


def feed_path(client, user):
    url = client.put("/calendar/feed", headers=auth(user)).json()["url"]
    return url[url.index(FEED):]


def test_a_time_is_a_moment_and_a_day_is_a_day(client, db):
    user = make_user(db)
    job = make_job(db, user)
    timed = add(client, user, job, starts_at="2027-01-01T22:30:00-03:00", minutes=45, place="https://meet.example.com/x", note="Ask about the team")
    assert timed.status_code == 201
    assert datetime.fromisoformat(timed.json()["starts_at"]) == datetime(2027, 1, 2, 1, 30, tzinfo=UTC)
    assert timed.json() | {"job_posting_id": job.public_id, "day": None, "minutes": 45, "note": "Ask about the team"} == timed.json()
    assert not {"id", "user_id", "job"} & timed.json().keys()
    whole = add(client, user, job, kind="deadline", day="2027-01-02").json()
    assert (whole["day"], whole["starts_at"]) == ("2027-01-02", None)

    body = client.get("/calendar", headers=auth(user)).json()
    assert [e["public_id"] for e in body["events"]] == [whole["public_id"], timed.json()["public_id"]]
    assert body["feed"] is False

    text = client.get(f"/calendar/events/{timed.json()['public_id']}/ics", headers=auth(user)).text
    assert "DTSTART:20270102T013000Z\r\nDTEND:20270102T021500Z\r\n" in text and "Ask about" not in text
    text = client.get(f"/calendar/events/{whole['public_id']}/ics", headers=auth(user)).text
    assert "DTSTART;VALUE=DATE:20270102\r\nDTEND;VALUE=DATE:20270103\r\n" in text


@pytest.mark.parametrize("body", [
    {}, {"day": "2027-01-02", "starts_at": "2027-01-02T10:00:00Z"}, {"day": "2027-01-02", "minutes": 30},
    {"starts_at": "2027-01-02T10:00:00"},  # no offset: which moment?
    {"starts_at": "0001-01-01T00:00:00+14:00"}, {"day": "2027-01-02", "kind": "party"}, {"day": "2027-01-02", "note": "x" * 2001},
])
def test_what_an_event_refuses(client, db, body):
    user = make_user(db)
    assert add(client, user, make_job(db, user), **body).status_code == 422


def test_edit_and_delete(client, db):
    user = make_user(db)
    event = add(client, user, make_job(db, user), starts_at="2027-01-02T10:00:00Z", minutes=30, note="Bring the laptop").json()
    path = f"/calendar/events/{event['public_id']}"
    edit = lambda body: client.patch(path, headers=auth(user), json=body)
    whole = edit({"day": "2027-01-03"}).json()
    assert (whole["day"], whole["starts_at"], whole["minutes"], whole["note"]) == ("2027-01-03", None, None, "Bring the laptop")
    assert edit({"minutes": 30}).status_code == 422
    assert edit({"day": None}).status_code == 422
    timed = edit({"starts_at": "2027-01-03T10:00:00+02:00", "note": None}).json()
    assert (timed["day"], timed["note"]) == (None, None)
    assert client.delete(path, headers=auth(user)).status_code == 204
    assert client.delete(path, headers=auth(user)).status_code == 404


def test_someone_elses_is_a_404(client, db):
    owner, other = make_user(db), make_user(db)
    job = make_job(db, owner)
    path = f"/calendar/events/{add(client, owner, job, day='2027-01-02').json()['public_id']}"
    assert add(client, other, job, day="2027-01-02").status_code == 404
    assert client.patch(path, headers=auth(other), json={"note": "x"}).status_code == 404
    assert client.get(path + "/ics", headers=auth(other)).status_code == 404
    assert client.delete(path, headers=auth(other)).status_code == 404
    assert client.delete(f"/calendar/follow-ups/{job.public_id}", headers=auth(other)).status_code == 404
    assert client.get("/calendar", headers=auth(other)).json()["events"] == []
    assert client.get("/calendar").status_code == 401


def test_events_go_with_their_job(client, db):
    user = make_user(db)
    job = make_job(db, user)
    add(client, user, job, day="2027-01-02")
    assert client.delete(f"/job-postings/{job.public_id}", headers=auth(user)).status_code == 204
    assert client.get("/calendar", headers=auth(user)).json()["events"] == []


def test_follow_up_after_a_quiet_week(client, db):
    user = make_user(db)
    quiet, answered = applied(db, user, 8), applied(db, user, 9)
    before = applied(db, user, 10)  # an event from before applying isn't news
    applied(db, user, 6)  # too soon
    applied(db, user, 31)  # too late
    applied(db, user, 8, stage="rejected")
    applied(db, make_user(db), 8)
    add(client, user, answered, day=str(TODAY))
    add(client, user, before, kind="deadline", day=str(TODAY - timedelta(days=12)))
    ups = lambda: client.get("/calendar", headers=auth(user)).json()["follow_ups"]
    assert ups() == [quiet.public_id, before.public_id]
    assert client.delete(f"/calendar/follow-ups/{quiet.public_id}", headers=auth(user)).status_code == 204
    assert ups() == [before.public_id]
    user.preferences = {"past_jobs_until": (datetime.now(UTC) + timedelta(days=1)).isoformat()}
    db.flush()
    assert ups() == []


def test_the_feed_address(client, db):
    user = make_user(db)
    add(client, user, make_job(db, user), day="2027-01-02", note="They asked about salary")
    add(client, make_user(db), make_job(db, user), day="2027-01-02")
    first = feed_path(client, user)
    token = first.removeprefix(FEED).removesuffix(".ics")
    assert token not in repr({c.key: getattr(user, c.key) for c in inspect(User).columns})
    assert client.get("/calendar", headers=auth(user)).json()["feed"] is True

    got = client.get(first)  # no Authorization: calendars can't send one
    assert got.status_code == 200 and got.headers["content-type"].startswith("text/calendar")
    assert got.headers["cache-control"] == "private, no-store"
    assert got.text.count("BEGIN:VEVENT") == 1 and "salary" not in got.text and user.email not in got.text

    second = feed_path(client, user)  # a new one replaces it
    assert client.get(first).status_code == 404 and client.get(second).status_code == 200
    assert client.get(FEED + "x" * 43 + ".ics").status_code == 404
    assert client.get(f"{FEED}{user.calendar_feed_hash}.ics").status_code == 404  # what's stored opens nothing

    user.disabled_at = datetime.now(UTC)
    db.flush()
    assert client.get(second).status_code == 404
    user.disabled_at = None
    db.flush()
    assert client.delete("/calendar/feed", headers=auth(user)).status_code == 204
    assert client.get(second).status_code == 404
    assert client.get("/calendar", headers=auth(user)).json()["feed"] is False


def test_the_address_stays_out_of_the_access_log():
    record = logging.LogRecord("uvicorn.access", logging.INFO, "", 0, '%s - "%s %s HTTP/%s" %d', ("1.2.3.4", "GET", FEED + "secret.ics", "1.1", 200), None)
    assert HideFeedSecret().filter(record) and "secret" not in record.getMessage()
    assert any(isinstance(f, HideFeedSecret) for f in logging.getLogger("uvicorn.access").filters)


def test_a_title_cannot_write_its_own_lines():
    evil = "Dev\r\nEND:VEVENT\nBEGIN:VEVENT\u2028ATTENDEE:x\x07; a, b \\ " + "ção" * 40
    job = JobPosting(title=evil, company="A,B;C")
    event = CalendarEvent(public_id="abc", job=job, kind="interview", day=date(2027, 1, 2), place="Rua A, 10\nSala 2", updated_at=datetime(2026, 12, 1, tzinfo=UTC))
    text = ics.calendar([event], "pt-BR")
    rows = text.split("\r\n")
    assert all(len(r.encode()) <= 75 for r in rows) and not re.search(r"(?<!\r)\n|\r(?!\n)", text)
    whole = text.replace("\r\n ", "")
    assert whole.count("\r\nBEGIN:VEVENT\r\n") == 1 and "\r\nATTENDEE" not in whole
    assert "SUMMARY:Entrevista: A\\,B\\;C\\, Dev\\nEND:VEVENT\\nBEGIN:VEVENT\\nATTENDEE:x\\; a\\, b \\\\ " + "ção" * 40 in whole
    assert "LOCATION:Rua A\\, 10\\nSala 2\r\n" in whole
