from datetime import datetime, timezone

from test_renders import auth, client, db, make_user  # noqa: F401 (fixtures)
from backend.models import Experience, Template


def test_a_new_account_is_not_onboarded(client, db):
    user = make_user(db)
    assert client.get("/me", headers=auth(user)).json()["onboarded"] is False


def test_onboarded_true_stamps_the_time_once(client, db):
    user = make_user(db)

    res = client.patch("/me", json={"onboarded": True}, headers=auth(user))

    assert res.status_code == 200 and res.json()["onboarded"] is True
    db.refresh(user)
    first = user.onboarded_at
    assert first is not None
    # sent again, alone or with other fields: the first time stays, the rest still saves
    res = client.patch("/me", json={"onboarded": True, "phone": "+55 81 98888-1234"}, headers=auth(user))
    assert res.status_code == 200 and res.json()["phone"] == "+55 81 98888-1234"
    db.refresh(user)
    assert user.onboarded_at == first


def test_onboarding_cant_be_undone_through_the_api(client, db):
    user = make_user(db)
    for value in (False, None, "yes"):
        assert client.patch("/me", json={"onboarded": value}, headers=auth(user)).status_code == 422
    db.refresh(user)
    assert user.onboarded_at is None


def test_preferences_default_until_picked_and_merge_key_by_key(client, db):
    user = make_user(db)
    slug = "zz-pref-" + user.public_id.lower()
    db.add(Template(slug=slug, name="Zz Pref", tags=[], tex_source=r"\documentclass{article}"))
    db.commit()

    assert client.get("/me", headers=auth(user)).json()["preferences"] == {"template": "classic", "tailor_action": "ask", "page_button": True, "side_panel": False, "summary": True, "master_setup": None, "skill_groups": [], "past_jobs_until": None, "usage_events": None, "reminder_emails": True, "bell_seen_at": None}
    res = client.patch("/me", json={"preferences": {"template": slug}}, headers=auth(user))
    assert res.status_code == 200 and res.json()["preferences"] == {"template": slug, "tailor_action": "ask", "page_button": True, "side_panel": False, "summary": True, "master_setup": None, "skill_groups": [], "past_jobs_until": None, "usage_events": None, "reminder_emails": True, "bell_seen_at": None}
    # a second key keeps the first
    res = client.patch("/me", json={"preferences": {"tailor_action": "tailor", "side_panel": True}}, headers=auth(user))
    assert res.json()["preferences"] == {"template": slug, "tailor_action": "tailor", "page_button": True, "side_panel": True, "summary": True, "master_setup": None, "skill_groups": [], "past_jobs_until": None, "usage_events": None, "reminder_emails": True, "bell_seen_at": None}
    db.refresh(user)
    assert user.preferences == {"template": slug, "tailor_action": "tailor", "side_panel": True}


def test_past_jobs_until_saves_and_clears(client, db):
    user = make_user(db)
    until = lambda v: client.patch("/me", json={"preferences": {"past_jobs_until": v}}, headers=auth(user))  # noqa: E731
    # microseconds survive: the site compares it with the newest job's own created_at
    assert until("2026-12-21T10:00:00.123456Z").json()["preferences"]["past_jobs_until"] == "2026-12-21T10:00:00.123456Z"
    assert until(None).json()["preferences"]["past_jobs_until"] is None
    assert until("2026-12-21T10:00:00").status_code == 422  # no time zone


def test_preferences_reject_unknown_templates_and_values(client, db):
    user = make_user(db)
    assert client.patch("/me", json={"preferences": {"template": "no-such-template"}}, headers=auth(user)).status_code == 404
    for body in ({"preferences": None}, {"preferences": {"tailor_action": "auto"}}, {"preferences": {"template": None}}, {"preferences": {"page_button": None}}, {"preferences": {"side_panel": "maybe"}}, {"preferences": {"summary": None}}):
        assert client.patch("/me", json=body, headers=auth(user)).status_code == 422
    db.refresh(user)
    assert user.preferences is None


def test_skills_are_replaced_and_capped(client, db):
    user = make_user(db)
    assert client.get("/me", headers=auth(user)).json()["skills"] == []
    assert client.patch("/me", json={"skills": ["SQL", "English (Fluent)"]}, headers=auth(user)).json()["skills"] == ["SQL", "English (Fluent)"]
    assert client.patch("/me", json={"skills": []}, headers=auth(user)).json()["skills"] == []
    for bad in (None, ["x" * 41], ["SQL"] * 61, [""]):
        assert client.patch("/me", json={"skills": bad}, headers=auth(user)).status_code == 422


def test_me_says_what_the_master_is_written_in(client, db):
    user = make_user(db)
    user.language = "pt-BR"
    db.commit()
    says = lambda: client.get("/me", headers=auth(user)).json()["written_in"]  # noqa: E731
    assert says() == "pt-BR"  # nothing written yet: the app's
    entry = Experience(user_id=user.id, type="professional", raw_text="", position=0,
                       data={"title": "Backend Developer", "bullets": ["Built the payments API with the team"]})
    db.add(entry)
    db.commit()
    assert says() == "en"
    entry.deleted_at = datetime.now(timezone.utc)
    db.commit()
    assert says() == "pt-BR"
    # what an import or the person said wins
    assert client.patch("/me", json={"resume_language": "es"}, headers=auth(user)).json()["written_in"] == "es"


def test_a_summary_turned_off_keeps_its_text_and_stays_off_new_resumes(client, db):
    from backend.resume_tailor import profile_of

    user = make_user(db)
    client.patch("/me", json={"summary": "I build APIs."}, headers=auth(user))
    db.refresh(user)
    assert profile_of(user)["summary"] == "I build APIs."
    res = client.patch("/me", json={"preferences": {"summary": False}}, headers=auth(user)).json()
    db.refresh(user)
    assert res["summary"] == "I build APIs." and profile_of(user)["summary"] is None
