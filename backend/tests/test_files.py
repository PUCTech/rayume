"""Signed render URLs (signing.py), the storage backend (storage.py) and GET /files/{token}."""

import secrets
import time
import uuid
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend import signing
from backend.config import settings
from backend.db import engine, get_db
from backend.main import app
from backend.models import RenderStatus, Resume, ResumeRender, Template, User
from backend.storage import LocalStorage, render_key

PDF = b"%PDF-1.7 zz render"


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        app.dependency_overrides[get_db] = lambda: db
        yield db
        app.dependency_overrides.clear()
        trans.rollback()


@pytest.fixture
def storage_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path / "store")
    return tmp_path / "store"


@pytest.fixture
def ok_render(db, storage_dir):
    suffix = secrets.token_hex(4)
    user = User(name="Zz", email=f"zz-{suffix}@example.com", username=f"zz_{suffix}")
    tpl = Template(slug=f"zz-{suffix}", name="Zz", tags=[], tex_source="x")
    db.add_all([user, tpl])
    db.flush()
    resume = Resume(public_id="zzfile000001", version=1, user_id=user.id, template_id=tpl.id,
                    title="Zz", content={"profile": {"name": "Zz", "email": "z@example.com"}, "entries": []})
    db.add(resume)
    db.flush()
    render = ResumeRender(resume_id=resume.id, template_id=tpl.id, kind="pdf", content_hash="h" * 64,
                          status=RenderStatus.ok, file_url=render_key(uuid.uuid4()))
    db.add(render)
    db.flush()
    render.file_url = render_key(render.id)
    LocalStorage(storage_dir).put(render.file_url, PDF)
    return SimpleNamespace(render=render, user=user)


def client():
    return TestClient(app)


# --- signing --------------------------------------------------------------

def test_a_signed_token_verifies_to_its_render_until_it_expires():
    rid = uuid.uuid4()
    now = int(time.time())
    token = signing.sign(rid, now + 60)
    assert signing.verify(token, now=now) == rid
    assert signing.verify(token, now=now + 61) is None


@pytest.mark.parametrize("tamper", ["id", "expiry", "mac", "extra", "empty"])
def test_a_tampered_or_malformed_token_is_refused(tamper):
    rid = uuid.uuid4()
    now = int(time.time())
    render_id, expires, mac = signing.sign(rid, now + 60).split(".")
    token = {
        "id": f"{uuid.uuid4()}.{expires}.{mac}",
        "expiry": f"{render_id}.{now + 9999}.{mac}",
        "mac": f"{render_id}.{expires}.{'0' * 64}",
        "extra": f"{render_id}.{expires}.{mac}.x",
        "empty": "",
    }[tamper]
    assert signing.verify(token, now=now) is None


def test_a_token_signed_with_another_key_is_refused(monkeypatch):
    rid = uuid.uuid4()
    now = int(time.time())
    token = signing.sign(rid, now + 60)
    monkeypatch.setattr(settings, "file_url_secret", "another-key-" + "z" * 40)
    assert signing.verify(token, now=now) is None


def test_file_url_is_absolute_and_carries_no_storage_key():
    rid = uuid.uuid4()
    url = signing.file_url(rid)
    assert url.startswith("http://localhost:8000/files/")
    assert str(rid) in url and "renders/" not in url and ".pdf" not in url


# --- storage ---------------------------------------------------------------

def test_storage_writes_and_resolves_only_render_keys(tmp_path):
    store = LocalStorage(tmp_path)
    rid = uuid.uuid4()
    store.put(render_key(rid), PDF)
    assert store.path_for(render_key(rid)).read_bytes() == PDF
    for bad in ["../etc/passwd", "renders/../../x.pdf", "/etc/passwd", f"renders/{rid}.txt",
                f"renders/{rid}.pdf/../../x", "renders/not-a-uuid.pdf"]:
        with pytest.raises(ValueError):
            store.path_for(bad)


def test_storage_leaves_no_temp_file_behind(tmp_path):
    store = LocalStorage(tmp_path)
    store.put(render_key(uuid.uuid4()), PDF)
    assert not [p for p in tmp_path.rglob("*") if p.name.endswith(".tmp")]


# --- GET /files/{token} ------------------------------------------------------

def test_valid_token_serves_the_pdf(db, ok_render):
    token = signing.sign(ok_render.render.id, int(time.time()) + 60)
    res = client().get(f"/files/{token}")
    assert res.status_code == 200
    assert res.content == PDF
    assert res.headers["content-type"] == "application/pdf"
    assert res.headers["cache-control"] == "private, no-store"


def test_url_from_a_render_response_works(db, ok_render):
    url = signing.file_url(ok_render.render.id)
    path = url.removeprefix("http://localhost:8000")
    assert client().get(path).content == PDF


@pytest.mark.parametrize("which", ["garbage", "expired", "forged"])
def test_bad_tokens_are_the_same_404(db, ok_render, which):
    if which == "garbage":
        token = "not-a-token"
    elif which == "expired":
        token = signing.sign(ok_render.render.id, int(time.time()) - 1)
    else:
        genuine = signing.sign(ok_render.render.id, int(time.time()) + 60)
        token = genuine[:-1] + ("1" if genuine[-1] != "1" else "2")  # always a different signature
    res = client().get(f"/files/{token}")
    assert res.status_code == 404 and res.json() == {"detail": "file_not_found"}


def test_a_render_that_is_not_ok_is_404(db, ok_render):
    ok_render.render.status = RenderStatus.queued
    db.flush()
    token = signing.sign(ok_render.render.id, int(time.time()) + 60)
    assert client().get(f"/files/{token}").status_code == 404


def test_a_missing_file_is_404(db, ok_render, storage_dir):
    (storage_dir / render_key(ok_render.render.id)).unlink()
    token = signing.sign(ok_render.render.id, int(time.time()) + 60)
    assert client().get(f"/files/{token}").status_code == 404


def test_a_render_with_a_bad_stored_key_is_404(db, ok_render):
    ok_render.render.file_url = "../../etc/passwd"
    db.flush()
    token = signing.sign(ok_render.render.id, int(time.time()) + 60)
    assert client().get(f"/files/{token}").status_code == 404


def test_render_response_url_is_present_only_when_ok(db, ok_render):
    from backend.routers import renders
    resume = db.get(Resume, ok_render.render.resume_id)
    tpl = db.get(Template, ok_render.render.template_id)
    assert renders.to_out(ok_render.render, resume, tpl).url.startswith("http://localhost:8000/files/")
    ok_render.render.status = RenderStatus.failed
    assert renders.to_out(ok_render.render, resume, tpl).url is None
