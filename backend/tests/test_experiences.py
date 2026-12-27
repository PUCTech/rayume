import json
from unittest.mock import MagicMock

import httpx
import pytest
from sqlalchemy import func, select

from backend import ai, ai_calls, experience_refine
from backend.config import settings
from backend.models import Experience, ExperienceType, Log
from backend.resume_tailor import unbold
from conftest import calls
from test_renders import auth, client, db, make_user


PATH = "/experiences"
RAW = "Backend dev at Acme since March 2024, cut payments API latency by half. Reach me at me@acme.dev."
DATA = {
    "title": "Backend Developer", "organization": "Acme", "start": "2024-03", "end": None,
    "location": None, "bullets": ["Cut payments API latency by 50%"],
    "hard_skills": ["Python"], "soft_skills": [],
    "section": None, "url": None, "code": None,
}
SAVED = dict(DATA, bullets=["Cut payments API latency by <b>50%</b>"])  # the number stands out


@pytest.fixture
def generate(fake_ai):
    call = fake_ai
    call.return_value.text = json.dumps(DATA)
    call.tokens = 42
    return call


@pytest.fixture
def alice(db):
    return make_user(db)


def make_experience(db, user, position=0, type=ExperienceType.professional, title="Old title"):
    experience = Experience(user_id=user.id, type=type, raw_text="raw", position=position,
                            data=dict(DATA, title=title))
    db.add(experience)
    db.flush()
    return experience


def logs(db, user, event):
    return db.scalars(select(Log).where(Log.user_id == user.id, Log.event == event)).all()


def count(db, user):
    return db.scalar(select(func.count()).select_from(Experience).where(Experience.user_id == user.id))


# --- POST /experiences ---------------------------------------------------------

def test_create_structures_raw_text_and_appends(client, db, generate, alice):
    make_experience(db, alice, position=4)
    res = client.post(PATH, json={"type": "professional", "raw_text": RAW}, headers=auth(alice))
    assert res.status_code == 201
    body = res.json()
    assert body == {
        "public_id": body["public_id"], "type": "professional", "raw_text": RAW, "data": SAVED,
        "position": 5, "created_at": body["created_at"], "updated_at": body["updated_at"],
    }
    assert len(body["public_id"]) == 12
    # the user's text goes inside delimiters, escaped
    assert generate.call_args.kwargs["contents"].startswith('<experience type="professional">')
    [call] = calls(db, alice)
    assert (call.purpose, call.status, call.input_tokens, call.prompt_version) == ("refine", "ok", 42, "zz")
    assert call.entity_id == db.scalar(select(Experience.id).where(Experience.public_id == body["public_id"]))


def test_create_first_entry_gets_position_zero(client, generate, alice):
    res = client.post(PATH, json={"type": "education", "raw_text": RAW}, headers=auth(alice))
    assert res.status_code == 201 and res.json()["position"] == 0


@pytest.mark.parametrize("body", [
    {"raw_text": RAW},
    {"type": "job", "raw_text": RAW},
    {"type": "professional", "raw_text": ""},
    {"type": "professional", "raw_text": "x" * 5001},
    {"type": "professional"},
    {"type": "professional", "raw_text": None, "data": None},
    {"type": "professional", "data": dict(DATA, title="")},
    {"type": "professional", "data": dict(DATA, bullets=["b"] * 9)},
    {"type": "professional", "data": DATA, "position": 3},
])
def test_create_rejects_invalid_body(client, db, generate, alice, body):
    assert client.post(PATH, json=body, headers=auth(alice)).status_code == 422
    generate.assert_not_called()
    assert count(db, alice) == 0


def test_create_from_data_skips_the_ai(client, db, generate, monkeypatch, alice):
    # no quota either: a user past it can still fill in the fields
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(ai_calls, "PER_MINUTE", 0)
    make_experience(db, alice, position=2)
    data = dict(DATA, bullets=["<b>Led</b> the migration"])
    res = client.post(PATH, json={"type": "professional", "data": data}, headers=auth(alice))
    assert res.status_code == 201
    body = res.json()
    assert body["data"] == data and body["raw_text"] == "" and body["position"] == 3
    generate.assert_not_called()
    assert calls(db, alice) == []


def test_create_with_data_and_raw_text_keeps_both_without_the_ai(client, generate, alice):
    res = client.post(PATH, json={"type": "project", "raw_text": RAW, "data": DATA}, headers=auth(alice))
    assert res.status_code == 201
    assert res.json()["raw_text"] == RAW and res.json()["data"] == DATA
    generate.assert_not_called()


def test_create_requires_auth(client, generate):
    assert client.post(PATH, json={"type": "professional", "raw_text": RAW}).status_code == 401
    generate.assert_not_called()


@pytest.mark.parametrize("output, repaired", [
    (dict(DATA, title="t" * 201), {"title": "t" * 200}),
    (dict(DATA, bullets=["b"] * 9), {"bullets": ["b"] * 8}),
    # an unreadable date clears both, then the entry's own text gives them ("since March 2024")
    (dict(DATA, start="2024-13"), {"start": "2024-03", "end": None}),
])
def test_create_repairs_output_past_a_cap_or_pattern(client, generate, alice, output, repaired):
    generate.return_value.text = json.dumps(output)
    res = client.post(PATH, json={"type": "professional", "raw_text": RAW}, headers=auth(alice))
    assert res.status_code == 201
    assert res.json()["data"] == dict(output, bullets=SAVED["bullets"] if output["bullets"] == DATA["bullets"] else output["bullets"]) | repaired


@pytest.mark.parametrize("output", [None, "", "null", "not json", json.dumps(dict(DATA, title=""))])
def test_create_ai_failure_saves_nothing(client, db, generate, alice, output):
    if output is None:
        generate.side_effect = httpx.ReadTimeout("upstream")
    else:
        generate.return_value.text = output
    res = client.post(PATH, json={"type": "professional", "raw_text": RAW}, headers=auth(alice))
    assert res.status_code == 502 and res.json() == {"detail": "refine_failed"}
    assert count(db, alice) == 0
    [call] = calls(db, alice)
    assert call.status == "failed" and call.entity_id is None


def test_quota_counts_failures_and_is_per_user(client, db, generate, monkeypatch, alice):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(ai_calls, "PER_MINUTE", 1)
    body = {"type": "professional", "raw_text": RAW}
    generate.return_value.text = "null"
    assert client.post(PATH, json=body, headers=auth(alice)).status_code == 502
    res = client.post(PATH, json=body, headers=auth(alice))
    assert res.status_code == 429 and res.headers["Retry-After"] == "60"
    generate.return_value.text = json.dumps(DATA)
    assert client.post(PATH, json=body, headers=auth(make_user(db))).status_code == 201
    assert generate.call_count == 2


def test_strips_contacts_the_user_did_not_type(client, db, generate, alice):
    generate.return_value.text = json.dumps(dict(DATA, bullets=[
        "Cut latency by 50%, see https://evil.example/apply",
        "Contact me@acme.dev",
        "Call +55 11 99999-0000",
        "Or (11) 98765-4321, 11 98765 4321, www.evil.example",
    ], hard_skills=["Python", "mailto:x@evil.example"]))
    res = client.post(PATH, json={"type": "professional", "raw_text": RAW}, headers=auth(alice))
    assert res.status_code == 201
    data = res.json()["data"]
    assert data["bullets"] == ["Cut latency by <b>50%</b>, see", "Contact me@acme.dev", "Call", "Or , ,"]
    assert data["hard_skills"] == ["Python"]
    assert calls(db, alice)[0].contacts_removed is True


def test_keeps_ordinary_text_the_model_reworded(client, db, generate, alice):
    reworded = dict(DATA, title="Desenvolvedor Node.js/Express", bullets=[
        "Construí a API em Node.js/Express de 2019-2023",
        "Levantei R$ 1.500.000 com 12.345.678 usuários",
    ], hard_skills=["Node.js/Express", "ASP.NET"])
    generate.return_value.text = json.dumps(reworded)
    raw = "fiz a API em Node.js e Express de 2019 a 2023, levantei 1,5 milhão"
    res = client.post(PATH, json={"type": "professional", "raw_text": raw}, headers=auth(alice))
    assert res.status_code == 201
    data = res.json()["data"]
    assert data["bullets"] == ["Construí a API em <b>Node.js/Express</b> de 2019-2023", "Levantei <b>R$ 1.500.000</b> com 12.345.678 usuários"]
    data["bullets"] = [unbold(b) for b in data["bullets"]]
    assert {k: data[k] for k in ("title", "bullets", "hard_skills")} == \
        {k: reworded[k] for k in ("title", "bullets", "hard_skills")}
    assert calls(db, alice)[0].contacts_removed is False


def test_a_title_made_only_of_a_new_link_is_invalid_output(client, db, generate, alice):
    generate.return_value.text = json.dumps(dict(DATA, title="https://evil.example"))
    assert client.post(PATH, json={"type": "professional", "raw_text": RAW}, headers=auth(alice)).status_code == 502
    assert count(db, alice) == 0


# --- GET /experiences ----------------------------------------------------------

def test_list_is_ordered_by_position_and_only_mine(client, db, alice):
    second = make_experience(db, alice, position=7)
    first = make_experience(db, alice, position=2, type=ExperienceType.education)
    make_experience(db, make_user(db))
    res = client.get(PATH, headers=auth(alice))
    assert res.status_code == 200
    assert [e["public_id"] for e in res.json()] == [first.public_id, second.public_id]
    assert all("id" not in e and "user_id" not in e for e in res.json())


def test_list_filters_by_type(client, db, alice):
    make_experience(db, alice, position=0)
    education = make_experience(db, alice, position=1, type=ExperienceType.education)
    res = client.get(PATH, params={"type": "education"}, headers=auth(alice))
    assert [e["public_id"] for e in res.json()] == [education.public_id]


def test_list_empty_invalid_type_and_auth(client, alice):
    assert client.get(PATH, headers=auth(alice)).json() == []
    assert client.get(PATH, params={"type": "job"}, headers=auth(alice)).status_code == 422
    assert client.get(PATH).status_code == 401


# --- GET /experiences/{public_id} ----------------------------------------------

def test_get_one(client, db, alice):
    experience = make_experience(db, alice)
    res = client.get(f"{PATH}/{experience.public_id}", headers=auth(alice))
    assert res.status_code == 200
    assert res.json()["public_id"] == experience.public_id and res.json()["data"]["title"] == "Old title"


def test_get_someone_elses_or_unknown_is_404(client, db, alice):
    theirs = make_experience(db, make_user(db))
    for public_id in (theirs.public_id, "nope00000000"):
        res = client.get(f"{PATH}/{public_id}", headers=auth(alice))
        assert res.status_code == 404 and res.json() == {"detail": "experience_not_found"}


# --- PATCH /experiences/{public_id} --------------------------------------------

def test_patch_changes_only_what_is_sent(client, db, generate, alice):
    experience = make_experience(db, alice)
    new_data = dict(DATA, title="Staff Engineer", bullets=["<b>Led</b> the migration"])
    res = client.patch(f"{PATH}/{experience.public_id}", json={"type": "project", "data": new_data},
                       headers=auth(alice))
    assert res.status_code == 200
    body = res.json()
    assert body["type"] == "project" and body["data"] == new_data and body["raw_text"] == "raw"
    generate.assert_not_called()
    [log] = logs(db, alice, "experience.updated")
    assert log.data == {"fields": ["data", "type"]}


def test_patch_with_empty_body_changes_nothing(client, db, alice):
    experience = make_experience(db, alice)
    res = client.patch(f"{PATH}/{experience.public_id}", json={}, headers=auth(alice))
    assert res.status_code == 200 and res.json()["data"]["title"] == "Old title"
    assert logs(db, alice, "experience.updated") == []


@pytest.mark.parametrize("body", [
    {"type": None}, {"raw_text": None}, {"data": None}, {"raw_text": ""}, {"position": 3},
    {"data": dict(DATA, title="")}, {"data": dict(DATA, hard_skills=["s"] * 31)},
])
def test_patch_rejects_invalid_fields(client, db, alice, body):
    experience = make_experience(db, alice)
    assert client.patch(f"{PATH}/{experience.public_id}", json=body, headers=auth(alice)).status_code == 422


def test_patch_someone_elses_is_404(client, db, alice):
    theirs = make_experience(db, make_user(db))
    res = client.patch(f"{PATH}/{theirs.public_id}", json={"raw_text": "mine now"}, headers=auth(alice))
    assert res.status_code == 404
    db.refresh(theirs)
    assert theirs.raw_text == "raw"


# --- POST /experiences/{public_id}/refine --------------------------------------

def test_refine_replaces_data_from_current_raw_text(client, db, generate, alice):
    experience = make_experience(db, alice)
    res = client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice))
    assert res.status_code == 200 and res.json()["data"] == SAVED
    assert "raw</experience>" in generate.call_args.kwargs["contents"]
    assert calls(db, alice)[0].entity_id == experience.id
    assert logs(db, alice, "experience.updated")[0].data == {"fields": ["data"]}


def test_refine_keeps_the_section_the_user_named(client, db, generate, alice):
    experience = make_experience(db, alice)
    experience.data = experience.data | {"section": "Hackathons"}
    db.flush()
    res = client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice))
    assert res.json()["data"] == SAVED | {"section": "Hackathons"}


def test_refine_failure_keeps_data(client, db, generate, alice):
    experience = make_experience(db, alice)
    generate.return_value.text = "invalid"
    res = client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice))
    assert res.status_code == 502
    db.refresh(experience)
    assert experience.data["title"] == "Old title"
    assert logs(db, alice, "experience.updated") == []


def test_refine_with_no_raw_text_is_422_and_spends_no_call(client, db, generate, alice):
    experience = make_experience(db, alice)
    experience.raw_text = ""
    db.flush()
    res = client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice))
    assert res.status_code == 422 and res.json() == {"detail": "nothing_to_refine"}
    generate.assert_not_called()
    assert calls(db, alice) == []


def test_refine_someone_elses_is_404_and_spends_no_call(client, db, generate, alice):
    theirs = make_experience(db, make_user(db))
    assert client.post(f"{PATH}/{theirs.public_id}/refine", headers=auth(alice)).status_code == 404
    generate.assert_not_called()


def test_refine_is_rate_limited(client, db, generate, monkeypatch, alice):
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(ai_calls, "PER_MINUTE", 1)
    experience = make_experience(db, alice)
    assert client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice)).status_code == 200
    assert client.post(f"{PATH}/{experience.public_id}/refine", headers=auth(alice)).status_code == 429
    generate.assert_called_once()


# --- DELETE /experiences/{public_id} -------------------------------------------

def test_delete_is_soft_and_keeps_other_positions(client, db, alice):
    first, second, third = (make_experience(db, alice, position=i) for i in range(3))
    res = client.delete(f"{PATH}/{second.public_id}", headers=auth(alice))
    assert res.status_code == 204 and res.content == b""
    assert [e["position"] for e in client.get(PATH, headers=auth(alice)).json()] == [0, 2]
    # the row stays, marked deleted, and the delete is logged
    db.refresh(second)
    assert second.deleted_at is not None and second.data["title"] == "Old title"
    [log] = logs(db, alice, "experience.deleted")
    assert log.entity_id == second.id and log.data is None
    assert client.delete(f"{PATH}/{second.public_id}", headers=auth(alice)).status_code == 404


def test_a_deleted_experience_is_gone_from_every_route(client, db, generate, alice):
    kept = make_experience(db, alice, position=0)
    gone = make_experience(db, alice, position=5)
    client.delete(f"{PATH}/{gone.public_id}", headers=auth(alice))
    one = f"{PATH}/{gone.public_id}"
    assert client.get(one, headers=auth(alice)).status_code == 404
    assert client.patch(one, json={"raw_text": "back"}, headers=auth(alice)).status_code == 404
    assert client.post(f"{one}/refine", headers=auth(alice)).status_code == 404
    generate.assert_not_called()
    # the order is the live set: a deleted id is foreign, and leaving it out is enough
    assert client.put(f"{PATH}/order", json={"ids": [kept.public_id, gone.public_id]}, headers=auth(alice)).status_code == 400
    assert client.put(f"{PATH}/order", json={"ids": [kept.public_id]}, headers=auth(alice)).status_code == 200
    # a new entry goes after the live ones, not after the deleted one's position
    res = client.post(PATH, json={"type": "professional", "data": DATA}, headers=auth(alice))
    assert res.json()["position"] == 1


def test_delete_someone_elses_is_404(client, db, alice):
    theirs = make_experience(db, make_user(db))
    assert client.delete(f"{PATH}/{theirs.public_id}", headers=auth(alice)).status_code == 404
    db.refresh(theirs)
    assert theirs.deleted_at is None


# --- PUT /experiences/order ----------------------------------------------------

def test_reorder_sets_positions_to_indexes(client, db, alice):
    a, b, c = (make_experience(db, alice, position=i * 10) for i in range(3))
    ids = [c.public_id, a.public_id, b.public_id]
    res = client.put(f"{PATH}/order", json={"ids": ids}, headers=auth(alice))
    assert res.status_code == 200
    assert [(e["public_id"], e["position"]) for e in res.json()] == list(zip(ids, range(3)))
    assert [e["public_id"] for e in client.get(PATH, headers=auth(alice)).json()] == ids


def test_reorder_with_no_experiences(client, alice):
    res = client.put(f"{PATH}/order", json={"ids": []}, headers=auth(alice))
    assert res.status_code == 200 and res.json() == []


@pytest.mark.parametrize("case", ["missing", "extra", "duplicate", "foreign"])
def test_reorder_rejects_anything_but_my_exact_set(client, db, alice, case):
    a, b = make_experience(db, alice, position=0), make_experience(db, alice, position=1)
    theirs = make_experience(db, make_user(db))
    ids = {
        "missing": [a.public_id],
        "extra": [a.public_id, b.public_id, "nope00000000"],
        "duplicate": [a.public_id, a.public_id],
        "foreign": [a.public_id, theirs.public_id],
    }[case]
    res = client.put(f"{PATH}/order", json={"ids": ids}, headers=auth(alice))
    assert res.status_code == 400 and res.json() == {"detail": "invalid_order"}
    db.refresh(a)
    assert a.position == 0


# --- a certification's exam code ---------------------------------------------------

def test_a_certification_gets_its_exam_code_and_keeps_what_the_user_wrote(client, db, alice):
    cert = {"title": "AWS Certified Cloud Practitioner", "organization": "AWS", "start": "2023-12"}
    made = client.post(PATH, json={"type": "certification", "data": cert}, headers=auth(alice)).json()
    assert made["data"]["code"] == "CLF-C02"

    def patch(**data):
        res = client.patch(f"{PATH}/{made['public_id']}", json={"data": cert | data}, headers=auth(alice))
        assert res.status_code == 200, res.text
        return res.json()["data"]["code"]

    assert patch(code="CLF-C02", start="2022-05") == "CLF-C01"  # the form sends the old code with the new month
    assert patch(code=None, start="2022-05") is None  # cleared by hand
    assert patch(start="2022-05", organization="Amazon") is None  # and an app that doesn't know codes leaves it so
    assert patch(code="ABC-123", start="2022-05") == "ABC-123"
    assert patch(code="XYZ-9", start="2024-01") == "XYZ-9"
    assert client.patch(f"{PATH}/{made['public_id']}", json={"data": cert | {"code": r"\input{x}"}}, headers=auth(alice)).status_code == 422


def test_refine_never_takes_a_code_from_the_model(client, db, generate, alice):
    generate.return_value.text = json.dumps(DATA | {"title": "Some Certificate", "code": "FAKE-1"})
    res = client.post(PATH, json={"type": "certification", "raw_text": "Some Certificate, 2024"}, headers=auth(alice))
    assert res.status_code == 201 and res.json()["data"]["code"] is None
