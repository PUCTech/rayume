from test_renders import auth, client, db, make_user  # noqa: F401 (fixtures)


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
