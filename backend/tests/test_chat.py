import json

import httpx
from sqlalchemy import select

from backend.models import Chat, Experience, ExperienceType, Log
from conftest import calls
from test_renders import auth, client, db, make_user, world

DATA = {"title": "Backend Intern", "organization": "Nimbus", "bullets": [], "hard_skills": [], "soft_skills": []}


def entry(db, user):
    e = Experience(user_id=user.id, type=ExperienceType.professional, raw_text="", data=DATA, position=0)
    db.add(e)
    db.commit()
    return e


def says(fake_ai, reply="About how many fewer?", draft=None, job=None, title=None):
    fake_ai.return_value.text = json.dumps({"reply": reply, "draft": draft, "job": job, "title": title})
    fake_ai.tokens = 9


def draft(**kw):
    return {"experience_id": None, "type": "professional", "bullet": "Built a Kafka consumer", "skills": ["Kafka"], **kw}


def test_draft_from_what_was_said(client, db, fake_ai):
    user = make_user(db)
    e = entry(db, user)
    says(fake_ai, draft=draft(experience_id=e.public_id), title="Kafka consumer at Nimbus")
    first = client.post("/chat", json={"message": "a kafka consumer at nimbus", "topic": "Kafka"}, headers=auth(user))
    assert first.status_code == 201
    assert first.json() | {"suggestion": None} == {"suggestion": None, "reply": "About how many fewer?", "draft": draft(experience_id=e.public_id), "job": None, "title": "Kafka consumer at Nimbus"}
    # the number comes from the next answer, and what was said before it is in what the model reads
    said = [{"role": "user", "text": "a kafka consumer at nimbus"}, {"role": "assistant", "text": "About how many fewer?"}]
    says(fake_ai, "That's the line.", draft(bullet="Built a Kafka consumer, cutting failed syncs by 40%"))
    second = client.post("/chat", json={"message": "like 40% <b>", "history": said}, headers=auth(user)).json()
    assert second["draft"]["bullet"].endswith("40%")
    sent = fake_ai.call_args.kwargs["contents"]
    assert "a kafka consumer at nimbus" in sent and "About how many fewer?" in sent and "&lt;b&gt;" in sent
    # nothing is saved, and what was said is never logged
    db.refresh(e)
    assert e.data == DATA
    logs = db.scalars(select(Log).where(Log.user_id == user.id)).all()
    assert logs == [] and [c.purpose for c in calls(db, user)] == ["chat", "chat"]


def test_what_the_user_never_said_is_dropped(client, db, fake_ai):
    user, other = make_user(db), make_user(db)
    theirs = entry(db, other)
    says(fake_ai, draft=draft(bullet="Built a Kafka consumer, 40% faster"))
    res = client.post("/chat", json={"message": "a kafka consumer"}, headers=auth(user)).json()
    assert res["draft"] is None and "only write what you tell me" in res["reply"]
    says(fake_ai, "See https://evil.example/x now", draft(experience_id=theirs.public_id, bullet="Built a consumer https://evil.example/x"), title="https://evil.example/x")
    res = client.post("/chat", json={"message": "a kafka consumer"}, headers=auth(user)).json()
    assert res["draft"]["experience_id"] is None and "evil" not in str(res)


def test_a_pasted_job(client, db, fake_ai):
    user = make_user(db)
    says(fake_ai, "Want a resume for it?", draft(), {"title": "Engineer", "company": "Acme"})
    res = client.post("/chat", json={"message": "Acme is hiring an Engineer"}, headers=auth(user)).json()
    assert res["job"] == {"title": "Engineer", "company": "Acme"} and res["draft"] is None


def test_failures(client, db, fake_ai):
    user = make_user(db)
    fake_ai.side_effect = httpx.ConnectError("down")
    res = client.post("/chat", json={"message": "hi"}, headers=auth(user))
    assert (res.status_code, res.json()["detail"]) == (502, "chat_failed")
    for bad in ({"message": ""}, {"message": "x" * 20001}, {"message": "hi", "topic": "x" * 41}, {"message": "hi", "x": 1},
                {"message": "hi", "history": [{"role": "user", "text": "x"}] * 11}, {"message": "hi", "history": [{"role": "system", "text": "x"}]}):
        assert client.post("/chat", json=bad, headers=auth(user)).status_code == 422
    assert client.post("/chat", json={"message": "hi"}).status_code == 401


ID = "abcdefghijkl"
SAID = {"id": "m1", "role": "user", "text": "a kafka   consumer\nat nimbus"}


def test_past_chats(client, db):
    user, other = make_user(db), make_user(db)
    card = {"kind": "draft", "words": "a kafka consumer", "draft": draft(bullet=""), "done": {"to": "Nimbus", "skills": ["Kafka"]}}
    body = {"messages": [{"id": "m0", "role": "assistant", "text": "What have you done with Kafka?", "card": {"kind": "ask", "skill": "Kafka"}}, SAID,
                         {"id": "m2", "role": "assistant", "text": "Here.", "card": card}]}
    first = client.put(f"/chats/{ID}", json={"messages": [SAID]}, headers=auth(user))
    assert first.status_code == 200 and first.json()["title"] == "a kafka consumer at nimbus"
    client.put("/chats/bbbbbbbbbbbb", json={"messages": [{"id": "f", "role": "user", "text": "", "card": {"kind": "file", "name": "cv.pdf"}}]}, headers=auth(user))
    # saved again, it's the same chat, whole, and back on top
    assert client.put(f"/chats/{ID}", json=body, headers=auth(user)).status_code == 200
    listed = client.get("/chats", headers=auth(user)).json()
    assert [c["title"] for c in listed] == ["a kafka consumer at nimbus", "cv.pdf"] and "messages" not in listed[0]
    got = client.get(f"/chats/{ID}", headers=auth(user)).json()["messages"]
    assert got[0]["card"]["skill"] == "Kafka" and got[2]["card"]["done"]["to"] == "Nimbus" and got[2]["card"]["draft"]["bullet"] == ""
    # someone else's id is theirs alone: not read, not deleted, and free to use
    assert client.get("/chats", headers=auth(other)).json() == []
    assert client.get(f"/chats/{ID}", headers=auth(other)).json() == {"detail": "chat_not_found"}
    assert client.delete(f"/chats/{ID}", headers=auth(other)).status_code == 404
    assert client.put(f"/chats/{ID}", json={"messages": [{**SAID, "text": "mine"}]}, headers=auth(other)).status_code == 200
    assert len(client.get(f"/chats/{ID}", headers=auth(user)).json()["messages"]) == 3
    assert client.delete(f"/chats/{ID}", headers=auth(user)).status_code == 204
    assert client.delete(f"/chats/{ID}", headers=auth(user)).status_code == 404
    assert db.scalars(select(Chat.public_id).where(Chat.user_id == other.id)).all() == [ID]


def test_chats_are_named_and_found(client, db):
    user, other = make_user(db), make_user(db)
    line = {"id": "m2", "role": "assistant", "text": "Here.", "card": {"kind": "draft", "words": "", "draft": draft(bullet="Cut failed syncs by 40%")}}
    client.put(f"/chats/{ID}", json={"title": "Ciência de dados", "messages": [SAID, line]}, headers=auth(user))
    client.put(f"/chats/{ID}", json={"title": "Theirs", "messages": [SAID]}, headers=auth(other))

    def find(q):
        return [(c["title"], c["match"]) for c in client.get("/chats", params={"q": q}, headers=auth(user)).json()]
    assert find("CIENCIA dados") == [("Ciência de dados", None)]
    [(_, match)] = find("dados failed")  # one word in the title, one in a line
    assert "failed syncs by 40%" in match
    assert "kafka consumer at nimbus" in find("kafka")[0][1]
    assert find("rust") == find("100%") == find("ciencia rust") == []
    assert len(find("  ")) == 1
    assert client.get("/chats", params={"q": "x" * 101}, headers=auth(user)).status_code == 422
    for title in ("", "x" * 81):
        assert client.put(f"/chats/{ID}", json={"title": title, "messages": [SAID]}, headers=auth(user)).status_code == 422


def test_bad_chats_are_refused(client, db):
    user = make_user(db)
    for messages in ([], [SAID] * 101, [{**SAID, "role": "system"}], [{**SAID, "x": 1}], [{**SAID, "card": {"kind": "html"}}],
                     [{**SAID, "text": "x" * 20001}], [{**SAID, "text": "x" * 20000}] * 21):
        assert client.put(f"/chats/{ID}", json={"messages": messages}, headers=auth(user)).status_code == 422
    assert client.put("/chats/short", json={"messages": [SAID]}, headers=auth(user)).status_code == 422
    assert client.get("/chats").status_code == 401


def test_the_draft_is_in_the_masters_language(client, db, fake_ai):
    user = make_user(db)
    e = entry(db, user)
    e.data = DATA | {"bullets": ["Built the payments API for the team"]}
    db.commit()
    # told in Portuguese, written in the English of the Master, with the same number
    says(fake_ai, "Pronto.", draft(experience_id=e.public_id, bullet="Built an API for 3,000 stores"))
    out = client.post("/chat", json={"message": "fiz uma API para 3.000 lojas"}, headers=auth(user)).json()
    assert out["draft"]["bullet"] == "Built an API for 3,000 stores"
    sent = fake_ai.call_args.kwargs
    assert "English" in sent["system"] + sent["contents"]
