"""The reminder emails: who gets one, when, and what's in it. Resend is faked."""

from datetime import UTC, datetime, timedelta

import httpx
import pytest

from backend import mail, reminders
from backend.models import CalendarEvent, Payment
from backend.routers import calendar
from test_calendar import make_job
from test_renders import auth, client, db, make_user  # noqa: F401 (fixtures)

NOW = datetime.now(UTC)
# follow_ups reads the real clock, so the fixture sets it to this Monday
MONDAY = (NOW + timedelta(days=-NOW.weekday() % 7)).replace(hour=12, minute=5)  # 9:05 in São Paulo


class Sent(list):
    status = 200


@pytest.fixture
def resend(monkeypatch):
    sent = Sent()
    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.settings, "frontend_url", "https://rayume.com")
    monkeypatch.setattr(mail.httpx, "post", lambda url, **kw: sent.append(kw) or httpx.Response(sent.status, request=httpx.Request("POST", url)))
    monkeypatch.setattr(calendar, "datetime", type("Clock", (datetime,), {"now": classmethod(lambda cls, tz=None: MONDAY)}))
    return sent


def subscriber(db, **over):
    user = make_user(db)
    user.email_verified_at = MONDAY
    for field, value in over.items():
        setattr(user, field, value)
    db.add(Payment(user_id=user.id, plan="plus", months=1, amount=2490, status="paid", paid_at=NOW - timedelta(days=1)))
    db.flush()
    return user


def quiet(db, user, days=8, **over):
    day = MONDAY.date() - timedelta(days=days)
    return make_job(db, user, stage="applied", applied_on=day, stage_on=day, **over)


def event(db, user, job, kind, **when):
    db.add(CalendarEvent(user_id=user.id, job_posting_id=job.id, kind=kind, **when))
    db.flush()


def test_a_quiet_job_is_emailed_once_and_only_on_its_days(db, resend):
    user = subscriber(db, language="pt-BR")
    job = quiet(db, user, company="Nubank & Cia\nBcc: x", title="Dev <b>Júnior</b>")
    assert reminders.run(db, MONDAY + timedelta(days=1)) == 0  # Tuesday
    assert reminders.run(db, MONDAY.replace(hour=11)) == 0  # 8:05
    assert reminders.run(db, MONDAY) == 1
    message = resend[0]["json"]
    assert message["to"] == [user.email]
    assert message["subject"] == "Hora de cobrar resposta: Nubank & Cia Bcc: x"
    assert "há 8 dias" in message["html"] and "Dev &lt;b&gt;" in message["html"] and "{{" not in message["html"]
    assert f"https://rayume.com/jobs?job={job.public_id}&lang=pt-br" in message["text"]
    assert f"https://rayume.com/unsubscribe?lang=pt-br#token={user.unsubscribe_token}" in message["text"]
    assert message["headers"]["List-Unsubscribe"].endswith(f"/reminders/unsubscribe/{user.unsubscribe_token}>")
    assert reminders.run(db, MONDAY) == 0
    assert reminders.run(db, MONDAY + timedelta(days=3)) == 0  # Thursday: already named


def test_dates_come_on_their_morning_in_one_email(db, resend):
    user = subscriber(db)
    tuesday = MONDAY + timedelta(days=1)
    event(db, user, make_job(db, user, company="iFood"), "interview", starts_at=(tuesday + timedelta(days=1)).replace(hour=17, minute=0))
    event(db, user, make_job(db, user, company="Stone"), "deadline", day=tuesday.date())
    event(db, user, make_job(db, user, company="Later"), "deadline", day=tuesday.date() + timedelta(days=1))
    event(db, user, make_job(db, user, company="Today"), "interview", day=tuesday.date())
    assert reminders.run(db, tuesday) == 1
    text = resend[0]["json"]["text"]
    assert "Interview tomorrow: iFood\nBackend Engineer, 14:00 Brasília time" in text and "Due today: Stone" in text
    assert "Later" not in text and "Interview tomorrow: Today" not in text
    assert resend[0]["json"]["subject"].endswith(" and 1 more")


@pytest.mark.parametrize("over", [
    {"email_verified_at": None}, {"disabled_at": MONDAY}, {"preferences": {"reminder_emails": False}},
])
def test_who_gets_none(db, resend, over):
    quiet(db, subscriber(db, **over))
    assert reminders.run(db, MONDAY) == 0


def test_free_and_ended_plans_get_none(db, resend):
    free = make_user(db)
    free.email_verified_at = MONDAY
    quiet(db, free)
    ended = subscriber(db)
    quiet(db, ended)
    db.query(Payment).filter_by(user_id=ended.id).update({"paid_at": NOW - timedelta(days=40)})
    assert reminders.run(db, MONDAY) == 0


def test_a_failed_send_is_tried_again_with_the_same_key(db, resend, caplog):
    user = subscriber(db)
    job = quiet(db, user, company="Secret Co")
    resend.status = 500
    assert reminders.run(db, MONDAY) == 0
    assert user.reminded_on is None and job.follow_up_emailed_at is None and "Secret Co" not in caplog.text
    resend.status = 200
    assert reminders.run(db, MONDAY + timedelta(minutes=15)) == 1
    assert resend[0]["headers"]["Idempotency-Key"] == resend[1]["headers"]["Idempotency-Key"]


def test_unsubscribe_needs_only_the_link(client, db):
    user = make_user(db)
    user.unsubscribe_token, user.preferences = "zz-token", {"template": "classic"}
    db.flush()
    # what Gmail's own button posts
    assert client.post("/reminders/unsubscribe/zz-token", data={"List-Unsubscribe": "One-Click"}).status_code == 204
    me = client.get("/me", headers=auth(user)).json()
    assert me["preferences"]["reminder_emails"] is False and me["preferences"]["template"] == "classic"
    assert client.post("/reminders/unsubscribe/nope").status_code == 404
    on = client.patch("/me", headers=auth(user), json={"preferences": {"reminder_emails": True}})
    assert on.json()["preferences"]["reminder_emails"] is True
