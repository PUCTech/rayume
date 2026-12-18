"""API tokens (/me/tokens) and the MCP server at /mcp (docs/backend/endpoints/mcp.md). Needs Postgres."""

from contextlib import nullcontext

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from backend import mcp_server
from backend.main import app
from backend.models import ApiToken, JobPosting, Log, Resume, Template
from test_experiences import make_experience
from test_renders import auth, db, make_resume, make_user, new_slug, world  # noqa: F401 (fixtures)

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
        "get_profile", "update_profile", "list_experiences", "add_experience", "list_jobs", "get_job", "save_job",
        "mark_applied", "list_resumes", "get_resume", "create_resume", "change_resume", "get_resume_pdf", "compare_with_master", "list_templates",
        "update_experience", "refine_experience", "reorder_experiences", "import_cv", "regenerate_resume", "rename_resume",
        "duplicate_resume", "list_resume_versions", "get_resume_version", "restore_resume_version", "get_template",
        "set_template", "set_resume_style", "edit_resume", "get_resume_latex", "edit_resume_latex",
    }
    assert tools["list_resumes"]["annotations"]["readOnlyHint"] is True
    assert tools["save_job"]["annotations"]["destructiveHint"] is False
    assert tools["get_resume_pdf"]["annotations"]["readOnlyHint"] is False  # it may queue a render
    assert all("outputSchema" in t for t in tools.values())
    assert all(t.get("title") for t in tools.values())  # Claude labels each step with it, not the function name
    assert tools["mark_applied"]["title"] == "Mark job as applied"
    assert "applied_on" in tools["mark_applied"]["inputSchema"]["required"]  # the server can't know the user's day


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
    assert result["isError"] is True and result["content"][0]["text"].endswith("resume_not_found: call list_resumes for ids")
    assert data(call(client, token, "list_resumes")) == []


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
    assert set(page["templates"][0]) == {"slug", "name", "ats", "layout", "language", "popular"}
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
    assert [e["public_id"] for e in order] == [second.public_id, first.public_id]
    result = call(client, token, "reorder_experiences", experience_ids=[first.public_id])
    assert result["isError"] is True and "invalid_order: send every id" in result["content"][0]["text"]


def test_create_resume_returns_the_one_a_retry_already_wrote(client, db, world, monkeypatch):
    from backend.routers import resumes
    monkeypatch.setattr(resumes, "create_resume", lambda *a, **k: pytest.fail("a retry spent another AI call"))
    token = new_token(client, world.alice)["token"]
    out = data(call(client, token, "create_resume", title=world.resume.title, template=world.tpl.slug))
    assert out["public_id"] == world.resume.public_id


def test_create_resume_writes_a_new_one_for_another_title(client, db, world, monkeypatch):
    from backend.routers import resumes
    monkeypatch.setattr(resumes, "create_resume", lambda body, u, db: resumes.get_resume(world.resume.public_id, u, db))
    token = new_token(client, world.alice)["token"]
    called = data(call(client, token, "create_resume", title="Another title", template=world.tpl.slug))
    assert called["public_id"] == world.resume.public_id  # the stub ran: no match, so it wrote


def test_mark_applied_takes_the_users_day_and_null_undoes_it(client, db, world):
    from datetime import date
    job = JobPosting(user_id=world.alice.id, title="Zz", company="Zz", description="Zz", keywords=[])
    db.add(job)
    db.flush()
    token = new_token(client, world.alice)["token"]
    today = date.today().isoformat()
    out = data(call(client, token, "mark_applied", job_id=job.public_id, applied_on=today, resume_id=world.resume.public_id, resume_version=1))
    assert out["applied_on"] == today and out["sent_resume"]["version"] == 1
    out = data(call(client, token, "mark_applied", job_id=job.public_id, applied_on=None))
    assert out["applied_on"] is None and out["sent_resume"] is None


def test_resume_versions_rename_and_duplicate(client, db, world):
    make_resume(db, world.alice, world.other, version=2)
    token = new_token(client, world.alice)["token"]
    rid = world.resume.public_id
    assert [v["version"] for v in data(call(client, token, "list_resume_versions", resume_id=rid))] == [2, 1]
    assert data(call(client, token, "get_resume_version", resume_id=rid, version=1))["template"] == world.tpl.slug
    restored = data(call(client, token, "restore_resume_version", resume_id=rid, version=1))
    assert restored["version"] == 3 and restored["template"] == world.tpl.slug
    assert data(call(client, token, "rename_resume", resume_id=rid, title="Zz renamed"))["title"] == "Zz renamed"
    copy = data(call(client, token, "duplicate_resume", resume_id=rid))
    assert copy["public_id"] != rid and copy["title"] == "Copy of Zz renamed"
    assert db.query(Resume).filter(Resume.public_id == copy["public_id"]).count() == 1


# ---- the look: template, style, text and LaTeX, written by the client's own model --------------------------------

def test_show_resume_has_a_view(client, db):
    token = new_token(client, make_user(db))["token"]
    tools = {t["name"]: t for t in rpc(client, token, "tools/list").json()["result"]["tools"]}
    uri = tools["get_resume_pdf"]["_meta"]["ui"]["resourceUri"]
    [resource] = [r for r in rpc(client, token, "resources/list").json()["result"]["resources"] if r["uri"] == uri]
    assert resource["mimeType"] == "text/html;profile=mcp-app"
    [content] = rpc(client, token, "resources/read", {"uri": uri}).json()["result"]["contents"]
    # the view calls the look tools itself (Style panel) and sends the chat a message (selected text)
    for used in ("ui/initialize", "tools/call", "set_template", "set_resume_style", "ui/message", "ui/update-model-context"):
        assert used in content["text"]
    assert content["_meta"]["ui"]["csp"]["resourceDomains"] == [mcp_server.PDF_JS_ORIGIN]


def test_set_template_and_style_make_new_versions(client, db, world):
    token = new_token(client, world.alice)["token"]
    out = data(call(client, token, "set_template", template=world.other.slug, resume_id=world.resume.public_id))
    assert out["version"] == 2 and out["template"] == world.other.slug
    out = data(call(client, token, "set_resume_style", resume_id=world.resume.public_id, font="palatino", size="10"))
    assert out["version"] == 3 and out["content"]["setup"] == {"font": "palatino", "size": "10", "margin": None}
    bad = call(client, token, "set_resume_style", resume_id=world.resume.public_id, font="comic-sans")
    assert bad["isError"] is True


def test_edit_resume_saves_the_clients_text_and_keeps_the_style(client, db, world):
    world.resume.content = world.resume.content | {"setup": {"font": "times", "size": None, "margin": None}}
    db.flush()
    token = new_token(client, world.alice)["token"]
    profile = {"name": "Zz Edited", "email": "zz@example.com", "links": []}
    out = data(call(client, token, "edit_resume", resume_id=world.resume.public_id, base_version=1, profile=profile, entries=[]))
    assert out["version"] == 2 and out["content"]["profile"]["name"] == "Zz Edited"
    assert out["content"]["setup"]["font"] == "times"
    stale = call(client, token, "edit_resume", resume_id=world.resume.public_id, base_version=1, profile=profile, entries=[])
    assert stale["isError"] is True and "version_conflict" in stale["content"][0]["text"]


def test_latex_round_trip(client, db, world, monkeypatch):
    from backend import latex
    from backend.compile_client import CompileResult
    monkeypatch.setitem(latex.BODY_TEMPLATES, world.tpl.slug, latex.build_body)
    world.tpl.tex_source = "\\documentclass{article}\n\\begin{document}\n\\input{body}\n\\end{document}"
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
    assert out["version"] == 2 and out["content"]["tex"] == tex
    again = data(call(client, token, "get_resume_latex", resume_id=world.resume.public_id))
    assert again["hand_written"] is True and again["tex"] == tex


def test_compare_with_master_typesets_the_master_like_the_resume(client, db, world, monkeypatch):
    import base64
    from backend import latex
    from backend.compile_client import CompileResult
    from backend.routers import renders
    monkeypatch.setattr(renders, "queue_render", lambda *a, **k: _render("ok", url="https://api.example/files/t").model_copy(update={"template": world.tpl.slug}))
    monkeypatch.setitem(latex.BODY_TEMPLATES, world.tpl.slug, latex.build_body)
    make_experience(db, world.alice, position=1, title="Zz Second job")
    make_experience(db, world.alice, position=0, title="Zz First job")
    world.tpl.tex_source = "\\documentclass{article}\n\\begin{document}\n\\input{body}\n\\end{document}"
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
