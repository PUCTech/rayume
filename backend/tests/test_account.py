"""Signed-in account changes: other sessions, duplicate resume, job notes. Needs Postgres."""

from sqlalchemy import select

from backend.models import Resume
from backend.ai import Usage
from test_auth import EMAIL, PASSWORD, client, db, login, refresh, register  # noqa: F401 (fixtures)
from test_renders import make_resume, new_slug  # noqa: F401


def bearer(res):
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


# ---- sessions -------------------------------------------------------------------------------------------------------

# ---- password -------------------------------------------------------------------------------------------------------

def test_change_password_needs_the_current_one_and_signs_out_elsewhere(client):
    first = register(client)
    other_device = first.cookies["refresh_token"]
    assert client.post("/auth/password/change", headers=bearer(first), json={"current_password": "wrong-one!", "new_password": "a-new-pass-1"}).json() == {"detail": "wrong_password"}
    res = client.post("/auth/password/change", headers=bearer(first), json={"current_password": PASSWORD, "new_password": "a-new-pass-1"})
    assert res.status_code == 200 and res.cookies["refresh_token"] and res.json()["access_token"]
    assert login(client).status_code == 401
    assert login(client, password="a-new-pass-1").status_code == 200
    assert refresh(client, other_device).status_code == 401


def test_a_session_alone_never_sets_a_password(client, db):
    from backend.models import User
    res = register(client)
    db.scalar(select(User).where(User.email == EMAIL)).password_hash = None
    db.flush()
    assert client.post("/auth/password/change", headers=bearer(res), json={"current_password": "x", "new_password": "first-password"}).json() == {"detail": "no_password"}


def test_change_password_rules(client):
    res = register(client)
    assert client.post("/auth/password/change", headers=bearer(res), json={"current_password": PASSWORD, "new_password": "short"}).status_code == 422
    assert client.post("/auth/password/change", headers=bearer(res), json={"new_password": "long-enough-1"}).status_code == 422
    assert client.post("/auth/password/change", json={"current_password": PASSWORD, "new_password": "long-enough-1"}).status_code == 401


def test_change_password_wrong_guesses_and_changes_are_limited(client, monkeypatch):
    from backend.config import settings
    monkeypatch.setattr(settings, "rate_limits_enabled", True)  # a local .env may switch them off
    res = register(client)
    for _ in range(5):
        client.post("/auth/password/change", headers=bearer(res), json={"current_password": "nope-nope", "new_password": "a-new-pass-1"})
    assert client.post("/auth/password/change", headers=bearer(res), json={"current_password": PASSWORD, "new_password": "a-new-pass-1"}).status_code == 429


def test_settings_changes_count_toward_three_a_day(client, monkeypatch):
    from backend.config import settings
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    res = register(client)
    current = PASSWORD
    for n in range(3):
        res = client.post("/auth/password/change", headers=bearer(res), json={"current_password": current, "new_password": f"pass-number-{n}"})
        assert res.status_code == 200
        current = f"pass-number-{n}"
    over = client.post("/auth/password/change", headers=bearer(res), json={"current_password": current, "new_password": "one-too-many"})
    assert over.status_code == 429 and over.json() == {"detail": "too_many_password_changes"}


def test_other_sessions_are_counted_and_signed_out(client):
    register(client)
    a = login(client).cookies["refresh_token"]
    b = login(client).cookies["refresh_token"]
    here = login(client)
    client.cookies.clear()
    client.cookies.set("refresh_token", here.cookies["refresh_token"], domain="testserver.local", path="/auth")
    cookie = {"Cookie": f"refresh_token={here.cookies['refresh_token']}"}
    # the register session, a and b are the others
    assert client.get("/auth/sessions", headers={**bearer(here), **cookie}).json()["others"] == 3
    assert client.delete("/auth/sessions/others", headers={**bearer(here), **cookie}).status_code == 204
    assert client.get("/auth/sessions", headers={**bearer(here), **cookie}).json()["others"] == 0
    assert refresh(client, a).status_code == 401 and refresh(client, b).status_code == 401
    assert refresh(client, here.cookies["refresh_token"]).status_code == 200


MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"


def test_sessions_list_each_device_with_its_os_country_and_the_extension(client):
    register(client)
    phone = client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD}, headers={"User-Agent": IPHONE, "CF-IPCountry": "pt"})
    here = client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD}, headers={"User-Agent": MAC_CHROME, "CF-IPCountry": "BR"})
    # the extension refreshes this browser's session with the same cookie
    client.cookies.clear()
    ext = client.post("/auth/refresh", headers={"Cookie": f"refresh_token={here.cookies['refresh_token']}", "User-Agent": MAC_CHROME,
                                                "Origin": "chrome-extension://abcdefghijklmnop", "CF-IPCountry": "XX"})
    cookie = {"Cookie": f"refresh_token={ext.cookies['refresh_token']}"}
    sessions = client.get("/auth/sessions", headers={**bearer(ext), **cookie}).json()["sessions"]
    assert len(sessions) == 3
    first, second = sessions[0], next(s for s in sessions if s["os"] == "iOS")  # one transaction: created_at ties
    assert {k: first[k] for k in ("current", "os", "browser", "mobile", "country", "extension")} == \
        {"current": True, "os": "macOS", "browser": "Chrome", "mobile": False, "country": None, "extension": True}
    assert {k: second[k] for k in ("current", "os", "browser", "mobile", "country", "extension")} == \
        {"current": False, "os": "iOS", "browser": "Safari", "mobile": True, "country": "PT", "extension": False}
    assert phone.status_code == 200 and second["last_used_at"]


def test_describe_device():
    from backend.auth_session import describe_device
    edge = MAC_CHROME.replace("Macintosh; Intel Mac OS X 10_15_7", "Windows NT 10.0; Win64; x64") + " Edg/131.0.0.0"
    assert describe_device(edge) == {"os": "Windows", "browser": "Edge", "mobile": False}
    assert describe_device("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36") == {"os": "Android", "browser": "Chrome", "mobile": True}
    assert describe_device(None) == {"os": None, "browser": None, "mobile": False}


def test_sessions_need_a_token(client):
    assert client.get("/auth/sessions").status_code == 401
    assert client.delete("/auth/sessions/others").status_code == 401


# ---- duplicate and notes --------------------------------------------------------------------------------------------

def test_duplicate_copies_the_current_version_without_ai(client, db):
    from backend.models import Template, User
    res = register(client)
    user = db.scalar(select(User).where(User.email == EMAIL))
    tpl = Template(slug=new_slug(), name="Zz", tags=[], tex_source=r"\documentclass{article}")
    db.add(tpl)
    db.flush()
    make_resume(db, user, tpl, public_id="zzdupsource1")
    out = client.post("/resumes/zzdupsource1/duplicate", headers=bearer(res))
    assert out.status_code == 201
    body = out.json()
    assert body["title"] == "Copy of Zz resume" and body["version"] == 1 and body["public_id"] != "zzdupsource1"
    assert body["template"] == tpl.slug
    rows = db.scalars(select(Resume).where(Resume.user_id == user.id)).all()
    assert len({r.public_id for r in rows}) == 2


def test_duplicate_someone_elses_resume_is_not_found(client, db):
    from backend.models import Template, User
    register(client)
    owner = db.scalar(select(User).where(User.email == EMAIL))
    tpl = Template(slug=new_slug(), name="Zz", tags=[], tex_source=r"\documentclass{article}")
    db.add(tpl)
    db.flush()
    make_resume(db, owner, tpl, public_id="zzdupsource2")
    other = register(client, email="zz-other@example.com", username="zz_other")
    assert client.post("/resumes/zzdupsource2/duplicate", headers=bearer(other)).json() == {"detail": "resume_not_found"}


def test_job_notes_save_and_clear(client):
    res = register(client)
    from unittest.mock import patch
    with patch("backend.routers.job_postings.extract_keywords", return_value=(["Python"], Usage(), False)):
        job = client.post("/job-postings", headers=bearer(res), json={"title": "Eng", "company": "Acme", "description": "Python"}).json()
    path = f"/job-postings/{job['public_id']}"
    assert job["notes"] is None
    assert client.patch(path, headers=bearer(res), json={"notes": "Talked to Ana, interview Tue"}).json()["notes"] == "Talked to Ana, interview Tue"
    assert client.patch(path, headers=bearer(res), json={"notes": "x" * 5001}).status_code == 422
    assert client.patch(path, headers=bearer(res), json={"notes": None}).json()["notes"] is None
