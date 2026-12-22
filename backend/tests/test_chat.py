import json

import httpx
from sqlalchemy import select

from backend.models import ChatMessage, Experience, ExperienceType, Log
from test_renders import auth, client, db, make_user, world

DATA = {"title": "Backend Intern", "organization": "Nimbus", "bullets": [], "hard_skills": [], "soft_skills": []}


def entry(db, user):
    e = Experience(user_id=user.id, type=ExperienceType.professional, raw_text="", data=DATA, position=0)
    db.add(e)
    db.commit()
    return e


def says(fake_ai, reply="About how many fewer?", draft=None, job=None):
    fake_ai.return_value.text = json.dumps({"reply": reply, "draft": draft, "job": job})
    fake_ai.tokens = 9


def draft(**kw):
    return {"experience_id": None, "type": "professional", "bullet": "Built a Kafka consumer", "skills": ["Kafka"], **kw}


def test_draft_from_what_was_said(client, db, fake_ai):
    user = make_user(db)
    e = entry(db, user)
    says(fake_ai, draft=draft(experience_id=e.public_id))
    first = client.post("/chat", json={"message": "a kafka consumer at nimbus", "topic": "Kafka"}, headers=auth(user))
    assert first.status_code == 201
    assert first.json() == {"reply": "About how many fewer?", "draft": draft(experience_id=e.public_id), "job": None}
    # the number comes from the next answer, and the first one is in what the model reads
    says(fake_ai, "That's the line.", draft(bullet="Built a Kafka consumer, cutting failed syncs by 40%"))
    second = client.post("/chat", json={"message": "like 40% <b>"}, headers=auth(user)).json()
    assert second["draft"]["bullet"].endswith("40%")
    sent = fake_ai.call_args.kwargs["contents"]
    assert "a kafka consumer at nimbus" in sent and "About how many fewer?" in sent and "&lt;b&gt;" in sent
    chat = client.get("/chat", headers=auth(user)).json()
    assert sorted(m["role"] for m in chat) == ["assistant", "assistant", "user", "user"]
    # nothing but the chat is saved, and its text is never logged
    db.refresh(e)
    assert e.data == DATA
    logs = db.scalars(select(Log).where(Log.user_id == user.id)).all()
    assert [log.event for log in logs] == ["ai.call", "ai.call"] and "kafka" not in str([log.data for log in logs]).lower()


def test_what_the_user_never_said_is_dropped(client, db, fake_ai):
    user, other = make_user(db), make_user(db)
    theirs = entry(db, other)
    says(fake_ai, draft=draft(bullet="Built a Kafka consumer, 40% faster"))
    res = client.post("/chat", json={"message": "a kafka consumer"}, headers=auth(user)).json()
    assert res["draft"] is None and "only write what you tell me" in res["reply"]
    says(fake_ai, "See https://evil.example/x now", draft(experience_id=theirs.public_id, bullet="Built a consumer https://evil.example/x"))
    res = client.post("/chat", json={"message": "a kafka consumer"}, headers=auth(user)).json()
    assert res["draft"]["experience_id"] is None and "evil" not in str(res)


def test_a_pasted_job(client, db, fake_ai):
    user = make_user(db)
    says(fake_ai, "Want a resume for it?", draft(), {"title": "Engineer", "company": "Acme"})
    res = client.post("/chat", json={"message": "Acme is hiring an Engineer"}, headers=auth(user)).json()
    assert res["job"] == {"title": "Engineer", "company": "Acme"} and res["draft"] is None


def test_failures_save_no_chat(client, db, fake_ai):
    user = make_user(db)
    fake_ai.side_effect = httpx.ConnectError("down")
    res = client.post("/chat", json={"message": "hi"}, headers=auth(user))
    assert (res.status_code, res.json()["detail"]) == (502, "chat_failed")
    assert db.scalars(select(ChatMessage).where(ChatMessage.user_id == user.id)).all() == []
    for bad in ({"message": ""}, {"message": "x" * 20001}, {"message": "hi", "topic": "x" * 41}, {"message": "hi", "x": 1}):
        assert client.post("/chat", json=bad, headers=auth(user)).status_code == 422
    assert client.post("/chat", json={"message": "hi"}).status_code == 401
