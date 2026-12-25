from datetime import datetime, timedelta, timezone
from hashlib import sha256

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from backend.config import Settings, settings
from backend.db import engine, get_db
from backend.main import app
from backend.models import Event, Log, RateLimit, RefreshToken, User, UserSession
from backend.security import create_access_token, decode_access_token

from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import httpx

from backend.routers import auth

EMAIL = "zz-auth@example.com"
PASSWORD = "hunter2hunter2"


@pytest.fixture
def db():
    # everything runs in one transaction that's rolled back; the routes' commits only release savepoints
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        app.dependency_overrides[get_db] = lambda: db
        yield db
        app.dependency_overrides.clear()
        trans.rollback()


@pytest.fixture
def client(db):
    # https, or the client won't keep the Secure refresh cookie; a real IP, since logs.ip is inet
    return TestClient(app, base_url="https://testserver", client=("127.0.0.1", 50000))


def register(client, **overrides):
    body = {"email": EMAIL, "password": PASSWORD, "username": "zz_auth", "name": "Zz Auth"} | overrides
    return client.post("/auth/register", json=body)


def login(client, email=EMAIL, password=PASSWORD):
    return client.post("/auth/login", json={"email": email, "password": password})


def refresh(client, token):
    client.cookies.clear()  # send exactly this token, not whatever the jar holds
    return client.post("/auth/refresh", headers={"Cookie": f"refresh_token={token}"})


def events(db, event):
    # now() is when the test's transaction began, so rows a dev database already holds don't count
    return db.scalars(select(Log).where(Log.event == event, Log.created_at >= func.now())).all()


def cleared(res):
    return 'refresh_token=""' in res.headers["set-cookie"] and "Max-Age=0" in res.headers["set-cookie"]


def test_register_logs_in_and_lowercases(client, db):
    res = register(client, email="ZZ-Auth@Example.com", username="Zz_Auth")
    assert res.status_code == 201
    body = res.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["username"] == "zz_auth"
    assert decode_access_token(body["access_token"])["sub"] == body["user"]["public_id"]
    assert db.execute(select(User.email, User.legal_version).where(User.username == "zz_auth")).one() == (EMAIL, auth.LEGAL_VERSION)
    assert res.cookies["refresh_token"]
    assert len(events(db, "auth.login")) == 1


def test_register_rejects_taken_email_and_username(client):
    assert register(client).status_code == 201
    assert register(client, username="zz_other").json() == {"detail": "email_taken"}
    res = register(client, email="zz-other@example.com", username="ZZ_AUTH")
    assert res.status_code == 409
    assert res.json() == {"detail": "username_taken"}


def test_register_validates_body(client):
    assert register(client, password="short").status_code == 422
    assert register(client, username="no spaces").status_code == 422


def test_login_sets_refresh_cookie(client, db):
    register(client)
    res = login(client, email=EMAIL.upper())
    assert res.status_code == 200
    cookie = res.headers["set-cookie"]
    for attr in ("HttpOnly", "Secure", "Path=/auth", "SameSite=lax"):
        assert attr in cookie
    assert len(events(db, "auth.login")) == 2  # register + login


@pytest.mark.parametrize("email, password", [(EMAIL, "wrong-password"), ("zz-nobody@example.com", PASSWORD)])
def test_login_failures_look_the_same(client, db, email, password):
    register(client)
    res = login(client, email, password)
    assert res.status_code == 401
    assert res.json() == {"detail": "invalid_credentials"}
    assert "set-cookie" not in res.headers
    [log] = events(db, "auth.login_failed")
    assert (log.user_id is None) == (email != EMAIL)


def test_login_rejects_disabled_user(client, db):
    register(client)
    db.execute(update(User).where(User.email == EMAIL).values(disabled_at=datetime.now(timezone.utc)))
    assert login(client).status_code == 401


def close(client, res):
    """DELETE /me, and the browser without its cookie."""
    assert client.delete("/me", headers={"Authorization": f"Bearer {res.json()['access_token']}"}).status_code == 204
    client.cookies.clear()


def test_signing_in_undoes_a_deleted_account_for_30_days(client, db):
    res = register(client)
    assert res.json()["restored"] is False
    close(client, res)
    assert client.get("/me", headers={"Authorization": f"Bearer {res.json()['access_token']}"}).status_code == 401
    assert register(client).status_code == 409  # the email is still taken
    assert client.post("/auth/login", json={"email": EMAIL, "password": "not-the-password"}).status_code == 401
    user = db.scalar(select(User).where(User.email == EMAIL))
    assert user.disabled_at and timedelta(days=29) < user.erase_after - datetime.now(timezone.utc) <= timedelta(days=30)
    back = login(client)
    assert back.status_code == 200 and back.json()["restored"] is True
    db.expire_all()
    assert user.disabled_at is None and user.erase_after is None and len(events(db, "user.restored")) == 1
    assert login(client).json()["restored"] is False
    # its time is up, even before the cleanup has run
    db.execute(update(User).where(User.email == EMAIL).values(
        disabled_at=func.now() - timedelta(days=31), erase_after=func.now() - timedelta(days=1)))
    assert login(client).status_code == 401


def test_a_forgotten_password_also_brings_a_deleted_account_back(client, db, sent):
    close(client, register(client))
    assert forgot(client).status_code == 202
    res = client.post("/auth/password/reset", json={"token": token_of(client, sent[-1]), "password": "new-password-1"})
    assert res.status_code == 200 and res.json()["restored"] is True


def test_a_provider_sign_in_brings_a_deleted_account_back_and_says_so(client, db, linkedin_login):
    first = linkedin_login(linkedin_profile("back"))
    assert "restored" not in first.headers["location"]
    db.execute(update(User).where(User.email == "zz-back@example.com").values(
        disabled_at=func.now(), erase_after=func.now() + timedelta(days=30)))
    again = linkedin_login(linkedin_profile("back"))
    assert again.headers["location"].endswith("?restored=1")
    assert db.scalar(select(User.disabled_at).where(User.email == "zz-back@example.com")) is None


def test_refresh_rotates_the_token(client, db):
    r1 = register(client).cookies["refresh_token"]
    res = refresh(client, r1)
    assert res.status_code == 200
    r2 = res.cookies["refresh_token"]
    assert r2 != r1
    assert refresh(client, r2).status_code == 200
    assert len(sessions(db)) == 1  # one row per device, however often it refreshes


def sessions(db):
    user = db.scalar(select(User.id).where(User.email == EMAIL))
    return db.scalars(select(UserSession).where(UserSession.user_id == user).order_by(UserSession.created_at)
                      .execution_options(populate_existing=True)).all()


def later(db, **ago):
    """As if the sessions' last refresh was this long ago."""
    db.execute(update(UserSession).values(rotated_at=UserSession.rotated_at - timedelta(**ago)))


def test_a_session_lasts_30_days_from_its_last_use_and_180_at_most(client, db):
    cookie = register(client).cookies["refresh_token"]
    [session] = sessions(db)
    assert session.expires_at - session.created_at == timedelta(days=30)
    for age, left in ((100, 30), (170, 10)):
        db.execute(update(UserSession).values(created_at=func.now() - timedelta(days=age)))
        res = refresh(client, cookie)
        cookie = res.cookies["refresh_token"]
        [session] = sessions(db)
        assert abs(session.expires_at - datetime.now(timezone.utc) - timedelta(days=left)) < timedelta(minutes=1)
        assert f"Max-Age={left * 86400}"[:-3] in res.headers["set-cookie"] or f"Max-Age={left * 86400 - 1}"[:-3] in res.headers["set-cookie"]


def test_racing_refresh_inside_the_grace_window_keeps_the_session(client, db):
    r1 = register(client).cookies["refresh_token"]
    r2 = refresh(client, r1).cookies["refresh_token"]
    res = refresh(client, r1)  # the other client, a moment late, with the cookie just rotated
    assert res.status_code == 200
    assert decode_access_token(res.json()["access_token"])
    assert "set-cookie" not in res.headers  # the jar already holds r2
    assert not events(db, "auth.refresh_reuse_detected")
    assert refresh(client, r2).status_code == 200


def test_grace_window_ends_at_logout(client, db):
    r1 = register(client).cookies["refresh_token"]
    r2 = refresh(client, r1).cookies["refresh_token"]
    client.cookies.clear()
    client.post("/auth/logout", headers={"Cookie": f"refresh_token={r2}"})
    assert refresh(client, r1).status_code == 401


def test_a_lost_answer_keeps_the_session(client, db):
    r1 = register(client).cookies["refresh_token"]
    lost = refresh(client, r1).cookies["refresh_token"]  # never reaches the browser
    later(db, minutes=1)
    res = refresh(client, r1)
    assert res.status_code == 200
    r2 = res.cookies["refresh_token"]
    assert refresh(client, r2).status_code == 200
    assert not events(db, "auth.refresh_reuse_detected")
    # whoever does hold the lost one isn't the browser: the session ends for both
    assert refresh(client, lost).status_code == 401
    assert refresh(client, r2).status_code == 401


def test_a_stolen_cookie_ends_the_session_for_both(client, db):
    stolen = register(client).cookies["refresh_token"]
    mine = refresh(client, refresh(client, stolen).cookies["refresh_token"])
    res = refresh(client, stolen)
    assert res.status_code == 401
    assert cleared(res)
    assert len(events(db, "auth.refresh_reuse_detected")) == 1
    assert refresh(client, mine.cookies["refresh_token"]).status_code == 401  # the legit holder is signed out too
    assert client.get("/me", headers={"Authorization": f"Bearer {mine.json()['access_token']}"}).status_code == 401
    assert [s.end_reason for s in sessions(db)] == ["reuse"]


def test_an_access_token_stops_with_its_session(client, db):
    res = register(client)
    bearer = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.get("/me", headers=bearer).status_code == 200
    client.post("/auth/logout")
    assert client.get("/me", headers=bearer).status_code == 401
    # one issued before sessions existed names none, and works until it expires
    before = create_access_token(res.json()["user"]["public_id"])
    assert client.get("/me", headers={"Authorization": f"Bearer {before}"}).status_code == 200


# Cookies from before `sessions` (refresh_tokens): no dot, and a family of rows

@pytest.fixture
def old_cookies(client, db):
    """A device signed in before the deploy, and a refresh later: (the cookie it had, the cookie it has)."""
    register(client)
    client.cookies.clear()
    user = db.scalar(select(User).where(User.email == EMAIL))
    db.execute(delete(UserSession).where(UserSession.user_id == user.id))
    now, family = datetime.now(timezone.utc), uuid4()
    for token, created, revoked in (("old-1", now - timedelta(days=5), now), ("old-2", now, None)):
        db.add(RefreshToken(user_id=user.id, family_id=family, token_hash=sha256(token.encode()).hexdigest(),
                            created_at=created, revoked_at=revoked, expires_at=now + timedelta(days=25), extension=True))
    db.flush()
    return "old-1", "old-2"


def test_an_old_cookie_becomes_a_session(client, db, old_cookies):
    res = refresh(client, old_cookies[1])
    assert res.status_code == 200
    new = res.cookies["refresh_token"]
    [session] = sessions(db)
    assert new.startswith(session.public_id + ".")
    assert session.client == "extension"
    assert session.expires_at - session.created_at > timedelta(days=34)  # signed in 5 days ago, 30 more from now
    assert refresh(client, old_cookies[1]).status_code == 200  # the other client, a moment late
    assert refresh(client, new).status_code == 200


def test_an_old_cookie_just_rotated_before_the_deploy_still_works(client, old_cookies):
    res = refresh(client, old_cookies[0])
    assert res.status_code == 200 and "set-cookie" not in res.headers
    assert refresh(client, old_cookies[1]).status_code == 200


def test_old_devices_are_listed_and_signed_out(client, db, old_cookies):
    bearer = {"Authorization": f"Bearer {login(client).json()['access_token']}"}
    assert client.get("/auth/sessions", headers=bearer).json()["others"] == 1
    assert client.delete("/auth/sessions/others", headers=bearer).status_code == 204
    assert client.get("/auth/sessions", headers=bearer).json()["others"] == 0
    assert refresh(client, old_cookies[1]).status_code == 401


def test_an_old_cookie_that_was_signed_out_stays_out(client, db, old_cookies):
    db.execute(update(RefreshToken).values(revoked_at=datetime.now(timezone.utc)))
    assert refresh(client, old_cookies[1]).status_code == 401


def test_refresh_rejects_missing_unknown_and_expired(client, db):
    client.cookies.clear()
    assert client.post("/auth/refresh").status_code == 401
    assert cleared(refresh(client, "not-a-real-token"))

    r1 = register(client).cookies["refresh_token"]
    db.execute(update(UserSession).values(expires_at=func.now() - timedelta(seconds=1)))
    assert refresh(client, r1).status_code == 401


def test_refresh_rejects_disabled_user(client, db):
    r1 = register(client).cookies["refresh_token"]
    db.execute(update(User).where(User.email == EMAIL).values(disabled_at=datetime.now(timezone.utc)))
    assert refresh(client, r1).status_code == 401


def test_logout_revokes_only_its_family(client, db):
    r1 = register(client).cookies["refresh_token"]
    other_device = login(client).cookies["refresh_token"]
    client.cookies.clear()
    res = client.post("/auth/logout", headers={"Cookie": f"refresh_token={r1}"})
    assert res.status_code == 204
    assert cleared(res)
    assert len(events(db, "auth.logout")) == 1
    assert refresh(client, r1).status_code == 401
    assert refresh(client, other_device).status_code == 200


def test_logout_without_cookie_is_204(client):
    client.cookies.clear()
    assert client.post("/auth/logout").status_code == 204


# a documentation IP (RFC 5737), so rows a dev database already holds for 127.0.0.1 don't count
LIMITED_IP = "203.0.113.7"


def tried(db, key, n, ago=timedelta(0)):
    db.add(RateLimit(key=f"{key}:ip:{LIMITED_IP}", count=n, window_start=datetime.now(timezone.utc) - ago))
    db.flush()


def tries(db, key):
    return db.scalar(select(RateLimit.count).where(RateLimit.key == f"{key}:ip:{LIMITED_IP}"))


@pytest.fixture
def limited(db, monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)  # a local .env may switch them off
    return TestClient(app, base_url="https://testserver", client=(LIMITED_IP, 50000))


def test_login_is_limited_after_ten_failures(limited, db):
    assert register(limited).status_code == 201
    tried(db, "login", 9)
    assert login(limited).status_code == 200  # a right password doesn't count
    assert login(limited, password="wrong-password").status_code == 401
    res = login(limited)  # the right password doesn't get past the limit
    assert res.status_code == 429
    assert res.json() == {"detail": "rate_limited"}
    assert 0 < int(res.headers["retry-after"]) <= 900


def test_wrong_passwords_are_limited_per_account_from_any_ip(client, db, monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(auth, "ACCOUNT_FAILURES_LIMIT", (2, timedelta(hours=1)))
    register(client)
    for n in range(2):
        assert login(TestClient(app, client=(f"203.0.113.{10 + n}", 50000)), password="wrong-password").status_code == 401
    elsewhere = TestClient(app, client=("203.0.113.20", 50000))
    assert login(elsewhere).status_code == 429
    assert login(elsewhere, email="zz-other@example.com").status_code == 401  # only that account


def test_login_limit_forgets_old_failures(limited, db):
    assert register(limited).status_code == 201
    tried(db, "login", 10, ago=timedelta(minutes=16))
    assert login(limited).status_code == 200


def test_limits_can_be_switched_off_for_local_use(limited, db, monkeypatch):
    monkeypatch.setattr(settings, "rate_limits_enabled", False)
    tried(db, "register", 5)
    tried(db, "login", 10)
    assert register(limited).status_code == 201
    assert login(limited).status_code == 200


def test_limits_are_on_by_default():
    assert Settings.model_fields["rate_limits_enabled"].default is True


def test_register_is_limited_after_five_accounts(limited, db):
    for i in range(5):
        assert register(limited, email=f"zz-{i}@example.com", username=f"zz_{i}").status_code == 201
    res = register(limited)
    assert res.status_code == 429
    assert res.headers["retry-after"] == "3600"


@pytest.mark.parametrize("provider", ["github", "google", "linkedin"])
def test_oauth_callback_creates_rayume_session(client, db, monkeypatch, provider):
    monkeypatch.setattr(auth.settings, f"{provider}_client_id", "test-client")
    monkeypatch.setattr(auth.settings, f"{provider}_client_secret", "test-secret")
    monkeypatch.setattr(auth.settings, "frontend_url", "http://localhost:3000")

    def fake_provider(request):
        if request.url.path in ("/login/oauth/access_token", "/token", "/oauth/v2/accessToken"):
            form = parse_qs(request.content.decode())
            assert form["code"] == ["test-code"]
            assert form["client_secret"] == ["test-secret"]
            # PKCE for GitHub and Google; LinkedIn's web flow refuses it (401 invalid_client)
            assert ("code_verifier" in form) == (provider != "linkedin")
            return httpx.Response(200, json={"access_token": "test-github-token"})

        assert request.headers["Authorization"] == "Bearer test-github-token"
        if provider == "linkedin":
            assert str(request.url) == "https://api.linkedin.com/v2/userinfo"
            return httpx.Response(200, json={
                "sub": "zz-linkedin-sub",
                "email": "zz-linkedin@example.com",
                "email_verified": True,
            })
        if provider == "google":
            assert request.url.path == "/v1/userinfo"
            return httpx.Response(200, json={"sub": "zz-google-sub", "email": "zz-google@example.com",
                                             "email_verified": True})
        if request.url.path == "/user":
            return httpx.Response(200, json={"id": 987654321, "login": "zz-oauth"})

        assert request.url.path == "/user/emails"
        return httpx.Response(200, json=[
            {"email": "zz-oauth@example.com", "primary": True, "verified": True}
        ])

    transport = httpx.MockTransport(fake_provider)
    monkeypatch.setattr(auth, "httpx", SimpleNamespace(
        Client=lambda **kwargs: httpx.Client(transport=transport, **kwargs),
        HTTPError=httpx.HTTPError,
    ))

    start = client.get(f"/auth/{provider}", params={"redirect_to": "/resumes"},
                       follow_redirects=False)
    assert start.status_code == 302
    query = parse_qs(urlsplit(start.headers["location"]).query)
    state = query["state"][0]
    assert ("code_challenge" in query) == (provider != "linkedin")

    callback = client.get(f"/auth/{provider}/callback",
                          params={"code": "test-code", "state": state},
                          follow_redirects=False)
    assert callback.status_code == 302
    assert callback.headers["location"] == "http://localhost:3000/resumes"
    assert callback.cookies.get("refresh_token")

    refresh = client.post("/auth/refresh")
    assert refresh.status_code == 200
    assert refresh.json()["user"][f"{provider}_connected"]
    assert db.scalar(select(User.legal_version).where(User.public_id == refresh.json()["user"]["public_id"])) == auth.LEGAL_VERSION


@pytest.fixture
def linkedin_login(client, monkeypatch):
    monkeypatch.setattr(auth.settings, "linkedin_client_id", "test-client")
    monkeypatch.setattr(auth.settings, "linkedin_client_secret", "test-secret")

    def login_with_profile(profile, via=client, params=None):
        def provider_response(request):
            if request.url.path == "/oauth/v2/accessToken":
                return httpx.Response(200, json={"access_token": "token"})
            assert request.url.path == "/v2/userinfo"
            assert request.headers["Authorization"] == "Bearer token"
            return httpx.Response(200, json=profile)

        transport = httpx.MockTransport(provider_response)
        monkeypatch.setattr(auth, "httpx", SimpleNamespace(
            Client=lambda **kw: httpx.Client(transport=transport, **kw), HTTPError=httpx.HTTPError,
        ))
        start = via.get("/auth/linkedin", params=params, follow_redirects=False)
        assert start.status_code == 302
        state = parse_qs(urlsplit(start.headers["location"]).query)["state"][0]
        return via.get("/auth/linkedin/callback", params={"code": "code", "state": state},
                       follow_redirects=False)

    return login_with_profile


def test_linkedin_returning_user_without_email(client, linkedin_login):
    sub = "zz-linkedin-returning"
    public_ids = []
    for profile in ({"sub": sub, "email": "zz-returning@example.com", "email_verified": True},
                    {"sub": sub}):
        client.cookies.clear()
        callback = linkedin_login(profile)
        assert callback.status_code == 302
        assert callback.cookies.get("refresh_token")
        refreshed = client.post("/auth/refresh")
        assert refreshed.status_code == 200
        public_ids.append(refreshed.json()["user"]["public_id"])

    assert public_ids[0] == public_ids[1]


@pytest.mark.parametrize("email_claims", [
    pytest.param({}, id="missing-email"),
    pytest.param({"email": "zz-unverified@example.com", "email_verified": False}, id="unverified-email"),
])
def test_linkedin_new_user_requires_verified_email(db, linkedin_login, email_claims):
    sub = "zz-linkedin-unseen"
    callback = linkedin_login({"sub": sub, **email_claims})
    assert callback.status_code == 302
    assert callback.headers["location"].endswith("/login?error=oauth_failed&provider=linkedin&reason=email_missing")
    assert "refresh_token" not in callback.cookies
    assert db.scalar(select(User.id).where(User.linkedin_id == sub)) is None
    if "email" in email_claims:
        assert db.scalar(select(User.id).where(User.email == email_claims["email"])) is None


@pytest.mark.parametrize("provider", ["github", "google", "linkedin"])
def test_oauth_link_requires_existing_account_and_creates_session(client, db, monkeypatch, provider):
    email = f"zz-{provider}-link@example.com"
    registered = register(client, email=email, username=f"zz_{provider}_link")
    assert registered.status_code == 201
    account = registered.json()
    client.cookies.clear()
    monkeypatch.setattr(auth.settings, f"{provider}_client_id", "client")
    monkeypatch.setattr(auth.settings, f"{provider}_client_secret", "secret")
    replies = {
        "/token": {"access_token": "token"},
        "/login/oauth/access_token": {"access_token": "token"},
        "/user": {"id": 12345, "login": "zz-oauth"},
        "/user/emails": [{"email": email, "primary": True, "verified": True}],
        "/oauth/v2/accessToken": {"access_token": "token"},
        "/v2/userinfo": {"sub": "12345", "email": email, "email_verified": True},
        "/v1/userinfo": {"sub": "12345", "email": email, "email_verified": True},
    }

    def provider_response(request):
        if request.method == "GET":
            assert request.headers["Authorization"] == "Bearer token"
        return httpx.Response(200, json=replies[request.url.path])

    transport = httpx.MockTransport(provider_response)
    monkeypatch.setattr(auth, "httpx", SimpleNamespace(
        Client=lambda **kw: httpx.Client(transport=transport, **kw), HTTPError=httpx.HTTPError,
    ))
    start = f"/auth/{provider}"
    def finish(url):
        state = parse_qs(urlsplit(url).query)["state"][0]
        return client.get(start + "/callback", params={"code": "code", "state": state}, follow_redirects=False)

    result = finish(client.get(start, follow_redirects=False).headers["location"])
    assert result.status_code == 302
    assert "error=account_link_required" in result.headers["location"]
    assert "refresh_token" not in result.cookies
    client.get(start, follow_redirects=False)
    denied = client.get(start + "/callback", params={"code": "unused", "state": "wrong"}, follow_redirects=False)
    assert denied.headers["location"].endswith(f"/login?error=oauth_failed&provider={provider}")
    # LinkedIn can call back twice with one state: the second finds the cookie spent
    spent = client.get(start + "/callback", params={"code": "again", "state": "wrong"}, follow_redirects=False)
    assert spent.headers["location"].endswith(f"/login?error=oauth_failed&provider={provider}&reason=expired")
    cancelled = client.get(start + "/callback", params={"error": "access_denied"}, follow_redirects=False)
    assert cancelled.headers["location"].endswith("&reason=cancelled")
    assert "refresh_token" not in denied.cookies
    assert client.post(start + "/link").status_code == 401
    linked = client.post(start + "/link", headers={"Authorization": "Bearer " + account["access_token"]})
    assert finish(linked.json()["url"]).cookies.get("refresh_token")
    returning = finish(client.get(start, follow_redirects=False).headers["location"])
    assert returning.cookies.get("refresh_token")
    refreshed = client.post("/auth/refresh").json()["user"]
    assert refreshed["public_id"] == account["user"]["public_id"]
    assert refreshed[f"{provider}_connected"]

    # A different identity with the same verified email cannot replace this link.
    replies["/user"]["id"] = 67890
    replies["/v2/userinfo"]["sub"] = "67890"
    replies["/v1/userinfo"]["sub"] = "67890"
    conflict = finish(client.get(start, follow_redirects=False).headers["location"])
    assert conflict.headers["location"].endswith(f"/login?error=oauth_failed&provider={provider}")
    assert "refresh_token" not in conflict.cookies
    user = db.scalar(select(User).where(User.email == email))
    assert getattr(user, f"{provider}_id") == "12345"

    # Linking from another account: an identity already on the first one, then one whose email isn't this account's.
    other = register(client, email=f"zz-{provider}-other@example.com", username=f"zz_{provider}_other").json()
    bearer = {"Authorization": "Bearer " + other["access_token"]}
    replies["/user"]["id"] = 12345
    replies["/v2/userinfo"]["sub"] = replies["/v1/userinfo"]["sub"] = "12345"
    taken = finish(client.post(start + "/link", headers=bearer).json()["url"])
    assert taken.headers["location"].endswith("&reason=identity_taken")
    replies["/user"]["id"] = 67890
    replies["/v2/userinfo"]["sub"] = replies["/v1/userinfo"]["sub"] = "67890"
    mismatch = finish(client.post(start + "/link", headers=bearer).json()["url"])
    assert mismatch.headers["location"].endswith("&reason=email_mismatch")


# Password reset (docs/backend/api.md)

@pytest.fixture
def sent(monkeypatch):
    # the reset emails the API would send, as (to, code, idempotency key, language)
    mails = []
    monkeypatch.setattr(auth, "send_password_reset", lambda *a: mails.append(a))
    return mails


def forgot(client, email=EMAIL):
    return client.post("/auth/password/forgot", json={"email": email})


def verify_code(client, code, email=EMAIL):
    return client.post("/auth/password/verify", json={"email": email, "code": code})


def token_of(client, mail):
    """The one-time token the emailed code is traded for."""
    res = verify_code(client, mail[1], mail[0])
    assert res.status_code == 200, res.text
    return res.json()["token"]


def test_forgot_password_emails_a_code_and_says_when_there_is_no_account(client, sent):
    assert register(client).status_code == 201
    res = forgot(client, "zz-nobody@example.com")
    assert res.status_code == 404 and res.json() == {"detail": "no_account"}
    assert sent == []
    assert forgot(client, EMAIL.upper()).status_code == 202
    to, code, key, language = sent[0]
    assert to == EMAIL
    assert len(code) == 6 and code.isdigit()
    assert key.startswith("password-reset/")
    assert language == "en"


def test_a_stranger_cant_use_up_the_owners_reset_emails(limited, db, sent):
    assert register(limited).status_code == 201
    asks = [forgot(limited).status_code for _ in range(6)]
    assert asks == [202] * 5 + [429]
    owner = TestClient(app, base_url="https://testserver", client=("198.51.100.20", 50000))
    assert forgot(owner).status_code == 202
    assert len(sent) == 6


def test_only_the_three_newest_codes_work(client, db, sent):
    assert register(client).status_code == 201
    user = db.scalar(select(auth.User).where(auth.User.email == EMAIL))
    now = datetime.now(timezone.utc)
    for n in range(4):
        db.add(auth.PasswordResetToken(user_id=user.id, token_hash=auth.code_hash(user, f"00000{n}"), created_at=now + timedelta(seconds=n),
                                       expires_at=now + timedelta(minutes=15)))
    db.flush()
    said = [client.post("/auth/password/verify", json={"email": EMAIL, "code": f"00000{n}"}).status_code for n in range(4)]
    assert said == [400, 200, 200, 200]


def test_an_account_gets_twelve_reset_emails_an_hour(limited, monkeypatch, sent):
    monkeypatch.setattr(auth, "FORGOT_PASSWORD_LIMIT", (100, timedelta(hours=1)))
    assert register(limited).status_code == 201
    assert [forgot(limited).status_code for _ in range(13)] == [202] * 12 + [429]
    assert len(sent) == 12


def test_reset_password_sets_it_signs_out_everywhere_and_signs_in(client, db, sent):
    assert register(client).status_code == 201
    old_cookie = client.cookies["refresh_token"]
    forgot(client)
    res = client.post("/auth/password/reset", json={"token": token_of(client, sent[0]), "password": "new-password-1"})
    assert res.status_code == 200
    assert res.json()["user"]["email"] == EMAIL
    assert login(client).status_code == 401
    assert login(client, password="new-password-1").status_code == 200
    assert refresh(client, old_cookie).status_code == 401
    assert len(events(db, "auth.password_reset")) == 1


def test_password_changes_three_a_day(client, db, monkeypatch, sent):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)  # a local .env may switch them off
    monkeypatch.setattr(auth, "FORGOT_PASSWORD_LIMIT", (100, timedelta(hours=1)))  # this test is about the daily cap
    assert register(client).status_code == 201
    for n in range(3):
        assert forgot(client).status_code == 202 and len(sent) == n + 1, (n, len(sent))
        assert client.post("/auth/password/reset", json={"token": token_of(client, sent[-1]), "password": f"new-password-{n}"}).status_code == 200
    # a fourth link (the hourly email cap would hold back a fourth email, so it's made here)
    user = db.scalar(select(auth.User).where(auth.User.email == EMAIL))
    db.add(auth.PasswordResetToken(user_id=user.id, token_hash=sha256(b"fourth-link").hexdigest(),
                                   expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)))
    db.flush()
    res = client.post("/auth/password/reset", json={"token": "fourth-link", "password": "new-password-3"})
    assert res.status_code == 429
    assert res.json() == {"detail": "too_many_password_changes"}
    assert 0 < int(res.headers["retry-after"]) <= 86400
    # nothing changed, and the link is still good once the day is up
    assert login(client, password="new-password-2").status_code == 200
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", False)
    assert client.post("/auth/password/reset", json={"token": "fourth-link", "password": "new-password-3"}).status_code == 200


def test_a_code_works_once_and_only_for_its_account(client, sent):
    assert register(client).status_code == 201
    forgot(client)
    code = sent[0][1]
    assert verify_code(client, code, "zz-nobody@example.com").json() == {"detail": "invalid_code"}
    # a code isn't a token: sent straight to reset, it's unknown
    assert client.post("/auth/password/reset", json={"token": code, "password": "new-password-1"}).status_code == 400
    token = verify_code(client, code).json()["token"]
    assert verify_code(client, code).status_code == 400  # traded once
    assert client.post("/auth/password/reset", json={"token": token, "password": "new-password-1"}).status_code == 200
    assert login(client, password="new-password-1").status_code == 200


def test_a_code_expires(client, db, sent):
    assert register(client).status_code == 201
    forgot(client)
    db.execute(update(auth.PasswordResetToken).values(expires_at=datetime.now(timezone.utc) - timedelta(minutes=1)))
    assert verify_code(client, sent[0][1]).status_code == 400


def test_wrong_codes_lock_the_account_for_a_while(client, monkeypatch, sent):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)
    monkeypatch.setattr(auth, "FORGOT_PASSWORD_LIMIT", (100, timedelta(hours=1)))  # this test is about wrong codes
    assert register(client).status_code == 201
    forgot(client)
    code = sent[0][1]
    wrong = f"{(int(code) + 1) % 10**6:06d}"
    for _ in range(5):
        assert verify_code(client, wrong).status_code == 400
    # the right code too: otherwise the cap only slows a guesser down
    res = verify_code(client, code)
    assert res.status_code == 429
    assert res.headers["retry-after"] == "900"


def test_wrong_codes_are_limited_per_ip(limited, monkeypatch):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)
    for _ in range(20):
        assert verify_code(limited, "000000", "zz-nobody@example.com").status_code == 400
    assert verify_code(limited, "000000", "zz-nobody@example.com").status_code == 429


def test_verify_validates_its_body(client):
    for code in ("12345", "1234567", "abcdef", ""):
        assert verify_code(client, code).status_code == 422


def test_reset_link_works_once_and_spends_the_others(client, sent):
    assert register(client).status_code == 201
    forgot(client)
    forgot(client)
    first, second = token_of(client, sent[0]), token_of(client, sent[1])
    assert client.post("/auth/password/reset", json={"token": first, "password": "new-password-1"}).status_code == 200
    for token in (first, second, "made-up"):
        res = client.post("/auth/password/reset", json={"token": token, "password": "new-password-2"})
        assert res.status_code == 400
        assert res.json() == {"detail": "invalid_token"}


def test_reset_link_expires(client, db, sent):
    assert register(client).status_code == 201
    forgot(client)
    token = token_of(client, sent[0])
    # the token from the code lives 10 minutes
    db.execute(update(auth.PasswordResetToken).values(expires_at=datetime.now(timezone.utc) - timedelta(minutes=1)))
    res = client.post("/auth/password/reset", json={"token": token, "password": "new-password-1"})
    assert res.status_code == 400


def test_forgot_password_is_limited_per_ip(limited, monkeypatch, sent):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)
    for _ in range(5):
        assert forgot(limited, "zz-nobody@example.com").status_code == 404  # asking about unknown emails counts too
    res = forgot(limited, "zz-nobody@example.com")
    assert res.status_code == 429
    assert res.headers["retry-after"] == "3600"


def test_password_reset_validates_its_bodies(client, sent):
    assert forgot(client, "not-an-email").status_code == 422
    res = client.post("/auth/password/reset", json={"token": "x", "password": "short"})
    assert res.status_code == 422
    assert sent == []


# Two-step sign-in

@pytest.fixture
def codes(client, db, monkeypatch):
    """An account with two-step sign-in on, and the sign-in emails the API would send."""
    mails = []
    monkeypatch.setattr(auth, "send_sign_in_code", lambda *a: mails.append(a))
    token = register(client).json()["access_token"]
    db.execute(update(auth.User).where(auth.User.email == EMAIL).values(email_verified_at=datetime.now(timezone.utc)))
    assert two_step(client, token, True).json()["two_step"] is True
    client.cookies.clear()
    return mails


def two_step(client, token, on, password=PASSWORD):
    return client.put("/auth/two-step", json={"on": on, "current_password": password}, headers={"Authorization": f"Bearer {token}"})


def with_code(client, code, password=PASSWORD):
    return client.post("/auth/login", json={"email": EMAIL, "password": password, "code": code})


def test_two_step_asks_for_the_emailed_code(client, codes):
    res = login(client)
    assert res.status_code == 403 and res.json() == {"detail": "code_needed"}
    assert "set-cookie" not in res.headers
    [(to, code, key, language)] = codes
    assert to == EMAIL and len(code) == 6 and key.startswith("sign-in/") and language == "en"
    assert with_code(client, f"{(int(code) + 1) % 10**6:06d}").json() == {"detail": "invalid_code"}
    # the code is nothing without the password, and says nothing about it
    assert with_code(client, code, "wrong-password").json() == {"detail": "invalid_credentials"}
    res = with_code(client, code)
    assert res.status_code == 200 and client.cookies["refresh_token"]
    assert with_code(client, code).status_code == 400  # works once


def test_a_wrong_password_sends_no_sign_in_code(client, codes):
    assert login(client, password="wrong-password").status_code == 401
    assert codes == []


def test_a_used_sign_in_code_spends_the_others(client, codes):
    login(client)
    login(client)
    first, second = codes[0][1], codes[1][1]
    assert with_code(client, second).status_code == 200
    if first != second:
        assert with_code(client, first).status_code == 400


def test_a_sign_in_code_expires(client, db, codes):
    login(client)
    db.execute(update(auth.SignInCode).values(expires_at=datetime.now(timezone.utc) - timedelta(minutes=1)))
    assert with_code(client, codes[0][1]).status_code == 400


def test_reset_and_sign_in_codes_dont_work_as_each_other(client, codes, sent):
    login(client)
    forgot(client)
    if codes[0][1] != sent[0][1]:
        assert with_code(client, sent[0][1]).status_code == 400
    assert verify_code(client, codes[0][1]).status_code == (200 if codes[0][1] == sent[0][1] else 400)
    # the reset went through the inbox already, so it signs in by itself
    res = client.post("/auth/password/reset", json={"token": token_of(client, sent[0]), "password": "new-password-1"})
    assert res.status_code == 200 and res.json()["user"]["two_step"] is True


def test_wrong_sign_in_codes_lock_only_the_sign_in(client, db, codes, sent, monkeypatch):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)
    login(client)
    wrong = f"{(int(codes[0][1]) + 1) % 10**6:06d}"
    assert [with_code(client, wrong).status_code for _ in range(5)] == [400] * 5
    assert with_code(client, codes[0][1]).status_code == 429  # the right one too
    # a stranger's wrong reset codes are another count, and the password stays right
    assert verify_code(client, wrong).status_code == 400
    assert db.scalar(select(RateLimit.count).where(RateLimit.key.like("login:email:%"))) == 0


def test_an_account_gets_twelve_sign_in_codes_an_hour(client, codes, monkeypatch):
    monkeypatch.setattr(auth.settings, "rate_limits_enabled", True)
    assert [login(client).status_code for _ in range(13)] == [403] * 12 + [429]
    assert len(codes) == 12


def test_two_step_needs_the_password_and_a_confirmed_email(client, db, monkeypatch):
    token = register(client).json()["access_token"]
    assert client.put("/auth/two-step", json={"on": True, "current_password": PASSWORD}).status_code == 401
    assert two_step(client, token, True, "wrong-password").json() == {"detail": "wrong_password"}
    assert two_step(client, token, True).json() == {"detail": "email_unverified"}
    assert login(client).status_code == 200
    user = db.scalar(select(auth.User).where(auth.User.email == EMAIL))
    user.email_verified_at, user.password_hash = datetime.now(timezone.utc), None
    db.flush()
    assert two_step(client, token, True).json() == {"detail": "no_password"}


def test_two_step_turns_off_with_the_password(client, codes):
    login(client)
    token = with_code(client, codes[0][1]).json()["access_token"]
    assert two_step(client, token, False, "wrong-password").status_code == 400
    assert two_step(client, token, False).json()["two_step"] is False
    assert login(client).status_code == 200


def test_a_provider_sign_in_skips_the_code(client, db, linkedin_login):
    res = linkedin_login({"sub": "zz-two-step", "name": "Zz", "email": "zz-two@example.com", "email_verified": True})
    db.execute(update(auth.User).where(auth.User.email == "zz-two@example.com").values(two_step_at=datetime.now(timezone.utc)))
    res = linkedin_login({"sub": "zz-two-step", "name": "Zz", "email": "zz-two@example.com", "email_verified": True})
    assert "refresh_token" in res.headers["set-cookie"] and "error" not in res.headers["location"]


def test_disabled_account_gets_no_email_and_cannot_reset(client, db, sent):
    assert register(client).status_code == 201
    forgot(client)
    token = token_of(client, sent[0])
    db.execute(update(User).where(User.email == EMAIL).values(disabled_at=datetime.now(timezone.utc)))
    assert forgot(client).status_code == 404  # a disabled account is no account
    assert len(sent) == 1  # only the one from before
    assert verify_code(client, sent[0][1]).status_code == 400
    res = client.post("/auth/password/reset", json={"token": token, "password": "new-password-1"})
    assert res.status_code == 400


def linkedin_profile(name):
    return {"sub": f"zz-{name}", "email": f"zz-{name}@example.com", "email_verified": True}


def ips(db, event):
    return [str(row.ip) if row.ip else None for row in events(db, event)]


def test_oauth_sign_up_logs_its_ip_and_a_login_does_not(db, limited, linkedin_login):
    assert linkedin_login(linkedin_profile("oauth-ip"), via=limited).status_code == 302
    assert ips(db, "auth.login") == [LIMITED_IP]
    limited.cookies.clear()
    assert linkedin_login(linkedin_profile("oauth-ip"), via=limited).status_code == 302
    assert set(ips(db, "auth.login")) == {LIMITED_IP, None}  # one transaction, one created_at: no order


def test_oauth_sign_up_shares_the_register_limit(db, client, limited, linkedin_login):
    assert linkedin_login(linkedin_profile("oauth-old")).status_code == 302  # from another IP
    tried(db, "register", 5)
    callback = linkedin_login(linkedin_profile("oauth-new"), via=limited)
    assert callback.headers["location"].endswith("/login?error=oauth_failed&provider=linkedin&reason=rate_limited")
    assert db.scalar(select(User.id).where(User.linkedin_id == "zz-oauth-new")) is None
    # signing in to an existing account isn't a sign-up
    assert linkedin_login(linkedin_profile("oauth-old"), via=limited).cookies.get("refresh_token")


def test_oauth_callback_is_limited_after_ten_failures(db, limited, linkedin_login):
    tried(db, "login", 10)
    db.commit()  # the callback's rollback would otherwise undo these test rows
    callback = linkedin_login(linkedin_profile("oauth-blocked"), via=limited)
    assert callback.headers["location"].endswith("&reason=rate_limited")
    assert "refresh_token" not in callback.cookies
    assert events(db, "auth.login_failed") == []  # the blocked attempt adds no row


def test_failed_oauth_callback_counts_towards_the_limit(db, limited, linkedin_login):
    linkedin_login({"sub": "zz-no-email"}, via=limited)
    assert ips(db, "auth.login_failed") == [LIMITED_IP]
    assert tries(db, "login") == 1
    assert linkedin_login(linkedin_profile("oauth-fine"), via=limited).cookies.get("refresh_token")
    assert tries(db, "login") == 1  # a sign-in that works doesn't count


def test_refresh_is_limited_after_thirty_failures(db, limited):
    limited.cookies.clear()
    assert limited.post("/auth/refresh").status_code == 401
    assert events(db, "auth.refresh_failed") == []  # no cookie: a signed-out visitor
    assert refresh(limited, "not-a-real-token").status_code == 401
    assert ips(db, "auth.refresh_failed") == [LIMITED_IP]
    db.execute(update(RateLimit).where(RateLimit.key == f"refresh:ip:{LIMITED_IP}").values(count=30))
    res = refresh(limited, "not-a-real-token")
    assert res.status_code == 429
    assert res.headers["retry-after"] == "900"


def test_token_responses_are_never_cached(client):
    res = register(client)
    assert res.headers["cache-control"] == "no-store"
    assert login(client).headers["cache-control"] == "no-store"
    assert refresh(client, res.cookies["refresh_token"]).headers["cache-control"] == "no-store"


@pytest.mark.parametrize("username", ["resumes", "templates", "me"])
def test_route_names_are_reserved(client, username):
    assert register(client, username=username).status_code == 422


# Email verification (docs/backend/api.md)

@pytest.fixture
def verify_mails(monkeypatch):
    # the verification emails the API would send, as (to, link, idempotency key, language)
    mails = []
    monkeypatch.setattr(auth, "send_email_verification", lambda *a: mails.append(a))
    return mails


def verify(client, mail):
    return client.post("/auth/email/verify", json={"token": mail[1].split("#token=")[1]})


def test_signup_is_unverified_until_the_emailed_link_is_used(client, db, verify_mails):
    res = register(client, email=EMAIL.upper())
    assert res.json()["user"]["email_verified"] is False
    assert res.json()["user"]["email"] == EMAIL  # stored lowercased
    to, link, key, language = verify_mails[0]
    assert to == EMAIL
    assert link.startswith(f"{auth.settings.frontend_url}/verify-email#token=")
    assert key.startswith("email-verify/")
    assert language == "en"
    assert verify(client, verify_mails[0]).status_code == 204
    assert verify(client, verify_mails[0]).status_code == 204  # a second click changes nothing
    assert len(events(db, "auth.email_verified")) == 1
    bearer = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.get("/me", headers=bearer).json()["email_verified"] is True


def test_verify_rejects_forged_and_stale_tokens(client, db, verify_mails):
    register(client)
    for token in ("made-up", verify_mails[0][1].split("#token=")[1][:-2] + "xx"):
        res = client.post("/auth/email/verify", json={"token": token})
        assert res.status_code == 400
        assert res.json() == {"detail": "invalid_token"}
    # the link names the email it was sent to: after a change it no longer verifies the new one
    db.execute(update(User).where(User.email == EMAIL).values(email="zz-other@example.com"))
    assert verify(client, verify_mails[0]).status_code == 400


def test_resend_sends_until_verified_and_is_capped(client, limited, verify_mails):
    token = register(client).json()["access_token"]
    bearer = {"Authorization": f"Bearer {token}"}
    assert client.post("/auth/email/resend", headers=bearer).status_code == 202
    assert client.post("/auth/email/resend", headers=bearer).status_code == 202
    res = client.post("/auth/email/resend", headers=bearer)  # the sign-up's email counts too
    assert res.status_code == 429
    assert res.headers["retry-after"] == "3600"
    assert len(verify_mails) == 3
    assert client.post("/auth/email/resend").status_code == 401


def test_resend_does_nothing_once_verified(client, verify_mails):
    token = register(client).json()["access_token"]
    verify(client, verify_mails[0])
    assert client.post("/auth/email/resend", headers={"Authorization": f"Bearer {token}"}).status_code == 202
    assert len(verify_mails) == 1


def test_a_reset_link_also_verifies_the_email(client, sent, verify_mails):
    register(client)
    forgot(client)
    res = client.post("/auth/password/reset", json={"token": token_of(client, sent[0]), "password": "new-password-1"})
    assert res.json()["user"]["email_verified"] is True


# Languages (docs/backend/api.md: register's language, the OAuth start's language)

def test_a_portuguese_account_gets_its_emails_and_links_in_portuguese(client, sent, verify_mails):
    assert register(client, language="pt-BR").status_code == 201
    _, link, _, language = verify_mails[0]
    assert language == "pt-BR"
    assert link.startswith(f"{auth.settings.frontend_url}/verify-email?lang=pt-br#token=")
    assert forgot(client).status_code == 202
    _, code, _, language = sent[0]
    assert language == "pt-BR"
    assert code.isdigit()
    assert client.post("/auth/password/reset", json={"token": token_of(client, sent[0]), "password": "new-password-1"}).status_code == 200


def test_oauth_sign_up_takes_the_language_it_started_in_and_a_login_keeps_its_own(db, client, linkedin_login):
    profile = linkedin_profile("oauth-lang")
    assert linkedin_login(profile, params={"language": "pt-BR"}).status_code == 302
    language = lambda: db.scalar(select(User.language).where(User.linkedin_id == "zz-oauth-lang"))  # noqa: E731
    assert language() == "pt-BR"
    # signing in again from an English page doesn't change an existing account
    client.cookies.clear()
    assert linkedin_login(profile, params={"language": "en"}).status_code == 302
    assert language() == "pt-BR"


def test_oauth_sign_up_without_a_language_is_english_and_a_bad_one_is_refused(db, client, linkedin_login):
    assert linkedin_login(linkedin_profile("oauth-nolang")).status_code == 302
    assert db.scalar(select(User.language).where(User.linkedin_id == "zz-oauth-nolang")) == "en"
    monkey = client.get("/auth/linkedin", params={"language": "fr"}, follow_redirects=False)
    assert monkey.status_code == 422


# Usage events (docs/backend/api.md)

def test_sign_up_starts_recording_and_says_where_from(client, db, linkedin_login):
    rows = lambda u: db.scalars(select(Event).where(Event.user_id == u.id).order_by(Event.name)).all()  # noqa: E731
    session = register(client, language="pt-BR", came_from="news.ycombinator.com")
    user = db.scalar(select(User).where(User.email == EMAIL))
    assert session.json()["user"]["preferences"]["usage_events"] is True
    assert sorted([e.name for e in rows(user)]) == ["account.created", "visit"]
    assert rows(user)[0].props == {"method": "email", "language": "pt-BR", "came_from": "news.ycombinator.com"}
    refresh(client, session.cookies["refresh_token"])
    assert len(rows(user)) == 2  # one visit a day
    assert register(client, came_from="https://evil.example/path?q=1").status_code == 422

    client.cookies.clear()
    assert linkedin_login(linkedin_profile("events"), params={"language": "en", "came_from": "github.com"}).status_code == 302
    made = db.scalar(select(User).where(User.linkedin_id == "zz-events"))
    first = next(e for e in rows(made) if e.name == "account.created")
    assert first.props == {"method": "linkedin", "language": "en", "came_from": "github.com"}
