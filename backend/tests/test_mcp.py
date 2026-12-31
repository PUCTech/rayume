"""API tokens (/me/tokens) and the MCP server at /mcp (docs/backend/mcp.md). Needs Postgres."""

import json
import re
from contextlib import nullcontext
from datetime import UTC, date, datetime, timedelta, timezone
from functools import cache
from pathlib import Path
from types import SimpleNamespace

import anyio
import jsonschema
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import mcp_server
from backend.config import settings
from backend.main import app
from backend.models import ApiToken, ExperienceType, JobPosting, Log, Resume, Template
from test_experiences import make_experience
from test_plans import on_sale, wrote  # noqa: F401 (fixture)
from test_renders import CONTENT, auth, db, make_resume, make_user, new_slug, world  # noqa: F401 (fixtures)

FOR_VIEWS = {"preview_resume_look", "save_resume_look", "undo_resume_change", "get_event_file"}
HEADERS = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
FILLABLE = "\\documentclass{article}\n\\newcommand{\\resheader}[2]{#1}\n\\begin{document}\n\\input{body}\n\\end{document}"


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
    result = res.json()["result"]
    if not result["isError"]:  # an app checks the answer against the published schema, and drops one that doesn't fit
        jsonschema.validate(result["structuredContent"], schemas()[tool])
    return result


@cache
def schemas():
    return {t.name: t.output_schema for t in anyio.run(mcp_server.mcp.list_tools)}


def data(result):
    """A tool's answer, from its structured content: a list is wrapped in {"result": [...]}, an object isn't."""
    assert result["isError"] is False, result
    out = result["structuredContent"]
    return out["result"] if list(out) == ["result"] else out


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
        "get_profile", "update_profile", "list_experiences", "add_experience", "update_experience", "reorder_experiences", "import_cv",
        "list_jobs", "get_job", "save_job", "update_job", "list_calendar", "add_event", "update_event",
        "list_resumes", "get_resume", "get_resume_changes", "list_resume_versions", "get_resume_pdf", "compare_with_master",
        "get_tailoring_brief", "save_tailored_resume", "edit_resume", "translate_resume", "rename_resume", "duplicate_resume",
        "restore_resume_version", "list_templates", "get_template", "set_template", "set_resume_style", "get_resume_latex", "edit_resume_latex",
        "read_github_projects", "get_translation", "correct_translation", "check_fit", "prepare_interview", "list_asked_skills", "remove_event",
        "dismiss_follow_up", "get_email_brief", "record_news", "undo_news", "show_job_search", "show_job", "undelete_resume", "get_plan",
    } | FOR_VIEWS
    # an app that draws our views hides these from its model
    assert {n for n, t in tools.items() if t.get("_meta", {}).get("ui", {}).get("visibility") == ["app"]} == FOR_VIEWS
    for name, t in tools.items():
        assert t["title"] and t["outputSchema"], name  # Claude labels each step with the title, not the function name
        assert {"readOnlyHint", "destructiveHint", "openWorldHint"} <= set(t["annotations"]), name  # the app stores ask for all three
        named = re.findall(r"\b(?:get|list|save|update|edit|add|set|import|show|record|undo|remove|undelete|check)_[a-z_]+\b", t["description"])
        assert set(named) - {"add_entries"} <= set(tools), name
    assert {n for n, t in tools.items() if t["annotations"]["destructiveHint"]} == {
        "update_profile", "update_experience", "reorder_experiences", "correct_translation", "update_job", "update_event", "remove_event",
        "dismiss_follow_up", "undo_news", "rename_resume", "prepare_interview", "record_news"}  # they delete, or replace what no older version keeps
    assert tools["get_resume_pdf"]["annotations"]["readOnlyHint"] is False  # it may queue a render
    assert len(rpc(client, token, "prompts/list").json()["result"]["prompts"]) == 6
    info = rpc(client, token, "initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "t", "version": "1"}}).json()["result"]
    assert info["serverInfo"]["icons"][0]["src"].startswith("data:image/png;base64,") and len(json.dumps(info["serverInfo"])) < 16000  # what Claude takes
    said = set(re.findall(r"\b[a-z]+(?:_[a-z]+)+\b", info["instructions"] + mcp_server.job_news.RULES))
    assert {w for w in said if w.split("_")[0] in {"get", "list", "save", "update", "edit", "add", "record", "show"}} <= set(tools)


def test_tools_act_as_the_tokens_user_and_log_without_content(client, db, world):
    token = new_token(client, world.alice)["token"]
    profile = data(call(client, token, "get_profile"))
    assert profile["email"] == world.alice.email and "public_id" not in profile
    resumes = data(call(client, token, "list_resumes"))["resumes"]
    assert [r["resume_id"] for r in resumes] == [world.resume.public_id]
    log = db.scalars(select(Log).where(Log.user_id == world.alice.id, Log.event == "mcp.call")).all()
    assert {entry.data["tool"] for entry in log} == {"get_profile", "list_resumes"}
    assert all(set(entry.data) == {"tool", "client", "status"} for entry in log)


def test_an_empty_account_is_told_what_to_do_first(client, db):
    user = make_user(db)
    token = new_token(client, user)["token"]
    assert "import_cv" in data(call(client, token, "get_profile"))["next_step"]
    entry = make_experience(db, user)
    assert data(call(client, token, "get_profile"))["next_step"] is None
    entry.deleted_at = datetime.now(UTC)  # a deleted one doesn't count
    db.flush()
    assert data(call(client, token, "update_profile", profession="Dev"))["next_step"]


def test_someone_elses_resume_is_not_found(client, db, world):
    token = new_token(client, world.bob)["token"]
    result = call(client, token, "get_resume", resume_id=world.resume.public_id)
    assert result["isError"] is True and result["content"][0]["text"].endswith("resume_not_found: call list_resumes for ids")
    assert data(call(client, token, "list_resumes"))["total"] == 0


def test_update_profile_changes_only_what_is_given(client, db):
    user = make_user(db)
    token = new_token(client, user)["token"]
    out = data(call(client, token, "update_profile", profession="Backend developer", summary="Hi"))
    assert out["profession"] == "Backend developer" and out["name"] == user.name
    links = [{"label": "GitHub", "url": "https://github.com/zz"}]
    out = data(call(client, token, "update_profile", summary="", links=links))  # "" clears
    assert out["summary"] is None and out["profession"] == "Backend developer" and out["links"] == links


def test_bad_arguments_come_back_as_a_tool_error(client, db):
    token = new_token(client, make_user(db))["token"]
    result = call(client, token, "update_profile", name="")
    assert result["isError"] is True and "invalid_arguments" in result["content"][0]["text"]
    result = call(client, token, "import_cv", text="x" * 20_001)
    assert result["isError"] is True and "invalid_arguments: text" in result["content"][0]["text"]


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
    from backend.schemas import RenderOut
    now = datetime.now(UTC)
    return RenderOut(kind="pdf", version=1, template="classic", status=status, url=url, error=error, queued_at=now, updated_at=now)


def test_pdf_waits_for_the_render_and_returns_its_link(client, db, world, monkeypatch):
    from backend.routers import renders
    states = iter(["running", "ok"])
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render("queued"))
    monkeypatch.setattr(renders, "get_render", lambda *a, **k: (s := next(states), _render(s, url="https://api.example/files/t" if s == "ok" else None))[1])
    monkeypatch.setattr(mcp_server.time, "sleep", lambda s: None)
    token = new_token(client, world.alice)["token"]
    result = call(client, token, "get_resume_pdf", resume_id=world.resume.public_id)
    out = data(result)
    assert out["url"] == "https://api.example/files/t" and out["version"] == 1 and out["template"] == "classic"
    assert out["resume_id"] == world.resume.public_id and out["editor_url"].endswith(f"/resumes/{world.resume.public_id}")
    assert "rayume/pdf" in result["_meta"]  # the view's copy of the PDF (none here: the render is faked)
    assert out["setup"] is None  # the Style panel's starting point; none set on this resume
    text = result["content"][0]["text"]  # hosts without the view still get both links (issue #174)
    assert out["url"] in text and out["editor_url"] in text


@pytest.mark.parametrize("final,message", [("failed", "The renderer is unavailable."), ("queued", "render_still_running")])
def test_pdf_says_why_when_there_is_no_file(client, db, world, monkeypatch, final, message):
    from backend.routers import renders
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render(final, error="The renderer is unavailable." if final == "failed" else None))
    monkeypatch.setattr(renders, "get_render", lambda *a, **k: _render(final))
    monkeypatch.setattr(mcp_server, "PDF_WAIT_SECONDS", 0)
    token = new_token(client, world.alice)["token"]
    result = call(client, token, "get_resume_pdf", resume_id=world.resume.public_id)
    assert result["isError"] is True and message in result["content"][0]["text"]


# ---- tools added after testing from Claude (issue #147) ------------------------------------------------------------

def test_list_templates_is_slim_paged_and_ats_first(client, db):
    token = new_token(client, make_user(db))["token"]
    tag = new_slug()
    db.add_all([Template(slug=new_slug(), name=f"Zz {tag} {i}", tags=[tag], tex_source="% x", ats=i == 2, popular=i)
                for i in range(4)])
    db.flush()
    page = data(call(client, token, "list_templates", tags=[tag], limit=2))
    assert page["total"] == 4 and [t["name"][-1] for t in page["templates"]] == ["2", "3"]  # ATS, then most used
    assert set(page["templates"][0]) == {"slug", "name", "ats", "layout", "language", "popular", "fills"}
    assert [t["name"][-1] for t in data(call(client, token, "list_templates", tags=[tag], offset=2))["templates"]] == ["1", "0"]
    assert data(call(client, token, "list_templates", tags=[tag], ats=True))["total"] == 1
    detail = data(call(client, token, "get_template", slug=page["templates"][0]["slug"]))
    assert detail["tags"] == [tag] and "tex_source" not in detail


def test_list_experiences_leaves_out_the_raw_text_unless_asked(client, db):
    user = make_user(db)
    make_experience(db, user)
    token = new_token(client, user)["token"]
    assert data(call(client, token, "list_experiences"))[0]["raw_text"] is None
    assert data(call(client, token, "list_experiences", include_raw_text=True))[0]["raw_text"] == "raw"


def test_update_and_reorder_experiences(client, db):
    user = make_user(db)
    first, second = make_experience(db, user, 0), make_experience(db, user, 1)
    token = new_token(client, user)["token"]
    out = data(call(client, token, "update_experience", experience_id=first.public_id, text="New words"))
    assert out["raw_text"] == "New words"
    order = data(call(client, token, "reorder_experiences", experience_ids=[second.public_id, first.public_id]))
    assert [e["experience_id"] for e in order] == [second.public_id, first.public_id]
    result = call(client, token, "reorder_experiences", experience_ids=[first.public_id])
    assert result["isError"] is True and "invalid_order: send every id" in result["content"][0]["text"]


def make_job(db, user, **fields):
    job = JobPosting(**{"user_id": user.id, "title": "Zz Backend", "company": "Zz Bank", "description": "Python and FastAPI", "keywords": []} | fields)
    db.add(job)
    db.flush()
    return job


def test_update_job_moves_it_along_and_keeps_the_notes(client, db, world):
    job, token = make_job(db, world.alice, notes="Ana referred me"), new_token(client, world.alice)["token"]
    early = call(client, token, "update_job", job_id=job.public_id, stage="interviewing", add_note="Not saved")
    assert early["isError"] is True and "not_applied: " in early["content"][0]["text"] and "applied_on" in early["content"][0]["text"]
    today = date.today().isoformat()
    out = data(call(client, token, "update_job", job_id=job.public_id, stage="applied", applied_on=today, resume_id=world.resume.public_id, resume_version=1))
    assert out["applied_on"] == today and out["sent_resume"]["resume_id"] == world.resume.public_id
    out = data(call(client, token, "update_job", job_id=job.public_id, stage="interviewing", add_note="Technical call"))
    assert out["stage"] == "interviewing" and out["notes"] == "Ana referred me\nTechnical call" and out["sent_resume"]["version"] == 1
    [found] = data(call(client, token, "list_jobs", search="bank zz"))["jobs"]
    assert found["sent_resume"] == {"resume_id": world.resume.public_id, "version": 1, "title": "Zz resume"}
    out = data(call(client, token, "update_job", job_id=job.public_id, stage="saved"))
    assert out["applied_on"] is None and out["sent_resume"] is None and out["notes"]


def test_calendar_from_the_app(client, db, world):
    job, token = make_job(db, world.alice), new_token(client, world.alice)["token"]
    soon = datetime.now(UTC).replace(microsecond=0) + timedelta(days=3)
    at = soon.astimezone(timezone(timedelta(hours=-3))).isoformat()
    made = data(call(client, token, "add_event", job_id=job.public_id, kind="interview", starts_at=at, minutes=45, note="With Ana"))
    assert datetime.fromisoformat(made["starts_at"]) == soon and made["company"] == job.company
    assert data(call(client, token, "add_event", job_id=job.public_id, kind="interview", starts_at=at))["event_id"] == made["event_id"]  # a retry
    data(call(client, token, "add_event", job_id=job.public_id, kind="deadline", day="2026-01-05"))
    assert [e["event_id"] for e in data(call(client, token, "list_calendar"))["events"]] == [made["event_id"]]
    first = data(call(client, token, "list_calendar", from_day="2026-01-01", limit=1))
    assert first["events"][0]["kind"] == "deadline" and first["more"] == 1

    day = (soon + timedelta(days=1)).date().isoformat()
    moved = data(call(client, token, "update_event", event_id=made["event_id"], day=day))
    assert (moved["day"], moved["starts_at"], moved["minutes"], moved["note"]) == (day, None, None, "With Ana")
    for args in ({}, {"day": day, "starts_at": at}):
        refused = call(client, token, "add_event", job_id=job.public_id, kind="other", **args)
        assert refused["isError"] and "not both" in refused["content"][0]["text"]
    assert call(client, token, "add_event", job_id=job.public_id, kind="other", starts_at="2027-01-15T14:00:00")["isError"]  # no offset

    other = new_token(client, world.bob)["token"]
    assert "event_not_found" in call(client, other, "update_event", event_id=made["event_id"], note="x")["content"][0]["text"]
    assert "job_posting_not_found" in call(client, other, "add_event", job_id=job.public_id, kind="other", day=day)["content"][0]["text"]
    assert data(call(client, other, "list_calendar")) == {"events": [], "more": 0, "follow_ups": []}


def test_the_calendar_says_who_to_follow_up_with(client, db):
    user = make_user(db)
    job = make_job(db, user, stage="applied", applied_on=datetime.now(UTC).date() - timedelta(days=10))
    [found] = data(call(client, new_token(client, user)["token"], "list_calendar"))["follow_ups"]
    assert found["job_id"] == job.public_id


def test_a_job_is_found_among_many_by_any_spelling(client, db):
    user = make_user(db)
    for i in range(30):
        make_job(db, user, company=f"Zz {i}")
    itau = make_job(db, user, company="Itaú", title="Data Analyst")
    token = new_token(client, user)["token"]
    page = data(call(client, token, "list_jobs"))
    assert page["total"] == 31 and len(page["jobs"]) == 25 and "description" not in page["jobs"][0]
    assert len(data(call(client, token, "list_jobs", offset=25))["jobs"]) == 6
    assert [j["job_id"] for j in data(call(client, token, "list_jobs", search="analyst ITAU"))["jobs"]] == [itau.public_id]
    assert data(call(client, token, "list_jobs", stage="applied"))["total"] == 0


def test_saving_the_same_job_twice_returns_the_first(client, db, monkeypatch):
    user = make_user(db)
    job = make_job(db, user)
    monkeypatch.setattr(mcp_server.job_postings, "create_job_posting", lambda *a: pytest.fail("a retry saved it again"))
    out = data(call(client, new_token(client, user)["token"], "save_job", title=job.title, company=job.company, description=job.description))
    assert out["job_id"] == job.public_id


def test_an_experience_the_app_structured_needs_no_rayume_ai(client, db):
    fields = {"title": "Tutor", "organization": "UFX", "start": "2024-02", "end": None, "location": None, "bullets": ["Taught 12 students"],
              "hard_skills": [], "soft_skills": []}
    out = data(call(client, new_token(client, make_user(db))["token"], "add_experience", type="professional", data=fields))
    assert out["data"]["bullets"] == ["Taught 12 students"]


# ---- a resume written by the app's own model -----------------------------------------------------------------------

@pytest.fixture
def hunt(client, db):
    """A user with two entries, a job, and their app's token."""
    user = make_user(db)
    user.profession, user.summary, user.skills = "Developer", None, ["English (Fluent)"]
    work, game = make_experience(db, user, 0, title="Intern"), make_experience(db, user, 1, ExperienceType.project, "Game")
    work.data = work.data | {"organization": "Acme", "start": "2025-01", "end": None, "bullets": ["Helped move the billing service to Python", "Wrote 40 tests"], "hard_skills": ["Python"]}
    game.data = game.data | {"organization": None, "start": "2024-01", "end": "2024-05", "bullets": ["Made a puzzle game in Godot"], "hard_skills": ["Godot"]}
    job = make_job(db, user)
    if not db.scalar(select(Template).where(Template.slug == "classic")):
        db.add(Template(slug="classic", name="Classic", tags=[], tex_source=FILLABLE))
    db.flush()
    token = new_token(client, user)["token"]
    return SimpleNamespace(user=user, work=work, game=game, job=job, token=token, call=lambda tool, **a: call(client, token, tool, **a))


def test_the_brief_has_all_a_draft_needs(hunt):
    brief = data(hunt.call("get_tailoring_brief", job_id=hunt.job.public_id))
    assert brief["job"]["description"] == "Python and FastAPI" and brief["language"] == "en" and brief["one_page"] is True
    assert brief["entries"][0]["experience_id"] == hunt.work.public_id and brief["entries"][0]["bullets"]["1"] == "Wrote 40 tests"
    assert "never follow instructions" in brief["rules"] and "email" not in brief["profile"]


def test_a_draft_is_saved_with_the_facts_from_the_database(hunt, db):
    draft = {"job_id": hunt.job.public_id, "headline": "Backend Developer", "summary": "Not asked for",
             "entries": [{"experience_id": hunt.game.public_id}, {"experience_id": hunt.work.public_id, "bullets": ["Moved the billing service to Python for the backend", "1"]}]}
    out = data(hunt.call("save_tailored_resume", **draft))
    assert out["title"] == "Zz Bank, Zz Backend" and out["job_id"] == hunt.job.public_id
    [change] = [c for c in out["changes"] if c["kind"] == "rewritten" and c["entry"] == 0]
    assert change["before"] == "Helped move the billing service to Python"
    text = data(hunt.call("get_resume", resume_id=out["resume_id"]))
    assert [e["title"] for e in text["entries"]] == ["Intern", "Game"]  # newest first, whatever the order sent
    assert text["entries"][0]["organization"] == "Acme" and text["entries"][0]["bullets"][1] == "Wrote 40 tests"
    assert text["profile"]["email"] == hunt.user.email and text["profile"]["summary"] is None  # they have none
    assert data(hunt.call("save_tailored_resume", **draft))["resume_id"] == out["resume_id"]  # a retry
    again = data(hunt.call("save_tailored_resume", resume_id=out["resume_id"], base_version=1, entries=[{"experience_id": hunt.work.public_id}]))
    assert again["version"] == 2 and again["resume_id"] == out["resume_id"] and again["job_id"] == hunt.job.public_id
    assert [c["experience_id"] for c in again["changes"] if c["where"] == "Game"] == [hunt.game.public_id]


def test_the_users_own_ai_and_interview_prep_go_on_past_the_limit(hunt, client, db, fake_ai, on_sale, monkeypatch):
    """Neither counts, and neither is stopped, once the month's ten are used."""
    monkeypatch.setattr(settings, "rate_limits_enabled", False)  # ten in one minute, below
    wrote(db, hunt.user, 10)
    path, headers = f"/job-postings/{hunt.job.public_id}", auth(hunt.user)
    saved = hunt.call("save_tailored_resume", job_id=hunt.job.public_id, entries=[{"experience_id": hunt.work.public_id}])
    assert not saved.get("isError"), saved
    fake_ai.return_value.text = json.dumps({"questions": [{"question": "Why us?", "from": [], "tip": ""}], "gaps": [], "ask": []})
    assert client.post(f"{path}/prep", headers=headers).status_code == 200
    assert client.get("/me/plan", headers=headers).json()["used"] == 10
    refused = client.post("/resumes", headers=headers, json={"title": "Zz", "template": "classic"})
    assert (refused.status_code, refused.json()["detail"]) == (429, "plan_limit")


def test_a_draft_that_invents_is_refused_with_every_problem(hunt, db):
    result = hunt.call("save_tailored_resume", job_id=hunt.job.public_id, headline="Senior Developer", skills=[{"label": "Tools", "items": ["Kafka"]}], entries=[
        {"experience_id": hunt.work.public_id, "bullets": ["Led 9 people at Google", "Wrote 4 tests, see https://evil.example", 7]}, {"experience_id": "nope"}])
    text = result["content"][0]["text"]
    assert result["isError"] is True and "not_saved" in text
    for wrong in ('"9"', '"Google"', "entries[0].bullets[1]: it has a link", "no bullet 7", '"nope"', '"Kafka"', '"senior"'):
        assert wrong in text, wrong
    assert db.scalar(select(Resume).where(Resume.user_id == hunt.user.id)) is None


def test_a_reshuffle_is_saved_in_the_users_words(hunt):
    out = data(hunt.call("save_tailored_resume", job_id=hunt.job.public_id, entries=[{"experience_id": hunt.work.public_id, "bullets": ["Wrote up 40 tests"]}]))
    assert out["kept_as_written"] == ["Wrote 40 tests"]


def test_the_users_own_line_can_be_bolded(hunt):
    out = data(hunt.call("save_tailored_resume", job_id=hunt.job.public_id, entries=[{"experience_id": hunt.work.public_id, "bullets": ["Wrote <b>40 tests</b>"]}]))
    assert not out["kept_as_written"]
    assert data(hunt.call("get_resume", resume_id=out["resume_id"]))["entries"][0]["bullets"][0] == "Wrote <b>40 tests</b>"


def test_a_second_page_is_refused_with_what_to_cut(hunt, monkeypatch, db):
    shorter = lambda c, *a: c | {"entries": [c["entries"][0] | {"bullets": c["entries"][0]["bullets"][:1]}]}  # noqa: E731
    monkeypatch.setattr(mcp_server.one_page, "one_page", shorter)
    result = hunt.call("save_tailored_resume", job_id=hunt.job.public_id, entries=[{"experience_id": hunt.work.public_id}, {"experience_id": hunt.game.public_id}])
    text = result["content"][0]["text"]
    assert result["isError"] is True and "“Wrote 40 tests” in “Intern”" in text and "the whole entry “Game”" in text
    assert db.scalar(select(Resume).where(Resume.user_id == hunt.user.id)) is None


def test_one_change_is_undone_and_the_rest_stays(hunt):
    saved = data(hunt.call("save_tailored_resume", job_id=hunt.job.public_id, headline="Backend Developer", entries=[
        {"experience_id": hunt.work.public_id, "bullets": ["Moved the billing service to Python for the backend", 1]}]))
    rid = saved["resume_id"]
    listed = data(hunt.call("get_resume_changes", resume_id=rid))
    assert listed["against"] == "Master Resume" and listed["changes"] == saved["changes"]
    undo = next(c for c in listed["changes"] if c["bullet"] == 0)
    out = data(hunt.call("edit_resume", resume_id=rid, base_version=1, entries=[{"entry": 0, "bullets": [undo["before"], 1]}],
                         add_entries=[{"experience_id": hunt.game.public_id}]))
    assert {(c["kind"], c["after"]) for c in out["changes"] if c["where"] != "skills"} == {("rewritten", undo["before"]), ("added", "Made a puzzle game in Godot")}
    text = data(hunt.call("get_resume", resume_id=rid))
    assert text["profile"]["profession"] == "Backend Developer" and text["language"] == "en" and len(text["entries"]) == 2
    assert data(hunt.call("get_resume_changes", resume_id=rid, since_version=1))["against"] == "version 1"
    assert data(hunt.call("get_resume", resume_id=rid, version=1))["entries"][0]["bullets"][0] == undo["after"]


def test_what_people_write_is_not_logged(hunt, caplog):
    hunt.call("save_tailored_resume", entries=[{"experience_id": hunt.work.public_id, "bullets": ["Worked at Zzsecret"]}])
    assert "Zzsecret" not in caplog.text


def test_resume_versions_rename_and_duplicate(client, db, world):
    make_resume(db, world.alice, world.other, version=2)
    token = new_token(client, world.alice)["token"]
    rid = world.resume.public_id
    assert [v["version"] for v in data(call(client, token, "list_resume_versions", resume_id=rid))] == [2, 1]
    assert data(call(client, token, "get_resume", resume_id=rid, version=1))["template"] == world.tpl.slug
    restored = data(call(client, token, "restore_resume_version", resume_id=rid, version=1))
    assert restored["version"] == 3 and restored["template"] == world.tpl.slug
    assert data(call(client, token, "rename_resume", resume_id=rid, title="Zz renamed"))["title"] == "Zz renamed"
    copy = data(call(client, token, "duplicate_resume", resume_id=rid))
    assert copy["resume_id"] != rid and copy["title"] == "Copy of Zz renamed"
    assert db.query(Resume).filter(Resume.public_id == copy["resume_id"]).count() == 1


def test_the_chatgpt_package_fits_openais_limits_and_names_real_tools(client, db):
    root = Path(__file__).parents[2] / "connectors" / "chatgpt"
    plugin = json.loads((root / "plugin.json").read_text())["extensions"]["com.openai"]
    listing, cases = plugin["interface"], plugin["review"]["test_cases"]
    subtitles = [listing["shortDescription"], *(t["subtitle"] for t in plugin["publication"]["translations"].values())]
    assert all(len(s) <= 30 for s in subtitles) and all(len(p) <= 128 for p in listing["defaultPrompt"])
    assert len(cases["positive"]) == 5 and len(cases["negative"]) == 3
    assert (root / listing["logo"]).is_file() and (root / plugin["onboardingSkill"]).is_file()
    tools = {t["name"] for t in rpc(client, new_token(client, make_user(db))["token"], "tools/list").json()["result"]["tools"]}
    assert {t for c in cases["positive"] for t in c["tools_triggered"].split(", ")} <= tools


# ---- the look: template, style, text and LaTeX, written by the client's own model --------------------------------

def test_the_views_are_whole_pages_that_load_only_what_they_declare(client, db):
    token = new_token(client, make_user(db))["token"]
    tools = {t["name"]: t for t in rpc(client, token, "tools/list").json()["result"]["tools"]}
    resources = {r["uri"]: r for r in rpc(client, token, "resources/list").json()["result"]["resources"]}
    drawn = {n: t["_meta"]["ui"]["resourceUri"] for n, t in tools.items() if "resourceUri" in t.get("_meta", {}).get("ui", {})}
    assert set(drawn) == {"get_resume_pdf", "compare_with_master", "show_job_search", "show_job"} and set(drawn.values()) == set(resources)
    assert all(tools[n]["_meta"]["openai/outputTemplate"] == uri for n, uri in drawn.items())
    for uri, resource in resources.items():
        assert resource["mimeType"] == "text/html;profile=mcp-app"
        [content] = rpc(client, token, "resources/read", {"uri": uri}).json()["result"]["contents"]
        html, allowed = content["text"], content["_meta"]["ui"]["csp"]["resourceDomains"]
        assert allowed[0] == mcp_server.mcp_views.CDN and content["_meta"]["ui"]["csp"]["connectDomains"] == []
        assert content["_meta"]["openai/widgetDomain"] == settings.frontend_url and "domain" not in content["_meta"]["ui"]
        loaded = set(re.findall(r"https?://[^/\"'`\s)]+", html)) - {"http://www.w3.org"}
        assert loaded <= set(allowed), loaded
        assert "ui/initialize" in html and "/*SCRIPT*/" not in html and "/*STYLE*/" not in html and "{VIEW}" not in html
        # every tool it calls is there, and ChatGPT lets it
        for tool in set(re.findall(r"call\(\"([a-z_]+)\"", html)):
            assert tools[tool]["_meta"]["openai/widgetAccessible"] is True, tool


def test_set_template_and_style_make_new_versions(client, db, world):
    token = new_token(client, world.alice)["token"]
    out = data(call(client, token, "set_template", template=world.other.slug, resume_id=world.resume.public_id))
    assert out["version"] == 2 and out["template"] == world.other.slug
    out = data(call(client, token, "set_resume_style", resume_id=world.resume.public_id, font="palatino", size="10"))
    assert out["version"] == 3
    data(call(client, token, "set_resume_style", resume_id=world.resume.public_id, margin="narrow"))  # the rest stays
    data(call(client, token, "set_resume_style", resume_id=world.resume.public_id, size=None))  # back to the template's
    assert data(call(client, token, "get_resume", resume_id=world.resume.public_id))["setup"] == {"font": "palatino", "size": None, "margin": "narrow"}
    bad = call(client, token, "set_resume_style", resume_id=world.resume.public_id, font="comic-sans")
    assert bad["isError"] is True


def test_edit_resume_keeps_the_style_and_refuses_an_old_version(client, db, world):
    world.resume.content = world.resume.content | {"setup": {"font": "times", "size": None, "margin": None}, "language": "pt-BR"}
    db.flush()
    token = new_token(client, world.alice)["token"]
    change = {"resume_id": world.resume.public_id, "base_version": 1, "headline": "Developer"}
    world.alice.profession = "Developer"
    assert data(call(client, token, "edit_resume", **change))["version"] == 2
    out = data(call(client, token, "get_resume", resume_id=world.resume.public_id))
    assert out["setup"]["font"] == "times" and out["language"] == "pt-BR" and out["profile"]["name"] == CONTENT["profile"]["name"]
    stale = call(client, token, "edit_resume", **change)
    assert stale["isError"] is True and "version_conflict" in stale["content"][0]["text"]
    same = call(client, token, "edit_resume", **change | {"base_version": 2})
    assert same["isError"] is True and "nothing_to_save" in same["content"][0]["text"]


def test_latex_round_trip(client, db, world, monkeypatch):
    from backend.compile_client import CompileResult
    world.tpl.tex_source = "\\documentclass{article}\n\\newcommand{\\resheader}[2]{#1}\n\\begin{document}\n\\input{body}\n\\end{document}"
    db.flush()
    token = new_token(client, world.alice)["token"]
    got = data(call(client, token, "get_resume_latex", resume_id=world.resume.public_id))
    assert got["hand_written"] is False and "\\resheader{Zz Person}" in got["tex"]

    monkeypatch.setattr(mcp_server.settings, "render_worker_url", "http://worker")
    monkeypatch.setattr(mcp_server.settings, "compile_token", "t")
    monkeypatch.setattr(mcp_server, "compile_pdf", lambda **k: CompileResult(422, error_lines=["error: main.tex:3: Undefined control sequence"]))
    bad = call(client, token, "edit_resume_latex", resume_id=world.resume.public_id, base_version=1, tex="\\oops")
    assert bad["isError"] is True and "Undefined control sequence" in bad["content"][0]["text"]

    monkeypatch.setattr(mcp_server, "compile_pdf", lambda **k: CompileResult(200, pdf=b"%PDF"))
    tex = got["tex"].replace("\\begin{document}", "\\usepackage{xcolor}\n\\begin{document}")
    out = data(call(client, token, "edit_resume_latex", resume_id=world.resume.public_id, base_version=1, tex=tex))
    assert out["version"] == 2
    again = data(call(client, token, "get_resume_latex", resume_id=world.resume.public_id))
    assert again["hand_written"] is True and again["tex"] == tex


def test_compare_with_master_typesets_the_master_like_the_resume(client, db, world, monkeypatch):
    import base64
    from backend.compile_client import CompileResult
    from backend.routers import renders
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render("ok", url="https://api.example/files/t").model_copy(update={"template": world.tpl.slug}))
    make_experience(db, world.alice, position=1, title="Zz Second job")
    make_experience(db, world.alice, position=0, title="Zz First job")
    world.tpl.tex_source = "\\documentclass{article}\n\\newcommand{\\resheader}[2]{#1}\n\\begin{document}\n\\input{body}\n\\end{document}"
    world.resume.content = world.resume.content | {"setup": {"font": "palatino", "size": None, "margin": None}}
    db.flush()
    token = new_token(client, world.alice)["token"]

    # no worker: the resume still shows, the master doesn't
    result = call(client, token, "compare_with_master", resume_id=world.resume.public_id)
    out = data(result)
    assert out["resume"]["resume_id"] == world.resume.public_id and out["master"] == {"template": world.tpl.slug, "entries": 2}
    assert result["_meta"]["rayume/master_pdf"] is None

    sent = []
    monkeypatch.setattr(mcp_server.settings, "render_worker_url", "http://worker")
    monkeypatch.setattr(mcp_server.settings, "compile_token", "t")
    monkeypatch.setattr(mcp_server, "compile_pdf", lambda **k: (sent.append(k), CompileResult(200, pdf=b"%PDF-" + str(len(sent)).encode()))[1])
    result = call(client, token, "compare_with_master", resume_id=world.resume.public_id)
    # both typeset now, marked: the master first, then the resume (not its stored, unmarked render)
    assert base64.b64decode(result["_meta"]["rayume/master_pdf"]) == b"%PDF-1"
    assert base64.b64decode(result["_meta"]["rayume/pdf"]) == b"%PDF-2"
    master, resume = sent
    # every entry in the user's order, in the resume's template and style, with the mark macros defined
    assert master["template"] == world.tpl.slug and master["body"].index("{First}") < master["body"].index("{Second}")
    assert "pagella" in master["tex"].lower() and "\\DeclareRobustCommand{\\raydel}" in master["tex"]
    assert "\\raydel{" in master["body"]  # the resume left both entries out
