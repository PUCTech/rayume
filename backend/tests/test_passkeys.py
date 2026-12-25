"""Passkeys against a software authenticator: real keys and signatures, so the checks run as they would on a device."""
import json
import struct
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from os import urandom

import cbor2
import pytest
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from sqlalchemy import select, update
from webauthn.helpers import bytes_to_base64url as b64

from backend.models import Passkey, PasskeyChallenge, User, UserSession
from backend.routers import passkeys
from test_auth import EMAIL, PASSWORD, client, db, events, login, register  # noqa: F401 (fixtures)

UP, UV, AT = 1, 4, 64  # authenticator data flags: present, verified, carries a new key


class Device:
    def __init__(self, origin=passkeys.ORIGIN, flags=UP | UV):
        self.key, self.id, self.origin, self.flags, self.count = ec.generate_private_key(ec.SECP256R1()), urandom(16), origin, flags, 0

    def _data(self, extra=0):
        return sha256(passkeys.RP_ID.encode()).digest() + bytes([self.flags | extra]) + struct.pack(">I", self.count)

    def _answer(self, kind, options, **response):
        client_data = json.dumps({"type": kind, "challenge": options["challenge"], "origin": self.origin}).encode()
        if kind == "webauthn.get":
            data = self._data()
            signature = self.key.sign(data + sha256(client_data).digest(), ec.ECDSA(hashes.SHA256()))
            response = {"authenticatorData": b64(data), "signature": b64(signature)} | response
        return {"credential": json.dumps({"id": b64(self.id), "rawId": b64(self.id), "type": "public-key", "clientExtensionResults": {},
                                          "response": {"clientDataJSON": b64(client_data), **response}})}

    def create(self, options):
        self.user = options["user"]["id"]
        point = self.key.public_key().public_numbers()
        cose = cbor2.dumps({1: 2, 3: -7, -1: 1, -2: point.x.to_bytes(32), -3: point.y.to_bytes(32)})
        data = self._data(AT) + bytes(16) + struct.pack(">H", len(self.id)) + self.id + cose
        return self._answer("webauthn.create", options, attestationObject=b64(cbor2.dumps({"fmt": "none", "attStmt": {}, "authData": data})))

    def get(self, options, user=None):
        self.count += 1
        return self._answer("webauthn.get", options, userHandle=user or self.user)


@pytest.fixture
def mails(monkeypatch):
    sent = []
    monkeypatch.setattr(passkeys, "send_passkey_added", lambda *a: sent.append(a))
    return sent


@pytest.fixture
def auth(client, mails):  # noqa: F811
    return {"Authorization": f"Bearer {register(client).json()['access_token']}"}


def options(client, auth, **body):  # noqa: F811
    return client.post("/auth/passkeys/options", json=body, headers=auth)


def add(client, auth, device):  # noqa: F811
    return client.post("/auth/passkeys", json=device.create(options(client, auth).json()), headers=auth)


def sign_in(client, device, **kw):  # noqa: F811
    return client.post("/auth/passkeys/login", json=device.get(client.post("/auth/passkeys/login/options").json(), **kw))


def test_add_then_sign_in_without_a_password_or_a_code(client, db, auth, mails):  # noqa: F811
    device = Device()
    res = add(client, auth, device)
    assert res.status_code == 201 and res.json()["last_used_at"] is None
    [(to, link, key, language)] = mails
    assert to == EMAIL and link.endswith("/settings/account/sign-in") and key.startswith("passkey/") and language == "en"
    db.execute(update(User).where(User.email == EMAIL).values(two_step_at=datetime.now(timezone.utc)))
    client.cookies.clear()
    res = sign_in(client, device)
    assert res.status_code == 200 and res.json()["user"]["email"] == EMAIL and client.cookies["refresh_token"]
    [listed] = client.get("/auth/passkeys", headers=auth).json()
    assert listed["last_used_at"] and set(listed) == {"id", "os", "browser", "mobile", "created_at", "last_used_at"}
    # the device is told which keys the account has, so it can't be added twice
    assert [c["id"] for c in options(client, auth).json()["excludeCredentials"]] == [b64(device.id)]


def test_an_answer_works_once(client, auth):  # noqa: F811
    device = Device()
    add(client, auth, device)
    body = device.get(client.post("/auth/passkeys/login/options").json())
    assert client.post("/auth/passkeys/login", json=body).status_code == 200
    assert client.post("/auth/passkeys/login", json=body).json() == {"detail": "invalid_passkey"}


def test_a_challenge_expires(client, db, auth):  # noqa: F811
    device = Device()
    add(client, auth, device)
    body = device.get(client.post("/auth/passkeys/login/options").json())
    db.execute(update(PasskeyChallenge).values(expires_at=datetime.now(timezone.utc) - timedelta(seconds=1)))
    assert client.post("/auth/passkeys/login", json=body).status_code == 401


@pytest.mark.parametrize("change", [{"origin": "https://rayume.example"}, {"flags": UP}, {"key": ec.generate_private_key(ec.SECP256R1())}, {"id": b"unknown"}, {"count": -1}],
                         ids=["another site", "nobody checked", "another key", "unknown", "copied"])
def test_a_bad_answer_is_refused(client, db, auth, change):  # noqa: F811
    device = Device()
    device.count = 5
    add(client, auth, device)
    for name, value in change.items():
        setattr(device, name, value)
    assert sign_in(client, device).json() == {"detail": "invalid_passkey"}
    assert len(events(db, "auth.login_failed")) == 1


def test_a_passkey_opens_only_its_own_account(client, auth):  # noqa: F811
    device = Device()
    add(client, auth, device)
    assert sign_in(client, device, user=b64(b"someone-else")).status_code == 401


@pytest.mark.parametrize("bad", ["{}", "[]", "nope", "12", '{"id":"a","rawId":"a","type":"public-key","response":{"clientDataJSON":"e30","attestationObject":"oA","authenticatorData":"AA","signature":"AA"}}'])
def test_malformed_answers_are_refused_not_a_crash(client, auth, bad):  # noqa: F811
    assert client.post("/auth/passkeys/login", json={"credential": bad}).status_code == 401
    assert client.post("/auth/passkeys", json={"credential": bad}, headers=auth).status_code == 400


def test_a_sign_in_challenge_cant_add_a_passkey(client, auth):  # noqa: F811
    device = Device()
    mine = options(client, auth).json()
    mine["challenge"] = client.post("/auth/passkeys/login/options").json()["challenge"]
    assert client.post("/auth/passkeys", json=device.create(mine), headers=auth).json() == {"detail": "invalid_passkey"}


def test_an_old_session_needs_the_password_to_add_one(client, db, auth):  # noqa: F811
    db.execute(update(UserSession).values(created_at=datetime.now(timezone.utc) - timedelta(minutes=16)))
    assert options(client, auth).json() == {"detail": "password_needed"}
    assert options(client, auth, current_password="wrong-password").json() == {"detail": "wrong_password"}
    assert options(client, auth, current_password=PASSWORD).status_code == 200
    db.execute(update(User).where(User.email == EMAIL).values(password_hash=None))
    assert options(client, auth).json() == {"detail": "sign_in_again"}
    # a stolen access token without the cookie is no recent sign-in either
    db.execute(update(UserSession).values(created_at=datetime.now(timezone.utc)))
    client.cookies.clear()
    assert options(client, auth).status_code == 403


def test_removing_one_ends_it_and_only_the_owner_can(client, db, auth):  # noqa: F811
    device = Device()
    id = add(client, auth, device).json()["id"]
    other = {"Authorization": f"Bearer {register(client, email='zz-other@example.com', username='zz_other').json()['access_token']}"}
    assert client.get("/auth/passkeys", headers=other).json() == []
    assert client.delete(f"/auth/passkeys/{id}", headers=other).status_code == 404
    assert client.delete(f"/auth/passkeys/{id}", headers=auth).status_code == 204
    assert sign_in(client, device).status_code == 401


def test_a_disabled_account_stays_shut(client, db, auth):  # noqa: F811
    device = Device()
    add(client, auth, device)
    db.execute(update(User).where(User.email == EMAIL).values(disabled_at=datetime.now(timezone.utc)))
    assert sign_in(client, device).status_code == 401


def test_an_account_holds_twenty(client, db, auth):  # noqa: F811
    user_id = db.scalar(select(User.id).where(User.email == EMAIL))
    db.add_all(Passkey(user_id=user_id, credential_id=urandom(16), public_key=b"zz", sign_count=0) for _ in range(20))
    db.flush()
    assert options(client, auth).json() == {"detail": "too_many_passkeys"}


def test_wrong_passkeys_count_as_failed_logins(client, monkeypatch, auth):  # noqa: F811
    monkeypatch.setattr(passkeys.settings, "rate_limits_enabled", True)
    assert [client.post("/auth/passkeys/login", json={"credential": "{}"}).status_code for _ in range(11)] == [401] * 10 + [429]
    assert login(client).status_code == 429
