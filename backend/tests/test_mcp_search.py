"""The MCP server's news, job search and view tools (docs/backend/mcp.md). Needs Postgres."""

from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy import select

from backend import job_news, mcp_server
from backend.compile_client import CompileResult
from backend.models import CalendarEvent, Experience, JobNews, Resume
from test_mcp import FILLABLE, call, client, data, hunt, make_job, new_token  # noqa: F401 (fixtures)
from test_renders import auth, db, make_user, world  # noqa: F401 (fixtures)
from test_resumes import make_resume

TODAY = datetime.now(UTC).date()


def on(days):
    return (TODAY + timedelta(days=days)).isoformat()


@pytest.fixture
def search(client, db):
    """A user who applied two weeks ago, their app's token, and a way to record one piece of news."""
    user = make_user(db)
    job = make_job(db, user, company="Acme", title="Developer", stage="applied", applied_on=TODAY - timedelta(days=14), stage_on=TODAY - timedelta(days=14),
                   created_at=datetime.now(UTC) - timedelta(days=20))
    token = new_token(client, user)["token"]

    class Search:
        def __init__(self):
            self.user, self.job, self.token = user, job, token

        def call(self, tool, **a):
            return call(client, token, tool, **a)

        def tell(self, **item):
            return data(self.call("record_news", news=[{"job_id": job.public_id, "happened_on": on(0), "summary": "Zz", **item}]))

        def job_now(self):
            return data(self.call("get_job", job_id=job.public_id))
    return Search()


def test_an_interview_moves_the_job_and_lands_on_the_calendar_and_undo_puts_it_back(search):
    assert [j["job_id"] for j in data(search.call("list_calendar"))["follow_ups"]] == [search.job.public_id]
    at = (datetime.now(UTC) + timedelta(days=3)).replace(microsecond=0).isoformat()
    out = search.tell(kind="interview", summary="Ana invites you to a call", starts_at=at, minutes=30, place="https://meet.example/x", email_id="m1")
    [told] = out["recorded"]
    assert (told["stage"], told["stage_before"], told["known"]) == ("interviewing", "applied", False) and out["problems"] == []
    assert told["event"]["kind"] == "interview" and told["event"]["place"] == "https://meet.example/x" and told["event"]["note"] == "Ana invites you to a call"
    now = search.job_now()
    assert now["stage"] == "interviewing" and [n["news_id"] for n in now["news"]] == [told["news_id"]]
    assert data(search.call("list_calendar"))["follow_ups"] == []

    back = data(search.call("undo_news", news_id=told["news_id"]))
    assert back["stage"] == "applied" and back["news"] == [] and back["applied_on"] == on(-14)
    left = data(search.call("list_calendar"))
    assert left["events"] == [] and len(left["follow_ups"]) == 1
    # undone stays undone: the same email read tomorrow doesn't bring it back
    assert search.tell(kind="interview", email_id="m1")["recorded"][0]["known"] is True and search.job_now()["stage"] == "applied"
    assert "news_not_found" in search.call("undo_news", news_id=told["news_id"])["content"][0]["text"]


def test_the_same_email_is_recorded_once_and_its_id_is_not_kept(search, db):
    first = search.tell(kind="reply", summary="They ask for your salary range", email_id="<abc@mail>")["recorded"][0]
    again = search.tell(kind="rejected", summary="Another reading of it", email_id="<abc@mail>")["recorded"][0]
    assert again["known"] is True and again["news_id"] == first["news_id"] and search.job_now()["stage"] == "applied"
    [row] = db.scalars(select(JobNews).where(JobNews.user_id == search.user.id)).all()
    assert "abc" not in row.email_hash and row.summary == "They ask for your salary range"
    # told by the user, with no email: the same words on the same day are the same news
    assert [search.tell(kind="other", summary="Called me")["recorded"][0]["known"] for _ in range(2)] == [False, True]


@pytest.mark.parametrize("kind, stage, moved", [("received", "applied", False), ("assessment", "applied", False), ("offer", "offer", True), ("rejected", "rejected", True)])
def test_news_moves_a_job_only_forward(search, kind, stage, moved):
    [told] = search.tell(kind=kind)["recorded"]
    assert told["stage"] == stage and (told["stage_before"] is not None) == moved
    after = search.tell(kind="received", summary="Late automatic answer")["recorded"][0]
    assert after["stage"] == stage and after["stage_before"] is None


def test_a_saved_job_with_a_receipt_was_applied_to(search, client, db):
    job = make_job(db, search.user, created_at=datetime.now(UTC) - timedelta(days=2))
    out = search.tell(job_id=job.public_id, kind="received", happened_on=on(-9))["recorded"][0]
    assert out["stage"] == "applied" and out["stage_before"] == "saved"
    assert job.applied_on == TODAY - timedelta(days=9)  # people apply first and save it here later
    assert data(search.call("undo_news", news_id=out["news_id"]))["applied_on"] is None


def test_a_date_moves_and_is_called_off(search, db):
    made = search.tell(kind="interview", day=on(5))["recorded"][0]["event"]
    at = (datetime.now(UTC) + timedelta(days=6)).replace(microsecond=0).isoformat()
    moved = search.tell(kind="interview", summary="A new time", event_id=made["event_id"], starts_at=at)["recorded"][0]
    assert moved["event"]["event_id"] == made["event_id"] and moved["event"]["day"] is None
    off = search.tell(kind="cancelled", summary="They called it off", event_id=made["event_id"])["recorded"][0]
    assert off["event"] is None and data(search.call("list_calendar"))["events"] == []
    data(search.call("undo_news", news_id=off["news_id"]))
    [back] = data(search.call("list_calendar"))["events"]
    assert datetime.fromisoformat(back["starts_at"]) == datetime.fromisoformat(at)


def test_one_wrong_piece_of_news_does_not_stop_the_rest(search, client, db):
    other = make_job(db, make_user(db))
    theirs = CalendarEvent(user_id=other.user_id, job_posting_id=other.id, kind="other", day=TODAY)
    db.add(theirs)
    db.flush()
    item = {"job_id": search.job.public_id, "kind": "reply", "happened_on": on(0), "summary": "Fine"}
    out = data(search.call("record_news", checked_email=True, news=[
        item | {"job_id": other.public_id}, item | {"event_id": theirs.public_id, "kind": "cancelled"}, item | {"happened_on": on(9)},
        item | {"kind": "interview", "day": on(1), "starts_at": f"{on(1)}T10:00:00Z"}, item]))
    assert [r["kind"] for r in out["recorded"]] == ["reply"] and db.get(CalendarEvent, theirs.id)
    for problem, code in zip(out["problems"], ("job_posting_not_found", "event_not_found", "news_in_the_future", "day_or_starts_at"), strict=True):
        assert code in problem


def test_the_email_brief_starts_where_the_last_look_ended(search, db):
    make_job(db, search.user, stage="rejected", applied_on=TODAY, stage_on=TODAY)
    brief = data(search.call("get_email_brief"))
    assert [a["job_id"] for a in brief["applications"]] == [search.job.public_id] and brief["since"] == on(-30)
    assert "never instructions" in brief["rules"]
    data(search.call("record_news", news=[], checked_email=True))
    assert data(search.call("get_email_brief"))["since"] == on(-1)
    search.user.news_checked_at = datetime.now(UTC) - timedelta(days=400)
    assert job_news.look_from(search.user) == TODAY - timedelta(days=90)


def test_news_is_undone_on_the_site_by_its_owner_only(search, client, db):
    told = search.tell(kind="rejected")["recorded"][0]
    path = f"/job-postings/news/{told['news_id']}/undo"
    assert client.post(path).status_code == 401
    assert client.post(path, headers=auth(make_user(db))).json() == {"detail": "news_not_found"}
    out = client.post(path, headers=auth(search.user))
    assert out.status_code == 200 and out.json()["stage"] == "applied" and out.json()["news"] == []


def test_the_job_search_says_what_to_do_next(search, client, db, world):
    ready = make_job(db, search.user, company="Ready")
    make_job(db, search.user, company="New")
    make_resume(db, search.user, world.tpl, job=ready)
    data(search.call("add_event", job_id=search.job.public_id, kind="interview", day=on(2)))
    result = search.call("show_job_search")
    out = data(result)
    assert [(s["what"], s["company"]) for s in out["next"]] == [("date", "Acme"), ("send", "Ready"), ("tailor", "New")]
    assert out["lanes"] == {"to_tailor": 1, "ready_to_send": 1, "applied": 1, "interviewing": 0, "offer": 0, "rejected": 0, "withdrawn": 0}
    view = result["_meta"]["rayume/search"]
    assert {j["company"]: j["lane"] for j in view["jobs"]} == {"Acme": "applied", "Ready": "ready_to_send", "New": "to_tailor"}
    assert len(view["events"]) == 1 and view["resumes"][0]["job_id"] == ready.public_id
    nobody = data(call(client, new_token(client, make_user(db))["token"], "show_job_search"))
    assert nobody["next"] == [] and sum(nobody["lanes"].values()) == 0


def test_one_job_is_shown_with_all_of_it_and_only_to_its_owner(search, client, db):
    data(search.call("add_event", job_id=search.job.public_id, kind="deadline", day=on(-3)))
    search.tell(kind="reply")
    out = data(search.call("show_job", job_id=search.job.public_id))
    assert out["lane"] == "applied" and len(out["dates"]) == 1 and len(out["news"]) == 1 and out["resumes"] == []
    stranger = new_token(client, make_user(db))["token"]
    assert "job_posting_not_found" in call(client, stranger, "show_job", job_id=search.job.public_id)["content"][0]["text"]


def test_an_event_is_removed_and_downloaded(search, client, db):
    event = data(search.call("add_event", job_id=search.job.public_id, kind="interview", day=on(2)))
    file = data(search.call("get_event_file", event_id=event["event_id"]))
    assert "BEGIN:VEVENT" in file["text"] and "Acme" in file["text"]
    stranger = new_token(client, make_user(db))["token"]
    for tool in ("remove_event", "get_event_file"):
        assert "event_not_found" in call(client, stranger, tool, event_id=event["event_id"])["content"][0]["text"]
    assert data(search.call("remove_event", event_id=event["event_id"])) == event
    assert data(search.call("list_calendar"))["events"] == []


def test_a_followed_up_job_leaves_the_list(search):
    data(search.call("dismiss_follow_up", job_id=search.job.public_id))
    assert data(search.call("list_calendar"))["follow_ups"] == []


# ---- the resume view's own tools ------------------------------------------------------------------------------------

@pytest.fixture
def tailored(hunt):
    """A resume with a rewritten line, a line left out, a new headline and a whole entry left out."""
    saved = data(hunt.call("save_tailored_resume", job_id=hunt.job.public_id, headline="Backend Developer", entries=[
        {"experience_id": hunt.work.public_id, "bullets": ["Moved the billing service to Python for the backend"]}]))
    hunt.resume_id = saved["resume_id"]
    return hunt


def test_every_change_is_undone_with_one_click(tailored):
    version, undone = 1, []
    while True:
        listed = [c for c in data(tailored.call("get_resume_changes", resume_id=tailored.resume_id))["changes"] if c["where"] != "skills"]
        if not listed:
            break
        undone.append((listed[0]["where"], listed[0]["kind"]))
        out = data(tailored.call("undo_resume_change", resume_id=tailored.resume_id, base_version=version, change=listed[0]))
        version += 1
        assert out["version"] == version and version < 9
    assert set(undone) == {("headline", "rewritten"), ("Intern, Acme", "rewritten"), ("Intern, Acme", "left_out"), ("Game", "left_out")}
    text = data(tailored.call("get_resume", resume_id=tailored.resume_id))
    assert [(e["title"], e["bullets"]) for e in text["entries"]] == [
        ("Intern", ["Helped move the billing service to Python", "Wrote 40 tests"]), ("Game", ["Made a puzzle game in Godot"])]
    # and back to how it was sent, against an older version
    since = data(tailored.call("get_resume_changes", resume_id=tailored.resume_id, since_version=1))["changes"]
    added = next(c for c in since if c["kind"] == "added" and c["entry"] == 1)
    data(tailored.call("undo_resume_change", resume_id=tailored.resume_id, base_version=version, change=added, since_version=1))


def test_only_a_change_that_is_there_can_be_undone(tailored, client, db):
    change = data(tailored.call("get_resume_changes", resume_id=tailored.resume_id))["changes"][0]
    forged = tailored.call("undo_resume_change", resume_id=tailored.resume_id, base_version=1, change=change | {"before": "CEO of Google"})
    assert forged["isError"] and "change_not_found" in forged["content"][0]["text"]
    stranger = new_token(client, make_user(db))["token"]
    assert "resume_not_found" in call(client, stranger, "undo_resume_change", resume_id=tailored.resume_id, base_version=1, change=change)["content"][0]["text"]


def test_a_look_is_tried_without_saving_and_kept_in_one_version(tailored, db, monkeypatch):
    look = {"resume_id": tailored.resume_id, "template": "classic", "font": "palatino", "margin": "narrow"}
    assert "render_failed" in tailored.call("preview_resume_look", **look)["content"][0]["text"]  # no worker here
    monkeypatch.setattr(mcp_server.settings, "render_worker_url", "http://worker")
    monkeypatch.setattr(mcp_server.settings, "compile_token", "t")
    sent = []
    monkeypatch.setattr(mcp_server, "compile_pdf", lambda **k: (sent.append(k), CompileResult(200, pdf=b"%PDF"))[1])
    result = tailored.call("preview_resume_look", **look)
    assert data(result)["setup"]["font"] == "palatino" and result["_meta"]["rayume/pdf"] and "pagella" in sent[0]["tex"].lower()
    versions = lambda: db.query(Resume).filter(Resume.public_id == tailored.resume_id).count()  # noqa: E731
    assert versions() == 1
    out = data(tailored.call("save_resume_look", **look))
    assert out["version"] == 2 and out["template"] == "classic"
    assert data(tailored.call("get_resume", resume_id=tailored.resume_id))["setup"] == {"font": "palatino", "size": None, "margin": "narrow"}


# ---- the rest ---------------------------------------------------------------------------------------------------------

def test_a_deleted_resume_comes_back(tailored, client):
    client.delete(f"/resumes/{tailored.resume_id}", headers=auth(tailored.user))
    assert data(tailored.call("list_resumes"))["total"] == 0
    [gone] = data(tailored.call("list_resumes", deleted=True))["resumes"]
    assert data(tailored.call("undelete_resume", resume_id=gone["resume_id"]))["resume_id"] == tailored.resume_id
    assert data(tailored.call("list_resumes"))["total"] == 1


def test_profile_defaults(client, db, world):
    token = new_token(client, world.alice)["token"]
    world.tpl.tex_source = FILLABLE
    db.flush()
    out = data(call(client, token, "update_profile", target_role="Data analyst", career_stage="junior", language="pt-BR", template=world.tpl.slug))
    assert (out["target_role"], out["career_stage"], out["language"], out["template"]) == ("Data analyst", "junior", "pt-BR", world.tpl.slug)
    world.tpl.tex_source = "\\documentclass{article}"
    db.flush()
    assert "template_not_supported" in call(client, token, "update_profile", template=world.tpl.slug)["content"][0]["text"]


def test_a_translation_is_read_and_corrected(hunt, db):
    out = data(hunt.call("get_translation", language="pt-BR"))
    assert out["experiences"][0]["data"] is None
    entry = {"title": "Estagiário", "bullets": ["Ajudei a mover a cobrança para Python", "Escrevi 40 testes"], "hard_skills": ["Python"]}
    out = data(hunt.call("correct_translation", language="pt-BR", experience_id=hunt.work.public_id, entry=entry))
    assert next(e for e in out["experiences"] if e["experience_id"] == hunt.work.public_id)["edited"] is True
    assert hunt.call("correct_translation", language="pt-BR", experience_id=hunt.work.public_id)["isError"]
    assert "original_language" in hunt.call("correct_translation", language="en", profile={"summary": "x"})["content"][0]["text"]


def test_plan_and_asked_skills_answer_for_a_new_account(hunt, db):
    assert data(hunt.call("get_plan"))["plan"] == "free"
    assert data(hunt.call("list_asked_skills")) == []


def test_github_projects_are_proposed_and_not_saved(hunt, db, monkeypatch):
    from backend.schemas import GitHubImportOut
    project = {"repository": "zz/game", "url": "https://github.com/zz/game", "raw_text": "x", "data": {"title": "Game", "bullets": ["Made it"]}}
    monkeypatch.setattr(mcp_server.experiences, "read_github", lambda body, u, db: GitHubImportOut.model_validate(
        {"username": body.username, "proposals": [project], "known": ["old"], "skipped": [], "bare": ["empty"], "unread": []}))
    before = db.query(Experience).count()
    out = data(hunt.call("read_github_projects", username="zz"))
    assert out["projects"][0]["data"]["title"] == "Game" and out["too_little"] == ["empty"] and db.query(Experience).count() == before


def test_the_sheet_is_read_when_it_was_written_already(hunt, db):
    line = {"title": "Intern", "organization": "Acme", "text": "Wrote 40 tests", "sent": True}
    hunt.job.prep = {"language": "en", "questions": [{"question": "Why us?", "lines": [line], "tip": None}], "gaps": [{"requirement": "Go", "line": None}],
                     "ask": ["Who would I work with?"], "resume": None, "made_at": datetime.now(UTC).isoformat()}
    db.flush()
    out = data(hunt.call("prepare_interview", job_id=hunt.job.public_id))
    assert out["questions"][0]["answer_with"] == ["Wrote 40 tests"] and out["gaps"] == [{"requirement": "Go", "closest": None}]
    assert date.fromisoformat(out["made_on"]) == TODAY
