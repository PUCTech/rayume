"""get_current_user: every way a bearer token can be wrong gives 401, and a good one gives the user."""

import secrets
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from backend.config import settings
from backend.db import engine, get_db
from backend.dependencies import get_current_user
from backend.models import User
from backend.security import create_access_token

app = FastAPI()


@app.get("/whoami")
def whoami(user: User = Depends(get_current_user)):
    return {"public_id": user.public_id}


@pytest.fixture
def db():
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        app.dependency_overrides[get_db] = lambda: db
        yield db
        app.dependency_overrides.clear()
        trans.rollback()


@pytest.fixture
def client(db):
    return TestClient(app)


def make_user(db, disabled=False):
    suffix = secrets.token_hex(4)
    user = User(
        name="Zz Auth", email=f"zz-{suffix}@example.com", username=f"zz_{suffix}",
        disabled_at=datetime.now(timezone.utc) if disabled else None,
    )
    db.add(user)
    db.flush()
    return user


def get_whoami(client, token):
    return client.get("/whoami", headers={"Authorization": f"Bearer {token}"})


def claims(user, **overrides):
    now = datetime.now(timezone.utc)
    base = {
        "sub": user.public_id,
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
        "iat": now,
        "exp": now + timedelta(minutes=5),
    }
    return {k: v for k, v in (base | overrides).items() if v is not None}


def sign(payload, algorithm="HS256", key=None):
    return jwt.encode(payload, key or settings.jwt_secret, algorithm=algorithm)


def test_valid_token_returns_the_user(client, db):
    user = make_user(db)
    res = get_whoami(client, create_access_token(user.public_id))
    assert res.status_code == 200
    assert res.json() == {"public_id": user.public_id}


def test_no_authorization_header_is_401_with_challenge(client):
    res = client.get("/whoami")
    assert res.status_code == 401
    assert res.json() == {"detail": "invalid_token"}
    assert res.headers["WWW-Authenticate"] == "Bearer"


@pytest.mark.parametrize("header", ["Basic dXNlcjpwYXNz", "Bearer", "Bearer ", "Token abc", "garbage"])
def test_wrong_or_empty_scheme_is_401(client, header):
    assert client.get("/whoami", headers={"Authorization": header}).status_code == 401


def test_garbage_token_is_401(client):
    assert get_whoami(client, "not.a.jwt").status_code == 401


def test_expired_token_is_401(client, db):
    user = make_user(db)
    past = datetime.now(timezone.utc) - timedelta(minutes=1)
    token = sign(claims(user, exp=past, iat=past - timedelta(minutes=5)))
    assert get_whoami(client, token).status_code == 401


def test_wrong_secret_is_401(client, db):
    user = make_user(db)
    assert get_whoami(client, sign(claims(user), key="another-secret-" + "y" * 32)).status_code == 401


def test_other_algorithm_is_401_even_with_the_right_secret(client, db):
    user = make_user(db)
    token = sign(claims(user), algorithm="HS512")
    assert get_whoami(client, token).status_code == 401


def test_alg_none_is_401(client, db):
    user = make_user(db)
    token = jwt.encode(claims(user), None, algorithm="none")
    assert get_whoami(client, token).status_code == 401


@pytest.mark.parametrize("overrides", [{"iss": "someone-else"}, {"aud": "another-api"}])
def test_wrong_issuer_or_audience_is_401(client, db, overrides):
    user = make_user(db)
    assert get_whoami(client, sign(claims(user, **overrides))).status_code == 401


def test_missing_exp_sub_or_iss_is_401(client, db):
    user = make_user(db)
    for missing in ("exp", "sub", "iss", "aud"):
        payload = claims(user)
        payload.pop(missing)
        assert get_whoami(client, sign(payload)).status_code == 401, missing


def test_non_string_sub_is_401(client, db):
    user = make_user(db)
    assert get_whoami(client, sign(claims(user, sub=12345))).status_code == 401


def test_token_not_yet_valid_is_401(client, db):
    user = make_user(db)
    later = datetime.now(timezone.utc) + timedelta(minutes=10)
    assert get_whoami(client, sign(claims(user, nbf=later))).status_code == 401


def test_unknown_sub_is_401(client):
    now = datetime.now(timezone.utc)
    payload = {"sub": "nobodyhere00", "iss": settings.jwt_issuer, "aud": settings.jwt_audience,
               "iat": now, "exp": now + timedelta(minutes=5)}
    assert get_whoami(client, sign(payload)).status_code == 401


def test_disabled_user_is_401(client, db):
    user = make_user(db, disabled=True)
    assert get_whoami(client, create_access_token(user.public_id)).status_code == 401
