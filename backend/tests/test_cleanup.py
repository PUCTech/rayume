"""What cleanup deletes and what it leaves. Needs Postgres."""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from sqlalchemy import func, inspect, select

from backend import cleanup, dispatcher
from backend.config import settings
from backend.models import (AiCall, ChatMessage, Event, Experience, JobPosting, Log, OAuthClient, OAuthCode, PasskeyChallenge, PasswordResetToken, RateLimit,
                            RefreshToken, Resume, ResumeRender, SignInCode, Template, User, UserSession)
from backend.storage import get_storage, render_key
from test_auth import EMAIL, client, db, register  # noqa: F401 (fixtures)
from test_renders import make_resume, make_user, new_slug


def test_only_what_is_past_its_time_goes(client, db):  # noqa: F811
    register(client)
    user = db.scalar(select(User).where(User.email == EMAIL))
    now, user_id = datetime.now(timezone.utc), user.id
    app = OAuthClient(client_id=f"zz-{uuid4()}", name="zz", redirect_uris=[])
    db.add(app)
    db.flush()

    def rows(age):
        """One of each, `age` past the moment its rule counts from."""
        then, mark = now - age, uuid4().hex
        ended = {"ended_at": now - timedelta(days=9), "end_reason": "logout"}
        return [
            Log(user_id=user.id, level="info", event="zz", created_at=then - timedelta(days=90)),
            RefreshToken(user_id=user.id, family_id=uuid4(), token_hash=mark, expires_at=then),
            UserSession(user_id=user.id, secret_hash=mark, rotated_at=now, last_seen_at=now, client="web", expires_at=then, **ended),
            PasswordResetToken(user_id=user.id, token_hash=mark, expires_at=then - timedelta(days=1)),
            SignInCode(user_id=user.id, code_hash=mark, expires_at=then - timedelta(days=1)),
            PasskeyChallenge(challenge=mark.encode(), expires_at=then),
            OAuthCode(code_hash=mark, client_id=app.id, user_id=user.id, redirect_uri="x", code_challenge="x", expires_at=then - timedelta(days=1)),
            Event(user_id=user.id, name="visit", source="web", props={}, created_at=then - timedelta(days=761)),
            RateLimit(key=mark, count=1, window_start=then - timedelta(days=2)),
        ]

    old, young = rows(timedelta(minutes=5)), rows(timedelta(minutes=-5))
    calls = [AiCall(user_id=user.id, purpose="chat", model="zz", status="ok", entity_id=uuid4(), cost_usd=1,
                    started_at=now - timedelta(days=days)) for days in (91, 89)]
    db.add_all([*old, *young, *calls])
    db.flush()
    keys = [(type(row), inspect(row).identity) for row in old + young + calls]
    cleanup.clean(db)
    db.expunge_all()
    left = [db.get(model, key) for model, key in keys]
    assert [row is not None for row in left] == [False] * 9 + [True] * 11
    calls = left[-2:]
    # the call's cost stays, whose it was goes
    assert (calls[0].user_id, calls[0].entity_id, calls[0].cost_usd) == (None, None, 1)
    assert calls[1].user_id == user_id


@pytest.fixture
def files(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "r2_bucket", "")
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path)
    return get_storage()


def full(db, files):
    """An account with one of everything that has a file, and the files."""
    user, template = make_user(db), Template(slug=new_slug(), name="zz", tags=[], tex_source="%")
    db.add(template)
    db.flush()
    picture, logo = f"pictures/{uuid4().hex[:22]}.webp", f"logos/{uuid4().hex[:22]}.webp"
    user.picture_url = f"https://api.example.com/{picture}"  # whatever address the API had
    job = JobPosting(user_id=user.id, title="T", company="C", description="D", keywords=[], logo_url=f"https://api.example.com/{logo}")
    resume = make_resume(db, user, template, public_id=uuid4().hex[:12])
    db.add_all([job, Log(user_id=user.id, level="info", event="zz-erase"), Event(user_id=user.id, name="visit", source="web", props={}),
                Experience(user_id=user.id, type="project", raw_text="", data={}, position=0)])
    render = ResumeRender(resume_id=resume.id, template_id=template.id, kind="pdf", content_hash="zz")
    db.add(render)
    db.flush()
    keys = [render_key(render.id), picture, logo]
    for key in keys:
        files.put(key, b"zz")
    return user, resume, keys


def test_a_deleted_resume_goes_for_good_after_30_days_with_its_pdfs(db, files):  # noqa: F811
    now = datetime.now(timezone.utc)
    (_, old, old_keys), (_, young, young_keys) = full(db, files), full(db, files)
    old.document.deleted_at, young.document.deleted_at = now - timedelta(days=30, minutes=5), now - timedelta(days=29)
    db.flush()
    ids = old.id, young.id
    assert cleanup.clean(db)["resume_documents"] == 1
    db.expunge_all()
    assert [db.get(Resume, id) is None for id in ids] == [True, False]
    # the resume's PDF went; the job's logo and the person's picture are still theirs
    assert [files.get(key) is None for key in old_keys + young_keys] == [True, False, False, False, False, False]


def test_the_version_sent_to_a_job_outlives_its_deleted_resume(db, files):  # noqa: F811
    now = datetime.now(timezone.utc)
    user, sent, [pdf, *_] = full(db, files)
    edited = make_resume(db, user, db.get(Template, sent.template_id), version=2, public_id=sent.public_id)
    job = db.scalar(select(JobPosting).where(JobPosting.user_id == user.id))
    job.applied_on, job.sent_resume_id = now.date(), sent.id
    said = ChatMessage(user_id=user.id, resume_id=sent.id, role="user", text="zz")
    db.add(said)
    sent.document.deleted_at = now - timedelta(days=31)
    db.flush()
    ids, job_id, said_id = (sent.id, edited.id), job.id, said.id
    assert cleanup.clean(db)["resume_documents"] == 0
    db.expunge_all()
    assert [db.get(Resume, id) is None for id in ids] == [False, True]
    assert db.get(JobPosting, job_id).sent_resume_id == ids[0] and files.get(pdf)
    assert db.get(ChatMessage, said_id) is None
    # once no job holds it, it goes like the rest
    db.delete(db.get(JobPosting, job_id))
    db.flush()
    assert cleanup.clean(db)["resume_documents"] == 1
    db.expunge_all()
    assert db.get(Resume, ids[0]) is None and files.get(pdf) is None


def test_a_deleted_account_is_erased_when_its_time_is_up(db, files):  # noqa: F811
    now = datetime.now(timezone.utc)
    (gone, resume, keys), (waiting, *_), (closed, *_) = full(db, files), full(db, files), full(db, files)
    gone.disabled_at = waiting.disabled_at = closed.disabled_at = now - timedelta(days=60)
    gone.erase_after, waiting.erase_after = now - timedelta(minutes=5), now + timedelta(days=1)  # closed: null, it stays
    db.flush()
    id, ids, resume_id = gone.id, [gone.id, waiting.id, closed.id], resume.id
    owners = select(func.count()).select_from(Log).where(Log.event == "zz-erase", Log.user_id.is_(None))
    unowned = db.scalar(owners)
    assert cleanup.clean(db)["users"] == 1
    db.expunge_all()
    assert [db.get(User, i) is None for i in ids] == [True, False, False]
    assert db.get(Resume, resume_id) is None and [files.get(key) for key in keys] == [None] * 3
    assert db.scalar(select(func.count()).select_from(JobPosting).where(JobPosting.user_id == id)) == 0
    assert db.scalar(owners) == unowned + 1  # the log line stays until its 90 days, nobody's


def test_a_file_that_cannot_be_deleted_keeps_the_account_for_the_next_run(db, files, monkeypatch):  # noqa: F811
    user, *_ = full(db, files)
    user.disabled_at = user.erase_after = datetime.now(timezone.utc) - timedelta(days=1)
    db.flush()
    id = user.id

    def down(*_):
        raise OSError("storage is down")
    with monkeypatch.context() as patch:
        patch.setattr(type(files), "delete", down)
        with pytest.raises(OSError):
            cleanup.clean(db)
    assert db.get(User, id) is not None
    assert cleanup.clean(db)["users"] == 1


def test_the_dispatcher_cleans_once_a_day_and_survives_a_failure(monkeypatch):
    from sqlalchemy.exc import OperationalError
    ran = []

    def fail():
        ran.append(1)
        raise OperationalError("x", {}, Exception("down"))

    monkeypatch.setattr(cleanup, "main", fail)
    last = dispatcher.clean_daily(float("-inf"), 1000)
    assert last == 1000 and len(ran) == 1
    assert dispatcher.clean_daily(last, 1000 + 3600) == 1000 and len(ran) == 1
    assert dispatcher.clean_daily(last, 1000 + 86400) == 87400 and len(ran) == 2
