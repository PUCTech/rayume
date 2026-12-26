"""OAuth for the MCP server (docs/backend/mcp.md, step 2): register, authorize, approve, token. Needs Postgres."""

import base64
import secrets
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from urllib.parse import parse_qs, urlparse

import pytest
from sqlalchemy import select

from backend.config import settings
from backend.models import ApiToken, OAuthCode
from test_mcp import HEADERS, client, rpc  # noqa: F401 (fixtures)
from test_renders import auth, db, make_user  # noqa: F401

REDIRECT = "https://claude.ai/api/mcp/auth_callback"


def pkce():
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    return verifier, challenge


def register(client, redirect=REDIRECT, name="Claude"):
    res = client.post("/oauth/register", json={"client_name": name, "redirect_uris": [redirect], "token_endpoint_auth_method": "none"})
    assert res.status_code == 201, res.text
    return res.json()["client_id"]


def approve(client, user, client_id, challenge, redirect=REDIRECT, state="xyz"):
    res = client.post("/oauth/approve", headers=auth(user), json={"client_id": client_id, "redirect_uri": redirect, "code_challenge": challenge, "state": state})
    assert res.status_code == 200, res.text
    query = parse_qs(urlparse(res.json()["redirect_to"]).query)
    assert query["state"] == [state] and res.json()["redirect_to"].startswith(redirect + "?")
    return query["code"][0]


def swap(client, client_id, code, verifier, redirect=REDIRECT):
    return client.post("/oauth/token", data={"grant_type": "authorization_code", "code": code, "redirect_uri": redirect,
                                             "client_id": client_id, "code_verifier": verifier})


def test_discovery_documents(client):
    api = settings.api_public_url.rstrip("/")
    pr = client.get("/.well-known/oauth-protected-resource/mcp").json()
    assert pr["resource"] == f"{api}/mcp" and pr["authorization_servers"] == [api]
    meta = client.get("/.well-known/oauth-authorization-server").json()
    assert meta["code_challenge_methods_supported"] == ["S256"] and meta["registration_endpoint"] == f"{api}/oauth/register"
    res = rpc(client, None, "tools/list")
    assert f'resource_metadata="{api}/.well-known/oauth-protected-resource/mcp"' in res.headers["www-authenticate"]


def test_openai_reads_its_domain_token(client, monkeypatch):
    assert client.get("/.well-known/openai-apps-challenge").status_code == 404
    monkeypatch.setattr(settings, "openai_apps_challenge", "abc-123")
    res = client.get("/.well-known/openai-apps-challenge")
    assert res.text == "abc-123" and res.headers["content-type"].startswith("text/plain")


def test_the_whole_flow_gives_a_token_that_opens_mcp_and_shows_in_settings(client, db):
    user = make_user(db)
    client_id = register(client)
    verifier, challenge = pkce()
    start = client.get("/oauth/authorize", params={"client_id": client_id, "redirect_uri": REDIRECT, "response_type": "code",
                                                   "code_challenge": challenge, "code_challenge_method": "S256", "state": "xyz",
                                                   "resource": f"{settings.api_public_url.rstrip('/')}/mcp"}, follow_redirects=False)
    assert start.status_code == 302 and start.headers["location"].startswith(f"{settings.frontend_url.rstrip('/')}/connect?")
    assert client.get(f"/oauth/clients/{client_id}", params={"redirect_uri": REDIRECT}, headers=auth(user)).json()["client_name"] == "Claude"
    code = approve(client, user, client_id, challenge)
    res = swap(client, client_id, code, verifier)
    assert res.status_code == 200 and res.json()["token_type"] == "Bearer" and res.headers["cache-control"] == "no-store"
    token = res.json()["access_token"]
    assert rpc(client, token, "tools/list").status_code == 200
    assert [t["name"] for t in client.get("/me/tokens", headers=auth(user)).json()] == ["Claude"]


def test_a_wrong_verifier_or_redirect_is_refused_and_spends_the_code(client, db):
    user = make_user(db)
    client_id = register(client)
    verifier, challenge = pkce()
    code = approve(client, user, client_id, challenge)
    assert swap(client, client_id, code, "x" * 50).json() == {"error": "invalid_grant"}
    assert swap(client, client_id, code, verifier).json() == {"error": "invalid_grant"}  # spent by the bad try
    code = approve(client, user, client_id, challenge)
    assert swap(client, client_id, code, verifier, redirect="https://claude.ai/other").json() == {"error": "invalid_grant"}


def test_a_code_used_twice_revokes_its_token(client, db):
    user = make_user(db)
    client_id = register(client)
    verifier, challenge = pkce()
    code = approve(client, user, client_id, challenge)
    token = swap(client, client_id, code, verifier).json()["access_token"]
    assert swap(client, client_id, code, verifier).json() == {"error": "invalid_grant"}
    assert rpc(client, token, "tools/list").status_code == 401


def test_an_expired_code_is_refused(client, db):
    user = make_user(db)
    client_id = register(client)
    verifier, challenge = pkce()
    code = approve(client, user, client_id, challenge)
    db.scalar(select(OAuthCode).order_by(OAuthCode.created_at.desc())).expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db.flush()
    assert swap(client, client_id, code, verifier).json() == {"error": "invalid_grant"}


def test_a_code_is_only_for_the_app_it_was_made_for(client, db):
    user = make_user(db)
    mine, other = register(client), register(client, name="Other")
    verifier, challenge = pkce()
    code = approve(client, user, mine, challenge)
    assert swap(client, other, code, verifier).json() == {"error": "invalid_grant"}


def test_unknown_app_or_redirect_is_never_redirected(client, db):
    client_id = register(client)
    _, challenge = pkce()
    for params in [{"client_id": "rc_nope", "redirect_uri": REDIRECT}, {"client_id": client_id, "redirect_uri": "https://evil.example/cb"}]:
        res = client.get("/oauth/authorize", params={**params, "response_type": "code", "code_challenge": challenge, "code_challenge_method": "S256"}, follow_redirects=False)
        assert res.status_code == 400 and "location" not in res.headers
    user = make_user(db)
    assert client.post("/oauth/approve", headers=auth(user), json={"client_id": client_id, "redirect_uri": "https://evil.example/cb", "code_challenge": challenge}).status_code == 404


@pytest.mark.parametrize("params,error", [
    ({"response_type": "token"}, "unsupported_response_type"),
    ({"code_challenge_method": "plain"}, "invalid_request"),
    ({"resource": "https://someone-else.example/mcp"}, "invalid_target"),
])
def test_other_mistakes_go_back_to_the_app(client, params, error):
    client_id = register(client)
    _, challenge = pkce()
    query = {"client_id": client_id, "redirect_uri": REDIRECT, "response_type": "code", "code_challenge": challenge, "code_challenge_method": "S256", "state": "s1", **params}
    res = client.get("/oauth/authorize", params=query, follow_redirects=False)
    assert res.status_code == 302
    back = parse_qs(urlparse(res.headers["location"]).query)
    assert res.headers["location"].startswith(REDIRECT) and back == {"error": [error], "state": ["s1"], "iss": [settings.api_public_url.rstrip("/")]}


@pytest.mark.parametrize("uri,ok", [
    ("https://chatgpt.com/connector_platform_oauth_redirect", True),
    ("http://localhost:6274/oauth/callback", True),
    ("http://127.0.0.1:33418/callback", True),
    ("cursor://anysphere.cursor-retrieval/oauth/callback", True),
    ("http://evil.example/cb", False),
    ("javascript:alert(1)", False),
    ("data:text/html,hi", False),
    ("https://claude.ai/cb#frag", False),
])
def test_registration_redirect_rules(client, uri, ok):
    res = client.post("/oauth/register", json={"client_name": "X", "redirect_uris": [uri]})
    assert (res.status_code == 201) is ok


def test_approving_needs_a_signed_in_session(client):
    client_id = register(client)
    _, challenge = pkce()
    assert client.post("/oauth/approve", json={"client_id": client_id, "redirect_uri": REDIRECT, "code_challenge": challenge}).status_code == 401


def test_the_token_counts_toward_the_cap(client, db, monkeypatch):
    from backend.routers import tokens
    monkeypatch.setattr(tokens, "MAX_ACTIVE", 1)
    user = make_user(db)
    client.post("/me/tokens", json={"name": "first"}, headers=auth(user))
    client_id = register(client)
    verifier, challenge = pkce()
    code = approve(client, user, client_id, challenge)
    assert swap(client, client_id, code, verifier).json() == {"error": "access_denied"}
    assert db.scalar(select(ApiToken).where(ApiToken.user_id == user.id, ApiToken.name == "Claude")) is None


@pytest.mark.parametrize("asked,ok", [
    ("http://localhost:51789/callback", True),  # Claude Code listens on a new port each time
    ("http://localhost:51789/other", False),
    ("http://127.0.0.1:51789/callback", False),
    ("http://localhost.evil.example:3000/callback", False),
    ("http://evil@localhost:3000/callback", False),
    ("https://localhost:3000/callback", False),
])
def test_a_redirect_to_this_machine_may_change_its_port(client, db, asked, ok):
    user, client_id = make_user(db), register(client, redirect="http://localhost:3118/callback")
    assert client.get(f"/oauth/clients/{client_id}", params={"redirect_uri": asked}, headers=auth(user)).status_code == (200 if ok else 404)
