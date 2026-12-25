import hmac
import secrets

import re

import httpx

from hashlib import sha256

from datetime import date, datetime, timedelta, timezone

from typing import Annotated, Literal, NamedTuple

from base64 import urlsafe_b64encode

from urllib.parse import quote, unquote, urlencode

from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, HTTPException, Path, Query, Response, Request
from fastapi.responses import JSONResponse, RedirectResponse

from sqlalchemy import select, func, update
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy.dialects.postgresql import insert

import jwt

from pydantic import BaseModel, EmailStr, HttpUrl

from ..config import settings
from ..dependencies import client_ip, get_current_user
from ..db import get_db
from ..mail import frontend_page, send_email_verification, send_password_reset, send_sign_in_code
from ..models import User, PasswordResetToken, SignInCode, Log, LogLevel
from ..rate_limits import by_ip, count_try, give_back, seconds_to_wait
from ..events import record
from ..schemas import CameFrom, ChangePasswordRequest, ForgotPasswordRequest, ResetCodeOut, VerifyResetCodeRequest, ResetPasswordRequest, VerifyEmailRequest, LoginRequest, SessionOut, SessionsOut, TokenResponse, TwoStepRequest, UserOut, RegisterRequest, RESERVED_USERNAMES
from ..security import hash_password, verify_password
from ..auth_session import current_session, describe_device, end_sessions, live_sessions, refresh_session, start_session

ProviderParam = Annotated[str, Path(description="`github` or `google`.")]
RedirectParam = Annotated[str, Query(description="Frontend path to land on after sign-in, e.g. `/resumes`.")]
LanguageParam = Annotated[
    Literal["en", "pt-BR"] | None,
    Query(description="The language of the page the sign-in started on. Stored on an account this sign-in creates, never on an existing one."),
]

router = APIRouter(prefix="/auth", tags=["Auth"])
# the later of termsUpdated and privacyUpdated in frontend/app/[lang]/legal/info.ts (legal.test.ts there checks it)
LEGAL_VERSION = date(2026, 12, 24)
OAUTH_STATE_TTL_SECONDS = 600
OAUTH_STATE_AUDIENCE = "rayume-oauth-state"
EMAIL_VERIFY_AUDIENCE = "rayume-email-verify"
EMAIL_VERIFY_TTL = timedelta(hours=24)

# Reduces timing differences that could reveal whether an email is registered
DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))

# Counted in rate_limits. Per visitor IP: dependencies.client_ip (CLIENT_IP_HEADER behind the hosting proxy)
LOGIN_FAILURES_LIMIT = 10, timedelta(minutes=15)
# wrong passwords for one email from any IP. Above what one IP can make in the hour (40), so no one stranger can lock
# somebody out
ACCOUNT_FAILURES_LIMIT = 50, timedelta(hours=1)
REGISTER_LIMIT = 5, timedelta(hours=1)
FORGOT_PASSWORD_LIMIT = 5, timedelta(hours=1)
# a refresh cookie can't be guessed; past this, dead ones from one IP stop writing log rows
REFRESH_FAILURES_LIMIT = 30, timedelta(minutes=15)
# reset emails one account gets per hour, whoever asks: keeps a stranger from flooding someone's inbox. Above what one
# IP can ask for (FORGOT_PASSWORD_LIMIT), so one stranger can't use up the owner's
RESET_EMAILS_PER_ACCOUNT = 12, timedelta(hours=1)
# an account's newest codes, so asking for many doesn't make one easier to guess
CODES_THAT_WORK = 3
PASSWORD_RESET_TTL = timedelta(minutes=30)
# the emailed code: 6 digits, so it lives briefly and few wrong guesses are allowed
PASSWORD_CODE_TTL = timedelta(minutes=15)
CODE_FAILURES_PER_ACCOUNT = 5, timedelta(minutes=15)
CODE_FAILURES_PER_IP = 20, timedelta(hours=1)
# sign-in codes one account gets per hour. Only someone with the password can ask for one
SIGN_IN_EMAILS_PER_ACCOUNT = 12, timedelta(hours=1)
# after the right code, how long the page has to save the new password
PASSWORD_CODE_VERIFIED_TTL = timedelta(minutes=10)
# verification emails one account gets per hour, the sign-up's included
VERIFY_EMAILS_LIMIT = 3, timedelta(hours=1)
# new passwords one account sets in a day, through the emailed link (the only way to change one)
PASSWORD_CHANGES_LIMIT = 3, timedelta(days=1)
PASSWORD_CHANGE_FAILURES_LIMIT = 5, timedelta(minutes=15)  # wrong current passwords, per user


@router.post("/login", summary="Login", response_model=TokenResponse, responses={400: {"description": "invalid_code"}, 401: {"description": "invalid_credentials"}, 403: {"description": "code_needed"}, 429: {"description": "rate_limited"}})
def login(body: LoginRequest, https_response: Response, request: Request, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Log in with email and password. Returns an access token and sets the refresh cookie. With two-step sign-in on,
    the right password alone emails a 6-digit code and answers 403 code_needed: send the same body again with `code`."""
    email = body.email.lower()
    from_ip, to_account = by_ip("login", request), f"login:email:{sha256(email.encode()).hexdigest()}"
    count_try(db, from_ip, LOGIN_FAILURES_LIMIT)
    count_try(db, to_account, ACCOUNT_FAILURES_LIMIT)
    db.commit()  # counted before the slow hash, so guesses sent together don't wait for each other or slip through

    user = db.scalar(select(User).where(User.email == email))

    password_hash = (
        user.password_hash
        if user is not None and user.can_sign_in
        else None
    )
    password_valid = verify_password(
        body.password,
        password_hash if password_hash is not None else DUMMY_PASSWORD_HASH,
    )

    if user is None or password_hash is None or not password_valid:
        db.add(
            Log(
                user_id = user.id if user is not None else None,
                level = LogLevel.warning,
                event = "auth.login_failed",
                ip = client_ip(request),
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="invalid_credentials")

    give_back(db, from_ip)
    give_back(db, to_account)
    if user.two_step:
        db.commit()  # the password was right: a refused code doesn't count as a failed login
        if body.code is None:
            queue_sign_in_code(db, user, background)
            # returned, not raised: an exception would drop the email with the other background tasks
            return JSONResponse({"detail": "code_needed"}, status_code=403)
        spend_sign_in_code(db, user, body.code, request)
    tokens_response = start_session(db, user, https_response, request)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login"))
    db.commit()
    return tokens_response


def queue_sign_in_code(db: Session, user: User, background: BackgroundTasks) -> None:
    count_try(db, f"sign-in-email:user:{user.id}", SIGN_IN_EMAILS_PER_ACCOUNT)
    code = f"{secrets.randbelow(10**6):06d}"
    row = SignInCode(user_id=user.id, code_hash=code_hash(user, code, "sign-in"), expires_at=datetime.now(timezone.utc) + PASSWORD_CODE_TTL)
    db.add(row)
    db.flush()
    background.add_task(send_sign_in_code, user.email, code, f"sign-in/{row.id}", user.language)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.sign_in_code_sent"))
    db.commit()


def spend_sign_in_code(db: Session, user: User, code: str, request: Request) -> None:
    """400 unless `code` is one of the account's newest, unused and in time; then none of its codes work again. The caller
    commits. Counted apart from reset codes, which anyone can guess at, so only someone with the password can lock this."""
    tries = [by_ip("code", request), f"sign-in-code:user:{user.id}"]
    count_try(db, tries[0], CODE_FAILURES_PER_IP)
    count_try(db, tries[1], CODE_FAILURES_PER_ACCOUNT)
    newest = select(SignInCode.id).where(SignInCode.user_id == user.id).order_by(SignInCode.created_at.desc()).limit(CODES_THAT_WORK)
    row = db.scalar(select(SignInCode).where(
        SignInCode.id.in_(newest), SignInCode.code_hash == code_hash(user, code, "sign-in"),
        SignInCode.used_at.is_(None), SignInCode.expires_at > func.now()).with_for_update())
    if row is None:
        db.add(Log(user_id=user.id, level=LogLevel.warning, event="auth.sign_in_code_failed", ip=client_ip(request)))
        db.commit()
        raise HTTPException(status_code=400, detail="invalid_code")
    for key in tries:
        give_back(db, key)
    db.execute(update(SignInCode).where(SignInCode.user_id == user.id, SignInCode.used_at.is_(None)).values(used_at=func.now()))


@router.put("/two-step", summary="Two-step sign-in", response_model=UserOut,
            responses={400: {"description": "wrong_password, no_password or email_unverified"}, 401: {"description": "invalid_token"},
                       429: {"description": "rate_limited"}})
def set_two_step(body: TwoStepRequest, user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db)) -> User:
    """Turn two-step sign-in on or off with the current password, so a stolen session can't turn it off. Turning it on
    needs a confirmed email, or a typo in it would lock the owner out."""
    user = db.get(User, user.id, with_for_update=True)
    check_current_password(db, user, body.current_password, "auth.two_step_change_failed")
    if body.on and not user.email_verified:
        raise HTTPException(status_code=400, detail="email_unverified")
    if body.on != user.two_step:
        user.two_step_at = datetime.now(timezone.utc) if body.on else None
        db.add(Log(user_id=user.id, level=LogLevel.info, event=f"auth.two_step_{'on' if body.on else 'off'}"))
    db.commit()
    return user


@router.post("/register", summary="Register", status_code=201, response_model=TokenResponse, responses={409: {"description": "email_taken or username_taken"}, 429: {"description": "rate_limited"}})
def register(body: RegisterRequest, https_response: Response, request: Request, background: BackgroundTasks,
             db: Session = Depends(get_db),) -> TokenResponse:
    """Create an account and log it in. Returns an access token and sets the refresh cookie."""
    # saved with the account, so a sign-up that fails doesn't count
    count_try(db, by_ip("register", request), REGISTER_LIMIT)
    email = body.email.lower()
    username = body.username.lower()

    existing_email = db.scalar(select(User.id).where(User.email == email))
    if existing_email is not None:
        raise HTTPException(status_code=409, detail="email_taken")

    existing_username = db.scalar(
        select(User.id).where(func.lower(User.username) == username)
    )
    if existing_username is not None:
        raise HTTPException(status_code=409, detail="username_taken")

    user = User(
        name=body.name,
        email=email,
        username=username,
        language=body.language,
        preferences={"usage_events": True},  # the policy they sign up under says so
        password_hash=hash_password(body.password),
        legal_version=LEGAL_VERSION,
    )

    try:
        db.add(user)
        db.flush()

        token_response = start_session(db, user, https_response, request)
        db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login", ip=client_ip(request)))
        record(db, user, "account.created", method="email", language=user.language, came_from=body.came_from)
        queue_verification_email(db, user, background)
        db.commit()
    except IntegrityError as exc:
        db.rollback()

        constraint_name = getattr(
            getattr(exc.orig, "diag", None), "constraint_name", None
        )

        if constraint_name == "users_email_key":
            raise HTTPException(status_code=409, detail="email_taken") from exc

        if constraint_name == "uq_users_username_lower":
            raise HTTPException(status_code=409, detail="username_taken") from exc

        raise

    return token_response


@router.post("/refresh", summary="Refresh", response_model=TokenResponse, responses={401: {"description": "invalid_credentials"}, 429: {"description": "rate_limited"}})
def refresh(
    http_response: Response,
    request: Request,
    db: Session = Depends(get_db),
    received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None,
):
    """Swap the refresh cookie for a new access token. Rotates the cookie; one that was already replaced twice ends the session."""
    try:
        if not received_token:
            raise HTTPException(status_code=401, detail="invalid_credentials")
        token_response = refresh_session(db, received_token, http_response, request)
    except HTTPException as exc:
        if received_token:  # no cookie means a signed-out visitor, not a failed refresh
            count_try(db, by_ip("refresh", request), REFRESH_FAILURES_LIMIT)
            db.add(Log(level=LogLevel.warning, event="auth.refresh_failed", ip=client_ip(request)))
            db.commit()
        error_response = JSONResponse(status_code=401, content={"detail": exc.detail})
        error_response.delete_cookie("refresh_token", path="/auth")
        return error_response
    http_response.headers["Cache-Control"] = "no-store"
    return token_response


def queue_verification_email(db: Session, user: User, background: BackgroundTasks) -> None:
    """Email a link that proves the user owns `user.email`. Stateless: a JWT naming the user and the email, so
    it dies when the email changes. 429 past 3 an hour for one account."""
    count_try(db, f"verify-email:user:{user.id}", VERIFY_EMAILS_LIMIT)
    jti = secrets.token_urlsafe(12)
    token = jwt.encode(
        {"sub": user.public_id, "email": user.email, "jti": jti, "iss": settings.jwt_issuer,
         "aud": EMAIL_VERIFY_AUDIENCE, "exp": datetime.now(timezone.utc) + EMAIL_VERIFY_TTL},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.email_verification_sent"))
    # in the fragment, like the reset link: browsers never send it to a server or in a Referer
    background.add_task(
        send_email_verification, user.email, frontend_page(f"/verify-email#token={token}", user.language), f"email-verify/{jti}", user.language
    )


@router.post("/email/verify", summary="Verify email", status_code=204, response_class=Response, responses={400: {"description": "invalid_token"}})
def verify_email(body: VerifyEmailRequest, db: Session = Depends(get_db)) -> Response:
    """Mark the email as confirmed with the token from a verification email. No bearer: the link may open anywhere."""
    try:
        claims = jwt.decode(body.token, settings.jwt_secret, algorithms=[settings.jwt_algorithm], issuer=settings.jwt_issuer,
                            audience=EMAIL_VERIFY_AUDIENCE, options={"require": ["exp", "iss", "aud", "sub", "email"]})
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=400, detail="invalid_token")
    user = db.scalar(select(User).where(User.public_id == claims["sub"], User.disabled_at.is_(None)).with_for_update())
    if user is None or user.email != claims["email"]:
        raise HTTPException(status_code=400, detail="invalid_token")
    # a second click is fine: the link only ever says "this inbox is theirs"
    if user.email_verified_at is None:
        user.email_verified_at = datetime.now(timezone.utc)
        db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.email_verified"))
        db.commit()
    return Response(status_code=204)


@router.post("/email/resend", summary="Resend verification email", status_code=202, response_class=Response,
             responses={401: {"description": "invalid_token"}, 429: {"description": "rate_limited"}})
def resend_verification(user: Annotated[User, Depends(get_current_user)], background: BackgroundTasks,
                        db: Session = Depends(get_db)) -> Response:
    """Send the verification email again. Nothing is sent when the email is already confirmed."""
    if user.email_verified_at is not None:
        return Response(status_code=202)
    queue_verification_email(db, user, background)
    db.commit()
    return Response(status_code=202)


@router.post("/password/forgot", summary="Forgot password", status_code=202, response_class=Response,
             responses={404: {"description": "no_account"}, 429: {"description": "rate_limited"}})
def forgot_password(body: ForgotPasswordRequest, request: Request, background: BackgroundTasks, db: Session = Depends(get_db)) -> Response:
    """Email a 6-digit code to choose a new password. 404 no_account when no account that can sign in has the email: sign-up's
    409 email_taken already tells that, under the same kind of per-IP limit, so hiding it here only hurt the page."""
    ip = client_ip(request)
    count_try(db, by_ip("forgot", request), FORGOT_PASSWORD_LIMIT)

    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user is None or not user.can_sign_in:
        db.add(Log(level=LogLevel.info, event="auth.password_reset_requested", ip=ip))
        db.commit()  # counted by the per-IP limit, so this can't be used to try emails freely
        raise HTTPException(status_code=404, detail="no_account")
    count_try(db, f"reset-email:user:{user.id}", RESET_EMAILS_PER_ACCOUNT)
    code = f"{secrets.randbelow(10**6):06d}"
    row = PasswordResetToken(user_id=user.id, token_hash=code_hash(user, code), expires_at=datetime.now(timezone.utc) + PASSWORD_CODE_TTL)
    db.add(row)
    db.flush()
    # after the response, in the account's language
    background.add_task(send_password_reset, user.email, code, f"password-reset/{row.id}", user.language)

    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.password_reset_requested", ip=ip))
    db.commit()
    return Response(status_code=202)


def code_hash(user: User, code: str, kind: Literal["reset", "sign-in"] = "reset") -> str:
    """An emailed code as stored: keyed and tied to its account, so a code is worthless without the secret and the
    email it went to, and it can't be sent to /password/reset as a token (those are plain SHA-256)."""
    return hmac.new(settings.jwt_secret.encode(), f"{kind}-code:{user.public_id}:{code}".encode(), sha256).hexdigest()


@router.post("/password/verify", summary="Verify reset code", response_model=ResetCodeOut,
             responses={400: {"description": "invalid_code"}, 429: {"description": "rate_limited"}})
def verify_reset_code(body: VerifyResetCodeRequest, request: Request, db: Session = Depends(get_db)) -> ResetCodeOut:
    """Trade the 6-digit code from the forgot-password email for a one-time token that POST /auth/password/reset
    takes. Wrong codes are capped per account and per IP; a wrong email answers like a wrong code."""
    ip = client_ip(request)
    tries = [by_ip("code", request)]
    count_try(db, tries[0], CODE_FAILURES_PER_IP)
    user = db.scalar(select(User).where(User.email == body.email))
    user = user if user and user.can_sign_in else None
    if user is not None:
        tries.append(f"code:user:{user.id}")
        # locked even for the right code, or the cap would only slow a guesser down
        count_try(db, tries[1], CODE_FAILURES_PER_ACCOUNT)
    newest = user and select(PasswordResetToken.id).where(PasswordResetToken.user_id == user.id).order_by(PasswordResetToken.created_at.desc()).limit(CODES_THAT_WORK)
    row = user and db.scalar(select(PasswordResetToken).where(
        PasswordResetToken.id.in_(newest), PasswordResetToken.token_hash == code_hash(user, body.code),
        PasswordResetToken.used_at.is_(None), PasswordResetToken.expires_at > func.now()).with_for_update())
    if not row:
        db.add(Log(user_id=user.id if user else None, level=LogLevel.warning, event="auth.password_code_failed", ip=ip))
        db.commit()
        raise HTTPException(status_code=400, detail="invalid_code")
    for key in tries:
        give_back(db, key)
    # the code becomes a token: the code itself stops working, the token lets the page save one password
    token = secrets.token_urlsafe(32)
    row.token_hash = sha256(token.encode("utf-8")).hexdigest()
    row.expires_at = datetime.now(timezone.utc) + PASSWORD_CODE_VERIFIED_TTL
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.password_code_verified", ip=ip))
    db.commit()
    return ResetCodeOut(token=token)


@router.post("/password/reset", summary="Reset password", response_model=TokenResponse,
             responses={400: {"description": "invalid_token"}, 429: {"description": "too_many_password_changes"}})
def reset_password(body: ResetPasswordRequest, https_response: Response, request: Request, db: Session = Depends(get_db)) -> TokenResponse:
    """Set a new password with the token POST /auth/password/verify gives for the emailed code (or a link from before
    codes, while one lives): forgot, change and set-a-password all end here. Signs out
    every session, then starts a new one. At most 3 a day per account; a refused link stays good until it expires."""
    row = db.scalar(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == sha256(body.token.encode("utf-8")).hexdigest(),
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.expires_at > func.now(),
        )
        .with_for_update()
    )
    # locked, so two links used at once can't both slip under the daily cap
    user = row and db.get(User, row.user_id, with_for_update=True)
    if not user or not user.can_sign_in:
        raise HTTPException(status_code=400, detail="invalid_token")
    count_password_change(db, user)

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(body.password)
    # the link came to their inbox, so the email is theirs too
    user.email_verified_at = user.email_verified_at or datetime.now(timezone.utc)
    # this link and any other still out, and every session: whoever knew the old password is out
    db.execute(update(PasswordResetToken).where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None)).values(used_at=now))
    end_sessions(db, user, "password")

    token_response = start_session(db, user, https_response, request)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.password_reset"))
    db.commit()
    return token_response


def count_password_change(db: Session, user: User) -> None:
    """429 once the account changed its password 3 times in a day, by email code or in Settings together. Saved with
    the new password, so a change that fails doesn't count."""
    count_try(db, f"password-change:user:{user.id}", PASSWORD_CHANGES_LIMIT, "too_many_password_changes")


def check_current_password(db: Session, user: User, password: str, failed: str) -> None:
    """400 unless it's the account's password; 429 after 5 wrong ones, whichever setting asked. `failed` names the log row."""
    if not user.password_hash:
        raise HTTPException(status_code=400, detail="no_password")
    failures = f"password-check:user:{user.id}"
    count_try(db, failures, PASSWORD_CHANGE_FAILURES_LIMIT)
    if not verify_password(password, user.password_hash):
        db.add(Log(user_id=user.id, level=LogLevel.warning, event=failed))
        db.commit()
        raise HTTPException(status_code=400, detail="wrong_password")
    give_back(db, failures)


@router.post("/password/change", summary="Change password", response_model=TokenResponse,
             responses={400: {"description": "wrong_password or no_password"}, 401: {"description": "invalid_token"},
                        429: {"description": "rate_limited or too_many_password_changes"}})
def change_password(body: ChangePasswordRequest, https_response: Response, request: Request, user: Annotated[User, Depends(get_current_user)],
                    db: Session = Depends(get_db)) -> TokenResponse:
    """Change the password in Settings with the current one. An account without one sets it by the emailed code
    (/auth/password/forgot), so a session alone never sets a password. Signs out every other session and starts a
    new one here; counts toward the 3 changes a day."""
    user = db.get(User, user.id, with_for_update=True)
    check_current_password(db, user, body.current_password, "auth.password_change_failed")
    count_password_change(db, user)
    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(body.new_password)
    # any reset code still out, and every session: whoever knew the old password is out
    db.execute(update(PasswordResetToken).where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None)).values(used_at=now))
    end_sessions(db, user, "password")
    token_response = start_session(db, user, https_response, request)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.password_changed"))
    db.commit()
    return token_response


@router.get("/sessions", summary="Sessions", response_model=SessionsOut, responses={401: {"description": "invalid_token"}})
def list_sessions(user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db),
                  received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None) -> SessionsOut:
    """Every device signed in to this account (this one first): its OS and browser, country and last use."""
    here = current_session(db, received_token)
    alive = sorted(live_sessions(db, user), key=lambda s: s is not here)  # stable: keeps newest first after this one
    sessions = [SessionOut(current=s is here, country=s.country, extension=s.client == "extension",
                           last_used_at=s.last_seen_at, **describe_device(s.user_agent)) for s in alive]
    db.commit()  # devices from before `sessions` may have just become some
    return SessionsOut(others=sum(not s.current for s in sessions), sessions=sessions)


@router.delete("/sessions/others", summary="Sign out other sessions", status_code=204, response_class=Response,
               responses={401: {"description": "invalid_token"}})
def sign_out_others(user: Annotated[User, Depends(get_current_user)], db: Session = Depends(get_db),
                    received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None) -> Response:
    """Sign out every other device; this one stays signed in. Their access tokens stop working at once."""
    ended = end_sessions(db, user, "other_device", keep=current_session(db, received_token))
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.signed_out_others", data={"sessions": ended}))
    db.commit()
    return Response(status_code=204)


@router.post("/logout", summary="Logout", status_code=204, response_class=Response)
def logout(
    db: Session = Depends(get_db),
    received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None,
) -> Response:
    """End the session behind the refresh cookie and clear it."""
    if session := current_session(db, received_token):
        session.ended_at, session.end_reason = func.now(), "logout"
        db.add(Log(user_id=session.user_id, level=LogLevel.info, event="auth.logout"))
        db.commit()

    response = Response(status_code=204)
    response.delete_cookie("refresh_token", path="/auth")
    return response

def normalize_frontend_path(value: str) -> str:
    path = quote(value, safe="/%?&=+#:@!$'()*;,[]")
    decoded = unquote(path)

    if (
        not path.startswith("/")
        or decoded.startswith("//")
        or "\\" in decoded
        or not decoded.isprintable()
    ):
        raise ValueError("invalid_redirect_to")

    return path


class OAuthProvider(NamedTuple):
    client_id: str
    secret: str
    redirect_uri: str
    authorize_url: str
    token_url: str
    scope: str
    # LinkedIn's web flow takes only the five documented token fields; with PKCE added it answers 401 invalid_client
    pkce: bool = True


def provider_config(provider: str) -> OAuthProvider:
    if provider == "github":
        return OAuthProvider(settings.github_client_id, settings.github_client_secret, settings.github_redirect_uri,
                "https://github.com/login/oauth/authorize", "https://github.com/login/oauth/access_token",
                "read:user user:email")
    if provider == "google":
        return OAuthProvider(settings.google_client_id, settings.google_client_secret, settings.google_redirect_uri,
                "https://accounts.google.com/o/oauth2/v2/auth", "https://oauth2.googleapis.com/token",
                "openid email profile")
    if provider == "linkedin":
        return OAuthProvider(settings.linkedin_client_id, settings.linkedin_client_secret, settings.linkedin_redirect_uri,
                             "https://www.linkedin.com/oauth/v2/authorization", "https://www.linkedin.com/oauth/v2/accessToken",
                             "openid profile email", pkce=False)
    raise HTTPException(status_code=404, detail="unknown_provider")


def start_oauth(provider: str, redirect_to: str, link_user: User | None = None, language: str | None = None,
                came_from: str | None = None) -> Response:
    config = provider_config(provider)
    try:
        frontend_path = normalize_frontend_path(redirect_to)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="invalid_redirect_to") from exc

    if not config.client_id or not config.secret:
        raise HTTPException(status_code=503, detail=f"{provider}_oauth_not_configured")

    state = secrets.token_urlsafe(32)
    code_verifier = secrets.token_urlsafe(32)
    code_challenge = (urlsafe_b64encode(sha256(code_verifier.encode("ascii")).digest()).decode("ascii").rstrip("="))

    signed_state = jwt.encode(
        {
            "state": state,
            "provider": provider,
            "link_user": link_user.public_id if link_user else None,
            "redirect_to": frontend_path,
            "language": language,
            "came_from": came_from,
            "code_verifier": code_verifier,
            "iss": settings.jwt_issuer,
            "aud": OAUTH_STATE_AUDIENCE,
            "exp": datetime.now(timezone.utc) + timedelta(seconds=OAUTH_STATE_TTL_SECONDS)
        },
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )

    query = {
        "client_id": config.client_id,
        "redirect_uri": config.redirect_uri,
        "response_type": "code",
        "scope": config.scope,
        "state": state,
    }
    if config.pkce:
        query.update(code_challenge=code_challenge, code_challenge_method="S256")
    params = urlencode(query)
    url = f"{config.authorize_url}?{params}"
    response = JSONResponse({"url": url}) if link_user else RedirectResponse(url, status_code=302)
    response.set_cookie(
        key = "oauth_state",
        value = signed_state,
        max_age = OAUTH_STATE_TTL_SECONDS,
        httponly=True,
        secure = True,
        samesite = "lax",
        path=f"/auth/{provider}/callback",
    )

    return response


@router.get("/{provider}", summary="OAuth sign in", status_code=302, response_class=RedirectResponse, responses={400: {"description": "invalid_redirect_to"}, 404: {"description": "unknown_provider"}, 503: {"description": "<provider>_oauth_not_configured"}})
def oauth_sign_in(provider: ProviderParam, redirect_to: RedirectParam = "/", language: LanguageParam = None,
                  came_from: Annotated[CameFrom | None, Query(description="The site the visitor came from, for an account this sign-in creates.")] = None) -> Response:
    """Start GitHub or Google sign-in: redirects to the provider, which comes back to the callback.

    Open it in a browser; Swagger can't follow the provider's login page. 503 when the provider's client id and secret aren't set.
    """
    return start_oauth(provider, redirect_to, language=language, came_from=came_from)


@router.post("/{provider}/link", summary="Link provider", responses={401: {"description": "invalid_token"}, 400: {"description": "invalid_redirect_to"}, 404: {"description": "unknown_provider"}, 503: {"description": "<provider>_oauth_not_configured"}})
def oauth_link(provider: ProviderParam, current_user: Annotated[User, Depends(get_current_user)],
               redirect_to: RedirectParam = "/") -> Response:
    """Connect GitHub or Google to the signed-in account.

    Returns the provider URL as JSON instead of redirecting, so the frontend can send its bearer token first.
    """
    return start_oauth(provider, redirect_to, current_user)


def read_oauth_state(provider: str, cookie: str, state: str) -> dict:
    claims = jwt.decode(
        cookie,
        settings.jwt_secret,
        algorithms=[settings.jwt_algorithm],
        issuer=settings.jwt_issuer,
        audience=OAUTH_STATE_AUDIENCE,
        options={
            "require": [
                "exp", "iss", "aud", "state",
                "provider", "redirect_to", "code_verifier",
            ]
        },
    )

    if (
        claims["provider"] != provider
        or not state.isascii()
        or not secrets.compare_digest(claims["state"], state)
    ):
        raise ValueError("invalid_oauth_state")

    return claims


class GitHubProfile(BaseModel):
    id: int
    login: str
    name: str | None = None
    avatar_url: HttpUrl | None = None


class GitHubEmail(BaseModel):
    email: EmailStr
    primary: bool
    verified: bool


class GoogleProfile(BaseModel):
    sub: str
    email: EmailStr
    email_verified: bool
    name: str | None = None
    picture: HttpUrl | None = None


class LinkedInProfile(BaseModel):
    sub: str
    email: EmailStr | None = None
    email_verified: bool = False
    name: str | None = None
    picture: HttpUrl | None = None


def exchange_code(client: httpx.Client, provider: str, code: str, verifier: str) -> None:
    config = provider_config(provider)
    data = {
        "client_id": config.client_id, "client_secret": config.secret, "redirect_uri": config.redirect_uri,
        "code": code, "grant_type": "authorization_code",
    }
    if config.pkce:
        data["code_verifier"] = verifier
    response = client.post(config.token_url, data=data, headers={"Accept": "application/json"})
    response.raise_for_status()
    payload = response.json()
    token = payload.get("access_token") if isinstance(payload, dict) else None
    if not isinstance(token, str) or not token:
        raise ValueError("token_exchange_failed")
    client.headers.update({"Authorization": f"Bearer {token}", "Accept": "application/json"})


def github_email(client: httpx.Client) -> str:
    response = client.get(
        "https://api.github.com/user/emails", params={"per_page": 100}
    )
    response.raise_for_status()

    for item in response.json():
        address = GitHubEmail.model_validate(item)
        if address.primary and address.verified:
            return address.email.lower()
    raise ValueError("github_verified_email_missing")


class AccountLinkRequired(ValueError):
    pass


# what the login page can tell the user; anything else (bad state, provider errors, a disabled account) stays generic
FAILURE_REASONS = {
    "oauth_cancelled": "cancelled",
    "oauth_state_missing": "expired",
    "verified_email_missing": "email_missing",
    "identity_already_linked": "identity_taken",
    "email_mismatch": "email_mismatch",
    "rate_limited": "rate_limited",
}


def resolve_oauth_user(db: Session, client: httpx.Client, provider: str, link_user: str | None,
                       ip: str | None) -> tuple[User, bool]:
    """The user to sign in, and whether this call created it."""
    if provider == "github":
        response = client.get("https://api.github.com/user")
        response.raise_for_status()
        profile = GitHubProfile.model_validate(response.json())
        subject, login, name, picture = str(profile.id), profile.login, profile.name, profile.avatar_url
        column = User.github_id
        email = None
    elif provider == "google":
        response = client.get("https://openidconnect.googleapis.com/v1/userinfo")
        response.raise_for_status()
        google = GoogleProfile.model_validate(response.json())
        if not google.sub:
            raise ValueError("invalid_google_profile")
        if not google.email_verified:
            raise ValueError("verified_email_missing")
        email = google.email.lower()
        subject, login, name, picture = google.sub, email.split("@")[0], google.name, google.picture
        column = User.google_id
    elif provider == "linkedin":
        response = client.get("https://api.linkedin.com/v2/userinfo")
        response.raise_for_status()
        linkedin = LinkedInProfile.model_validate(response.json())
        if not linkedin.sub.strip():
            raise ValueError("invalid_linkedin_profile")

        email = linkedin.email.lower() if linkedin.email and linkedin.email_verified else None
        subject = linkedin.sub
        login = email.split("@")[0] if email else ""
        name, picture = linkedin.name, linkedin.picture
        column = User.linkedin_id
    else:
        raise ValueError("unknown_provider")

    by_subject = select(User).where(column == subject)
    user = db.scalar(by_subject)
    if user is not None:
        if link_user and user.public_id != link_user:
            raise ValueError("identity_already_linked")
        return user, False

    if provider == "github":
        email = github_email(client)
    if not email:
        raise ValueError("verified_email_missing")

    by_email = select(User).where(func.lower(User.email) == email)
    if link_user:
        user = db.scalar(by_email.where(User.public_id == link_user).with_for_update())
        if user is None:
            raise ValueError("email_mismatch")
        if user.disabled_at or getattr(user, column.key) not in (None, subject):
            raise ValueError("account_unavailable")
        setattr(user, column.key, subject)
        # the provider verified this same email
        user.email_verified_at = user.email_verified_at or datetime.now(timezone.utc)
        db.flush()
        return user, False

    base = re.sub(r"[^a-z0-9_-]", "_", login.lower())[:30]
    if len(base) < 3 or base in RESERVED_USERNAMES:
        base = f"{provider}-{secrets.token_hex(4)}"

    for attempt in range(5):
        existing = db.scalar(by_email)
        if existing is not None:
            linked_id = getattr(existing, column.key)
            if not existing.can_sign_in or linked_id not in (None, subject):
                raise ValueError("account_unavailable")
            if linked_id == subject:
                return existing, False
            raise AccountLinkRequired()
        # shares register's 5 sign-ups per IP per hour; saved with the account
        if attempt == 0 and seconds_to_wait(db, f"register:ip:{ip}", REGISTER_LIMIT):
            raise ValueError("rate_limited")

        suffix = str(attempt) if attempt else ""
        username = base[: 30 - len(suffix)] + suffix

        statement = (
            insert(User)
            .values(
                **{column.key: subject},
                email=email,
                username=username,
                name=(name or login)[:100],
                picture_url=str(picture) if picture else None,
                password_hash=None,
                legal_version=LEGAL_VERSION,
                email_verified_at=func.now(),  # every provider path above requires a verified email
            )
            .on_conflict_do_nothing()
            .returning(User)
        )
        user = db.scalar(statement)
        if user is not None:
            return user, True

        # Another callback may have created this provider account first.
        user = db.scalar(by_subject)
        if user is not None:
            return user, False

    raise ValueError("username_unavailable")


@router.get("/{provider}/callback", summary="OAuth callback", status_code=302, response_class=RedirectResponse)
def oauth_callback(
    provider: ProviderParam,
    request: Request,
    db: Session = Depends(get_db),
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    oauth_state: Annotated[str | None, Cookie()] = None,
) -> RedirectResponse:
    """The provider calls this, not the frontend. Redirects to the frontend signed in, or to `/login?error=oauth_failed`."""
    provider_config(provider)
    frontend_url = settings.frontend_url.rstrip("/")
    ip = client_ip(request)

    try:
        # shares /auth/login's 10 failures per IP per 15 minutes; checked before any call to the provider
        if seconds_to_wait(db, by_ip("login", request), LOGIN_FAILURES_LIMIT):
            raise ValueError("rate_limited")
        db.commit()  # counted, and the connection goes back while the provider answers
        if error:
            raise ValueError("oauth_cancelled")
        # gone after 10 minutes, or already spent: LinkedIn can call back twice with one state
        if not oauth_state:
            raise ValueError("oauth_state_missing")
        if not code or not state:
            raise ValueError("incomplete_oauth_callback")

        claims = read_oauth_state(provider, oauth_state, state)

        with httpx.Client(timeout=5.0) as client:
            exchange_code(client, provider, code, claims["code_verifier"])
            user, created = resolve_oauth_user(db, client, provider, claims.get("link_user"), ip)

        # Lock the row and read its current disabled_at before opening a session.
        user = db.scalar(
            select(User)
            .where(User.id == user.id)
            .with_for_update(read=True)
            .execution_options(populate_existing=True)
        )
        if user is None or not user.can_sign_in:
            raise ValueError("account_unavailable")
        # a new account speaks the language of the page it was made from (the sign-up form sends it too)
        if created:
            if claims.get("language") in ("en", "pt-BR"):
                user.language = claims["language"]
            user.preferences = {"usage_events": True}  # like register's

        response = RedirectResponse(
            url=frontend_url + claims["redirect_to"],
            status_code=302,
        )
        give_back(db, by_ip("login", request))
        if start_session(db, user, response, request).restored:  # the page says so
            response.headers["location"] += ("&" if "?" in claims["redirect_to"] else "?") + "restored=1"
        # an ip only on sign-ups, like register's
        db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login", ip=ip if created else None))
        if created:
            record(db, user, "account.created", method=provider, language=user.language, came_from=claims.get("came_from"))
        db.commit()

    except (jwt.InvalidTokenError, httpx.HTTPError, IntegrityError, ValueError) as exc:
        db.rollback()
        if str(exc) != "rate_limited":  # like /auth/login, a blocked attempt writes no row
            db.add(Log(level=LogLevel.warning, event="auth.login_failed", ip=ip))
            db.commit()

        query = {"error": "oauth_failed", "provider": provider}
        if reason := FAILURE_REASONS.get(str(exc)):
            query["reason"] = reason
        if isinstance(exc, AccountLinkRequired):
            query = {"error": "account_link_required", "provider": provider, "redirect_to": claims["redirect_to"]}
        response = RedirectResponse(
            url=f"{frontend_url}/login?{urlencode(query)}",
            status_code=302,
        )

    response.delete_cookie(
        "oauth_state",
        path=f"/auth/{provider}/callback",
        secure=True,
        httponly=True,
        samesite="lax",
    )
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response
