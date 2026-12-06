"""POST and GET /resumes/{public_id}/renders/{kind}: success and every documented error, against Postgres.

Each test runs in one transaction that is rolled back, so the dev database is left as it was.
"""

import secrets
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.config import settings
from backend.db import engine, get_db
from backend.main import app
from backend.models import RenderKind, RenderStatus, Resume, ResumeRender, Template, User
from backend.routers import renders
from backend.security import create_access_token

CONTENT = {"profile": {"name": "Zz Person", "email": "zz@example.com", "links": []}, "entries": []}
OTHER_CONTENT = {"profile": {"name": "Zz Other", "email": "zz@example.com", "links": []}, "entries": []}


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        app.dependency_overrides[get_db] = lambda: db
        yield db
        app.dependency_overrides.clear()
        trans.rollback()


@pytest.fixture
def client(db):
    return TestClient(app, raise_server_exceptions=True)


def new_slug():
    return "zz-" + secrets.token_hex(4)


def make_user(db):
    suffix = secrets.token_hex(4)
    user = User(name="Zz", email=f"zz-{suffix}@example.com", username=f"zz_{suffix}")
    db.add(user)
    db.flush()
    return user


def make_resume(db, user, template, version=1, content=CONTENT, public_id="zzresume00001"):
    resume = Resume(public_id=public_id, version=version, user_id=user.id, template_id=template.id,
                    title="Zz resume", content=content)
    db.add(resume)
    db.flush()
    return resume


def auth(user):
    return {"Authorization": f"Bearer {create_access_token(user.public_id)}"}


def post(client, user, path, **params):
    return client.post(f"/resumes/zzresume00001/renders/{path}", headers=auth(user), params=params)


def get(client, user, path, **params):
    return client.get(f"/resumes/zzresume00001/renders/{path}", headers=auth(user), params=params)


@pytest.fixture
def world(db):
    alice = make_user(db)
    bob = make_user(db)
    tpl = Template(slug=new_slug(), name="Zz A", tags=[], tex_source=r"\documentclass{article} % a")
    other = Template(slug=new_slug(), name="Zz B", tags=[], tex_source=r"\documentclass{article} % b")
    db.add_all([tpl, other])
    db.flush()
    resume = make_resume(db, alice, tpl)
    return SimpleNamespace(alice=alice, bob=bob, tpl=tpl, other=other, resume=resume)


def rows(db, resume):
    return db.scalars(select(ResumeRender).where(ResumeRender.resume_id == resume.id)).all()


def set_status(db, resume, status, error=None, file_url=None):
    row = db.scalars(select(ResumeRender).where(ResumeRender.resume_id == resume.id)).one()
    row.status = status
    row.error = error
    row.file_url = file_url
    db.flush()
    return row


# --- success --------------------------------------------------------------

def test_post_pdf_queues_and_returns_202(client, world):
    res = post(client, world.alice, "pdf")
    assert res.status_code == 202
    body = res.json()
    assert body == {
        "kind": "pdf", "version": 1, "template": world.tpl.slug, "status": "queued",
        "url": None, "error": None,
        "queued_at": body["queued_at"], "updated_at": body["updated_at"],
    }
    assert body["queued_at"] and body["updated_at"]


def test_post_same_input_again_returns_200_and_no_second_row(client, db, world):
    assert post(client, world.alice, "pdf").status_code == 202
    res = post(client, world.alice, "pdf")
    assert res.status_code == 200 and res.json()["status"] == "queued"
    assert len(rows(db, world.resume)) == 1


@pytest.mark.parametrize("status", [RenderStatus.queued, RenderStatus.running, RenderStatus.ok])
def test_post_while_queued_running_or_ok_returns_200(client, db, world, status):
    post(client, world.alice, "pdf")
    set_status(db, world.resume, status)
    res = post(client, world.alice, "pdf")
    assert res.status_code == 200
    assert res.json()["status"] == status.value


def test_post_after_failed_resets_to_queued_and_clears_the_error(client, db, world):
    post(client, world.alice, "pdf")
    set_status(db, world.resume, RenderStatus.failed, error="error: main.tex:3: boom")
    res = post(client, world.alice, "pdf")
    assert res.status_code == 202
    assert res.json()["status"] == "queued" and res.json()["error"] is None
    assert len(rows(db, world.resume)) == 1


def age(db, row, days):
    row.updated_at = datetime.now(UTC) - timedelta(days=days)
    db.flush()


def test_an_ok_render_past_retention_reads_as_failed_with_no_url(client, db, world):
    post(client, world.alice, "pdf")
    row = set_status(db, world.resume, RenderStatus.ok, file_url=f"renders/{'0' * 8}-0000-0000-0000-{'0' * 12}.pdf")
    age(db, row, settings.render_retention_days - 2)
    assert get(client, world.alice, "pdf").json()["url"] is not None  # still inside the window
    age(db, row, settings.render_retention_days - 1)
    body = get(client, world.alice, "pdf").json()
    assert body["status"] == "failed" and body["url"] is None and body["error"] == renders.EXPIRED


def test_post_on_an_expired_render_queues_it_again(client, db, world):
    post(client, world.alice, "pdf")
    row = set_status(db, world.resume, RenderStatus.ok, file_url=f"renders/{'0' * 8}-0000-0000-0000-{'0' * 12}.pdf")
    age(db, row, settings.render_retention_days)
    res = post(client, world.alice, "pdf")
    assert res.status_code == 202 and res.json()["status"] == "queued" and res.json()["error"] is None
    db.refresh(row)
    assert row.file_url is None and len(rows(db, world.resume)) == 1


def test_get_returns_the_latest_render(client, db, world):
    assert get(client, world.alice, "pdf").status_code == 404  # nothing queued yet
    post(client, world.alice, "pdf")
    res = get(client, world.alice, "pdf")
    assert res.status_code == 200 and res.json()["status"] == "queued"
    set_status(db, world.resume, RenderStatus.ok)
    assert get(client, world.alice, "pdf").json()["status"] == "ok"


def test_get_failed_shows_only_the_first_line_of_the_error(client, db, world):
    post(client, world.alice, "pdf")
    long_log = "error: main.tex:3: Undefined control sequence\n" + "transcript line\n" * 50
    set_status(db, world.resume, RenderStatus.failed, error=long_log)
    body = get(client, world.alice, "pdf").json()
    assert body["status"] == "failed"
    assert body["error"] == "error: main.tex:3: Undefined control sequence"


def test_response_never_carries_the_storage_path_or_the_log(client, db, world):
    post(client, world.alice, "pdf")
    set_status(db, world.resume, RenderStatus.ok, file_url="private/zz/secret-path.pdf")
    body = get(client, world.alice, "pdf").json()
    assert set(body) == {"kind", "version", "template", "status", "url", "error", "queued_at", "updated_at"}
    # the URL is a signed file route; the storage key never appears, not even in the token
    assert body["url"].startswith("http://localhost:8000/files/")
    assert "secret-path" not in str(body)


def test_preview_with_another_template_is_its_own_render(client, db, world):
    res = post(client, world.alice, "preview", template=world.other.slug)
    assert res.status_code == 202
    assert res.json()["template"] == world.other.slug and res.json()["kind"] == "preview"
    # the default preview (the version's own template) is a different row
    assert get(client, world.alice, "preview").status_code == 404
    found = get(client, world.alice, "preview", template=world.other.slug)
    assert found.status_code == 200 and found.json()["status"] == "queued"
    assert len(rows(db, world.resume)) == 1


def test_preview_default_template_when_no_param(client, world):
    res = post(client, world.alice, "preview")
    assert res.status_code == 202 and res.json()["template"] == world.tpl.slug


def test_changing_the_template_source_queues_a_new_render(client, db, world):
    post(client, world.alice, "pdf")
    world.tpl.tex_source = r"\documentclass{article} % changed"
    db.flush()
    res = post(client, world.alice, "pdf")
    assert res.status_code == 202
    assert len(rows(db, world.resume)) == 2


def test_version_param_picks_that_version_and_default_is_the_current(client, db, world):
    make_resume(db, world.alice, world.tpl, version=2, content=OTHER_CONTENT)
    current = post(client, world.alice, "pdf")
    assert current.status_code == 202 and current.json()["version"] == 2
    old = post(client, world.alice, "pdf", version=1)
    assert old.status_code == 202 and old.json()["version"] == 1
    assert get(client, world.alice, "pdf", version=1).json()["version"] == 1


def test_queue_cap_counts_only_queued_and_identical_input_is_not_refused(client, db, world, monkeypatch):
    monkeypatch.setattr(settings, "render_queue_limit_per_user", 1)
    assert post(client, world.alice, "pdf").status_code == 202
    # a second, different render would be a second queued row: over the cap
    res = post(client, world.alice, "preview", template=world.other.slug)
    assert res.status_code == 429 and res.json() == {"detail": "render_queue_full"}
    # the identical input already exists, so nothing new is queued and the cap does not apply
    assert post(client, world.alice, "pdf").status_code == 200
    # once it is ok it no longer counts as queued, so the cap is free again
    set_status(db, world.resume, RenderStatus.ok)
    assert post(client, world.alice, "preview", template=world.other.slug).status_code == 202


def test_queue_cap_applies_to_requeuing_a_failed_render(client, db, world, monkeypatch):
    monkeypatch.setattr(settings, "render_queue_limit_per_user", 1)
    post(client, world.alice, "pdf")
    set_status(db, world.resume, RenderStatus.failed, error="boom")
    assert post(client, world.alice, "preview", template=world.other.slug).status_code == 202  # fills the cap
    res = post(client, world.alice, "pdf")
    assert res.status_code == 429 and res.json() == {"detail": "render_queue_full"}
    failed = [r for r in rows(db, world.resume) if r.kind == RenderKind.pdf]
    assert [(r.status, r.error) for r in failed] == [(RenderStatus.failed, "boom")]


def test_queue_cap_is_per_user(client, db, world, monkeypatch):
    monkeypatch.setattr(settings, "render_queue_limit_per_user", 1)
    post(client, world.alice, "pdf")
    other_resume = make_resume(db, world.bob, world.tpl, public_id="zzresume00002", content=OTHER_CONTENT)
    assert other_resume.user_id == world.bob.id
    res = client.post("/resumes/zzresume00002/renders/pdf", headers=auth(world.bob))
    assert res.status_code == 202


def test_concurrent_insert_returns_the_row_that_won(client, db, world, monkeypatch):
    # the lookup misses (another request inserted first), so our insert hits the unique key
    post(client, world.alice, "pdf")
    real = renders.find_render
    calls = {"n": 0}

    def first_lookup_misses(*args, **kwargs):
        calls["n"] += 1
        return None if calls["n"] == 1 else real(*args, **kwargs)

    monkeypatch.setattr(renders, "find_render", first_lookup_misses)
    res = post(client, world.alice, "pdf")
    assert res.status_code == 200 and res.json()["status"] == "queued"
    assert len(rows(db, world.resume)) == 1


# --- errors ---------------------------------------------------------------

def test_pdf_with_template_is_400(client, world):
    assert post(client, world.alice, "pdf", template=world.other.slug).status_code == 400
    assert get(client, world.alice, "pdf", template=world.other.slug).status_code == 400


@pytest.mark.parametrize("kind", ["docx", "PDF", "previews"])
def test_unknown_kind_is_404_on_both_routes(client, world, kind):
    assert post(client, world.alice, kind).status_code == 404
    assert get(client, world.alice, kind).status_code == 404


def test_unknown_resume_is_404(client, world):
    res = client.post("/resumes/doesnotexist1/renders/pdf", headers=auth(world.alice))
    assert res.status_code == 404 and res.json() == {"detail": "resume_not_found"}


def test_someone_elses_resume_is_404_not_403(client, world):
    assert post(client, world.bob, "pdf").status_code == 404
    assert get(client, world.bob, "pdf").status_code == 404


def test_unknown_version_is_404(client, world):
    assert post(client, world.alice, "pdf", version=9).status_code == 404
    assert get(client, world.alice, "pdf", version=9).status_code == 404


def test_unknown_template_slug_is_404(client, world):
    res = post(client, world.alice, "preview", template="no-such-template")
    assert res.status_code == 404 and res.json() == {"detail": "template_not_found"}
    assert get(client, world.alice, "preview", template="no-such-template").status_code == 404


def test_get_without_a_render_is_404(client, world):
    res = get(client, world.alice, "preview")
    assert res.status_code == 404 and res.json() == {"detail": "render_not_found"}


@pytest.mark.parametrize("method", ["post", "get"])
def test_no_token_is_401(client, world, method):
    res = getattr(client, method)("/resumes/zzresume00001/renders/pdf")
    assert res.status_code == 401


def test_disabled_user_is_401(client, db, world):
    world.alice.disabled_at = func.now()
    db.flush()
    assert post(client, world.alice, "pdf").status_code == 401


def test_bad_version_value_is_422(client, world):
    res = post(client, world.alice, "pdf", version="latest")
    assert res.status_code == 422


def test_routes_are_documented_with_their_error_codes(client):
    spec = client.get("/openapi.json").json()["paths"]["/resumes/{public_id}/renders/{kind}"]
    assert set(spec) == {"post", "get"}
    assert "429" in spec["post"]["responses"]
    assert "404" in spec["get"]["responses"]
