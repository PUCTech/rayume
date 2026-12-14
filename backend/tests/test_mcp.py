"""API tokens (/me/tokens) and the MCP server at /mcp (docs/backend/endpoints/mcp.md). Needs Postgres."""

import json
from contextlib import nullcontext

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import mcp_server
from backend.main import app
from backend.models import ApiToken, Log
from test_renders import auth, db, make_user, world  # noqa: F401 (fixtures)

HEADERS = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}


@pytest.fixture
def client(db, monkeypatch):
    # the MCP tools open their own sessions: hand them the test's, so they see its rows and roll back with it
    monkeypatch.setattr(mcp_server, "_session", lambda: nullcontext(db))
    with TestClient(app, client=("127.0.0.1", 50000)) as c:  # with: runs the lifespan, which starts the MCP session manager
        yield c


def new_token(client, user, name="Claude"):
    res = client.post("/me/tokens", json={"name": name}, headers=auth(user))
    assert res.status_code == 201
    return res.json()


def rpc(client, token, method, params=None, id=1):
    headers = dict(HEADERS, **({"Authorization": f"Bearer {token}"} if token else {}))
    return client.post("/mcp/", json={"jsonrpc": "2.0", "id": id, "method": method, "params": params or {}}, headers=headers)


def call(client, token, tool, **arguments):
    res = rpc(client, token, "tools/call", {"name": tool, "arguments": arguments})
    assert res.status_code == 200, res.text
    return res.json()["result"]


def data(result):
    """A tool's answer: a list comes as structured content, an object as JSON text."""
    assert result["isError"] is False, result
    return result["structuredContent"]["result"] if "structuredContent" in result else json.loads(result["content"][0]["text"])


# ---- tokens ---------------------------------------------------------------------------------------------------------

def test_token_is_shown_once_and_stored_hashed(client, db):
    user = make_user(db)
    created = new_token(client, user)
    assert created["token"].startswith("rym_") and created["name"] == "Claude"
    row = db.scalar(select(ApiToken).where(ApiToken.public_id == created["public_id"]))
    assert row.token_hash != created["token"] and created["token"] not in row.token_hash
    listed = client.get("/me/tokens", headers=auth(user)).json()
    assert [t["public_id"] for t in listed] == [created["public_id"]] and "token" not in listed[0]


def test_tokens_are_per_user(client, db):
    alice, bob = make_user(db), make_user(db)
    created = new_token(client, alice)
    assert client.get("/me/tokens", headers=auth(bob)).json() == []
    assert client.delete(f"/me/tokens/{created['public_id']}", headers=auth(bob)).status_code == 404


def test_an_api_token_cannot_manage_tokens_or_call_the_api(client, db):
    token = new_token(client, make_user(db))["token"]
    bearer = {"Authorization": f"Bearer {token}"}
    assert client.post("/me/tokens", json={"name": "x"}, headers=bearer).status_code == 401
    assert client.get("/me", headers=bearer).status_code == 401


def test_token_cap(client, db, monkeypatch):
    from backend.routers import tokens
    monkeypatch.setattr(tokens, "MAX_ACTIVE", 2)
    user = make_user(db)
    first = new_token(client, user)
    new_token(client, user)
    assert client.post("/me/tokens", json={"name": "x"}, headers=auth(user)).json() == {"detail": "too_many_tokens"}
    client.delete(f"/me/tokens/{first['public_id']}", headers=auth(user))
    new_token(client, user)


@pytest.mark.parametrize("name", ["", "x" * 61])
def test_token_name_limits(client, db, name):
    assert client.post("/me/tokens", json={"name": name}, headers=auth(make_user(db))).status_code == 422


# ---- the MCP server -------------------------------------------------------------------------------------------------

@pytest.mark.parametrize("token", [None, "rym_not-a-real-token", "not-even-rym"])
def test_mcp_requires_a_valid_token(client, token):
    res = rpc(client, token, "tools/list")
    assert res.status_code == 401 and res.headers["www-authenticate"].startswith("Bearer")


def test_mcp_refuses_a_session_jwt(client, db):
    user = make_user(db)
    jwt = auth(user)["Authorization"].removeprefix("Bearer ")
    assert rpc(client, jwt, "tools/list").status_code == 401


def test_revoked_token_stops_working(client, db):
    user = make_user(db)
    created = new_token(client, user)
    assert rpc(client, created["token"], "tools/list").status_code == 200
    assert client.delete(f"/me/tokens/{created['public_id']}", headers=auth(user)).status_code == 204
    assert rpc(client, created["token"], "tools/list").status_code == 401


def test_lists_the_tools(client, db):
    token = new_token(client, make_user(db))["token"]
    tools = {t["name"]: t for t in rpc(client, token, "tools/list").json()["result"]["tools"]}
    assert set(tools) == {
        "get_profile", "update_profile", "list_experiences", "add_experience", "list_jobs", "get_job", "save_job",
        "mark_applied", "list_resumes", "get_resume", "create_resume", "change_resume", "get_resume_pdf", "list_templates",
    }
    assert tools["list_resumes"]["annotations"]["readOnlyHint"] is True
    assert tools["save_job"]["annotations"]["destructiveHint"] is False


def test_tools_act_as_the_tokens_user_and_log_without_content(client, db, world):
    token = new_token(client, world.alice)["token"]
    profile = data(call(client, token, "get_profile"))
    assert profile["username"] == world.alice.username
    resumes = data(call(client, token, "list_resumes"))
    assert [r["public_id"] for r in resumes] == [world.resume.public_id]
    log = db.scalars(select(Log).where(Log.user_id == world.alice.id, Log.event == "mcp.call")).all()
    assert {entry.data["tool"] for entry in log} == {"get_profile", "list_resumes"}
    assert all(set(entry.data) == {"tool", "client", "status"} for entry in log)


def test_someone_elses_resume_is_not_found(client, db, world):
    token = new_token(client, world.bob)["token"]
    result = call(client, token, "get_resume", resume_id=world.resume.public_id)
    assert result["isError"] is True and "resume_not_found" in result["content"][0]["text"]
    assert data(call(client, token, "list_resumes")) == []


def test_update_profile_changes_only_what_is_given(client, db):
    user = make_user(db)
    token = new_token(client, user)["token"]
    out = data(call(client, token, "update_profile", profession="Backend developer"))
    assert out["profession"] == "Backend developer" and out["name"] == user.name


def test_bad_arguments_come_back_as_a_tool_error(client, db):
    token = new_token(client, make_user(db))["token"]
    result = call(client, token, "update_profile", name="")
    assert result["isError"] is True and "invalid_arguments" in result["content"][0]["text"]


def test_dns_rebinding_host_is_refused(client, db):
    token = new_token(client, make_user(db))["token"]
    res = client.post("/mcp/", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}},
                      headers=dict(HEADERS, Authorization=f"Bearer {token}", Host="evil.example"))
    assert res.status_code == 421


def test_the_address_without_a_slash_answers_directly(client, db):
    token = new_token(client, make_user(db))["token"]
    res = client.post("/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}},
                      headers=dict(HEADERS, Authorization=f"Bearer {token}"), follow_redirects=False)
    assert res.status_code == 200 and res.json()["result"]["tools"]


def _render(status, url=None, error=None):
    from datetime import datetime, timezone
    from backend.schemas import RenderOut
    now = datetime.now(timezone.utc)
    return RenderOut(kind="pdf", version=1, template="classic", status=status, url=url, error=error, queued_at=now, updated_at=now)


def test_pdf_waits_for_the_render_and_returns_its_link(client, db, world, monkeypatch):
    from backend.routers import renders
    states = iter(["running", "ok"])
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render("queued"))
    monkeypatch.setattr(renders, "get_render", lambda *a, **k: (s := next(states), _render(s, url="https://api.example/files/t" if s == "ok" else None))[1])
    monkeypatch.setattr(mcp_server.time, "sleep", lambda s: None)
    token = new_token(client, world.alice)["token"]
    out = data(call(client, token, "get_resume_pdf", resume_id=world.resume.public_id))
    assert out == {"url": "https://api.example/files/t", "version": 1, "template": "classic"}


@pytest.mark.parametrize("final,message", [("failed", "The renderer is unavailable."), ("queued", "render_still_running")])
def test_pdf_says_why_when_there_is_no_file(client, db, world, monkeypatch, final, message):
    from backend.routers import renders
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render(final, error="The renderer is unavailable." if final == "failed" else None))
    monkeypatch.setattr(renders, "get_render", lambda *a, **k: _render(final))
    monkeypatch.setattr(mcp_server, "PDF_WAIT_SECONDS", 0)
    token = new_token(client, world.alice)["token"]
    result = call(client, token, "get_resume_pdf", resume_id=world.resume.public_id)
    assert result["isError"] is True and message in result["content"][0]["text"]
