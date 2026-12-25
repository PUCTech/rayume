"""Passkeys (docs/security/README.md, Passkeys): sign in with a fingerprint, face or screen lock instead of a password."""

from datetime import datetime, timedelta, timezone
from typing import Annotated
from urllib.parse import urlsplit

from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from webauthn import generate_authentication_options, generate_registration_options, verify_authentication_response, verify_registration_response
from webauthn.helpers import (options_to_json_dict, parse_authentication_credential_json, parse_client_data_json,
                              parse_registration_credential_json)
from webauthn.helpers.exceptions import WebAuthnException
from webauthn.helpers.structs import AuthenticatorSelectionCriteria, PublicKeyCredentialDescriptor, ResidentKeyRequirement, UserVerificationRequirement

from ..auth_session import current_session, describe_device, start_session
from ..config import settings
from ..db import get_db
from ..dependencies import client_ip, get_current_user
from ..mail import frontend_page, send_passkey_added
from ..models import Log, LogLevel, Passkey, PasskeyChallenge, User
from ..rate_limits import by_ip, count_try, give_back
from ..schemas import PasskeyCredential, PasskeyOptionsRequest, PasskeyOut, TokenResponse
from .auth import LOGIN_FAILURES_LIMIT, check_current_password

router = APIRouter(prefix="/auth/passkeys", tags=["Auth"])

# where passkeys belong: the browser only offers them on this host, which is what makes them phishing-proof
ORIGIN = settings.frontend_url.rstrip("/")
RP_ID = urlsplit(ORIGIN).hostname

CHALLENGE_TTL = timedelta(minutes=5)
# each one writes a row; a wrong passkey counts as a failed login instead
CHALLENGES_LIMIT = 60, timedelta(minutes=15)
# how long after signing in a passkey can be added without the password
JUST_SIGNED_IN = timedelta(minutes=15)
PASSKEYS_PER_ACCOUNT = 20

BAD_PASSKEY = (WebAuthnException, ValueError, LookupError, TypeError, AttributeError)  # the library lets some malformed input through as these


def new_challenge(db: Session, challenge: bytes, user: User | None = None) -> None:
    db.add(PasskeyChallenge(challenge=challenge, user_id=user and user.id, expires_at=datetime.now(timezone.utc) + CHALLENGE_TTL))
    db.commit()


def spend_challenge(db: Session, client_data: bytes, user: User | None = None) -> bytes:
    """The challenge the browser signed, if we made it for this user (None: for a sign-in), in time. Gone once used, right or wrong."""
    sent = parse_client_data_json(client_data).challenge
    ours = db.scalar(delete(PasskeyChallenge).where(
        PasskeyChallenge.challenge == sent, PasskeyChallenge.expires_at > func.now(),
        PasskeyChallenge.user_id == user.id if user else PasskeyChallenge.user_id.is_(None)).returning(PasskeyChallenge.challenge))
    db.commit()
    if ours is None:
        raise ValueError("unknown_challenge")
    return ours


@router.post("/login/options", summary="Passkey sign-in options", responses={429: {"description": "rate_limited"}})
def login_options(request: Request, db: Session = Depends(get_db)) -> dict:
    """What `navigator.credentials.get` needs. It names no account, so it says nothing about who has one."""
    count_try(db, by_ip("passkey", request), CHALLENGES_LIMIT)
    options = generate_authentication_options(rp_id=RP_ID, user_verification=UserVerificationRequirement.REQUIRED)
    new_challenge(db, options.challenge)
    return options_to_json_dict(options)


@router.post("/login", summary="Passkey sign in", response_model=TokenResponse,
             responses={401: {"description": "invalid_passkey"}, 429: {"description": "rate_limited"}})
def login(body: PasskeyCredential, https_response: Response, request: Request, db: Session = Depends(get_db)) -> TokenResponse:
    """Sign in with a passkey. Never asks for the two-step code: the device already checked the person."""
    from_ip = by_ip("login", request)
    count_try(db, from_ip, LOGIN_FAILURES_LIMIT)
    db.commit()
    try:
        credential = parse_authentication_credential_json(body.credential)
        challenge = spend_challenge(db, credential.response.client_data_json)
        passkey = db.scalar(select(Passkey).where(Passkey.credential_id == credential.raw_id).with_for_update())
        user = passkey and db.get(User, passkey.user_id)
        if not user or not user.can_sign_in or credential.response.user_handle not in (None, user.public_id.encode()):
            raise ValueError("unknown_passkey")
        checked = verify_authentication_response(
            credential=credential, expected_challenge=challenge, expected_rp_id=RP_ID, expected_origin=ORIGIN,
            credential_public_key=passkey.public_key, credential_current_sign_count=passkey.sign_count, require_user_verification=True)
    except BAD_PASSKEY as exc:
        db.add(Log(level=LogLevel.warning, event="auth.login_failed", ip=client_ip(request)))
        db.commit()
        raise HTTPException(status_code=401, detail="invalid_passkey") from exc
    give_back(db, from_ip)
    passkey.sign_count, passkey.last_used_at = checked.new_sign_count, datetime.now(timezone.utc)
    tokens = start_session(db, user, https_response, request)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login", data={"method": "passkey"}))
    db.commit()
    return tokens


@router.get("", summary="Passkeys", response_model=list[PasskeyOut], responses={401: {"description": "invalid_token"}})
def list_passkeys(user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db)) -> list[PasskeyOut]:
    """The account's passkeys, newest first."""
    rows = db.scalars(select(Passkey).where(Passkey.user_id == user.id).order_by(Passkey.created_at.desc()))
    return [PasskeyOut(id=p.public_id, created_at=p.created_at, last_used_at=p.last_used_at, **describe_device(p.user_agent)) for p in rows]


@router.post("/options", summary="New passkey options",
             responses={400: {"description": "wrong_password"}, 401: {"description": "invalid_token"},
                        403: {"description": "password_needed or sign_in_again"}, 409: {"description": "too_many_passkeys"},
                        429: {"description": "rate_limited"}})
def new_passkey_options(body: PasskeyOptionsRequest, user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db),
                        received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None) -> dict:
    """What `navigator.credentials.create` needs. A passkey outlives the session that adds it, so a stolen one can't:
    it takes a sign-in from the last 15 minutes, or the password."""
    if body.current_password is not None:
        check_current_password(db, user, body.current_password, "auth.passkey_add_failed")
    else:
        session = current_session(db, received_token)
        if not session or session.user_id != user.id or datetime.now(timezone.utc) - session.created_at > JUST_SIGNED_IN:
            raise HTTPException(status_code=403, detail="password_needed" if user.has_password else "sign_in_again")
    count_try(db, f"passkey:user:{user.id}", CHALLENGES_LIMIT)
    have = db.scalars(select(Passkey.credential_id).where(Passkey.user_id == user.id)).all()
    if len(have) >= PASSKEYS_PER_ACCOUNT:
        raise HTTPException(status_code=409, detail="too_many_passkeys")
    options = generate_registration_options(
        rp_id=RP_ID, rp_name="Rayume", user_id=user.public_id.encode(), user_name=user.email, user_display_name=user.name,
        # kept on the device, so signing in never asks who you are first
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED, user_verification=UserVerificationRequirement.REQUIRED),
        exclude_credentials=[PublicKeyCredentialDescriptor(id=id) for id in have])
    new_challenge(db, options.challenge, user)
    return options_to_json_dict(options)


@router.post("", summary="Add passkey", status_code=201, response_model=PasskeyOut,
             responses={400: {"description": "invalid_passkey"}, 401: {"description": "invalid_token"}})
def add_passkey(body: PasskeyCredential, request: Request, background: BackgroundTasks, user: Annotated[User, Depends(get_current_user)],
                db: Session = Depends(get_db)) -> PasskeyOut:
    """Save the passkey the browser made from POST /auth/passkeys/options, and email the owner that it's there."""
    try:
        credential = parse_registration_credential_json(body.credential)
        checked = verify_registration_response(
            credential=credential, expected_challenge=spend_challenge(db, credential.response.client_data_json, user),
            expected_rp_id=RP_ID, expected_origin=ORIGIN, require_user_verification=True)
        passkey = Passkey(user_id=user.id, credential_id=checked.credential_id, public_key=checked.credential_public_key,
                          sign_count=checked.sign_count, user_agent=request.headers.get("user-agent", "")[:512] or None)
        db.add(passkey)
        db.flush()
    except (*BAD_PASSKEY, IntegrityError) as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail="invalid_passkey") from exc
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.passkey_added"))
    db.commit()
    background.add_task(send_passkey_added, user.email, frontend_page("/settings/account/sign-in", user.language), f"passkey/{passkey.id}", user.language)
    return PasskeyOut(id=passkey.public_id, created_at=passkey.created_at, last_used_at=None, **describe_device(passkey.user_agent))


@router.delete("/{passkey_id}", summary="Remove passkey", status_code=204, response_class=Response,
               responses={401: {"description": "invalid_token"}, 404: {"description": "not_found"}})
def remove_passkey(passkey_id: str, user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db)) -> Response:
    """It stops working at once. Never the only way in: an account always has a password or a provider, and the emailed code."""
    gone = db.execute(delete(Passkey).where(Passkey.public_id == passkey_id, Passkey.user_id == user.id)).rowcount
    if not gone:
        raise HTTPException(status_code=404, detail="not_found")
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.passkey_removed"))
    db.commit()
    return Response(status_code=204)
