import secrets

import re

import httpx

from hashlib import sha256

from datetime import datetime, timedelta, timezone

from typing import Annotated

from base64 import urlsafe_b64encode

from urllib.parse import quote, unquote, urlencode

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, Request
from fastapi.responses import JSONResponse, RedirectResponse

from sqlalchemy import select, func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy.dialects.postgresql import insert

import jwt

from pydantic import BaseModel, EmailStr, HttpUrl

from ..config import settings
from ..db import get_db
from ..models import User, RefreshToken, Log, LogLevel
from ..schemas import LoginRequest, TokenResponse, UserOut, RegisterRequest, RESERVED_USERNAMES
from ..security import create_access_token, hash_password, verify_password
from ..auth_session import start_session, revoke_token_family, find_and_lock_refresh_token, set_refresh_cookie

router = APIRouter(prefix="/auth", tags=["auth"])
OAUTH_STATE_TTL_SECONDS = 600
OAUTH_STATE_AUDIENCE = "rayume-oauth-state"

# Reduces timing differences that could reveal whether an email is registered
DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))

# Per client IP, counted from logs so every API instance shares them.
# Behind a proxy this needs the real client IP: docs/todo/security-proxy-client-ip.md
LOGIN_FAILURES_LIMIT = 10, timedelta(minutes=15)
REGISTER_LIMIT = 5, timedelta(hours=1)


def check_rate_limit(db: Session, event: str, ip: str | None, limit: tuple[int, timedelta]):
    max_events, window = limit
    if ip is None:
        return
    count = db.scalar(
        select(func.count())
        .select_from(Log)
        .where(Log.event == event, Log.ip == ip, Log.created_at > func.now() - window)
    )
    if count >= max_events:
        raise HTTPException(status_code=429, detail="rate_limited", headers={"Retry-After": str(int(window.total_seconds()))})


@router.post("/login", response_model=TokenResponse, responses={401: {"description": "invalid_credentials"}, 429: {"description": "rate_limited"}})
def login(body: LoginRequest, https_response: Response, request: Request, db: Session = Depends(get_db)):
    """Log in with email and password. Returns an access token and sets the refresh cookie."""
    client_ip = request.client.host if request.client else None
    check_rate_limit(db, "auth.login_failed", client_ip, LOGIN_FAILURES_LIMIT)

    user = db.scalar(select(User).where(User.email == body.email.lower()))

    password_hash = (
        user.password_hash
        if user is not None and user.disabled_at is None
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
                ip = client_ip,
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="invalid_credentials")

    tokens_response = start_session(db, user, https_response)
    db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login"))
    db.commit()
    return tokens_response


@router.post("/register", status_code=201, response_model=TokenResponse, responses={409: {"description": "email_taken or username_taken"}, 429: {"description": "rate_limited"}})
def register(body: RegisterRequest, https_response: Response, request: Request, db: Session = Depends(get_db),) -> TokenResponse:
    """Create an account and log it in. Returns an access token and sets the refresh cookie."""
    client_ip = request.client.host if request.client else None
    # only register's auth.login row carries an ip, so this counts accounts created, not logins
    check_rate_limit(db, "auth.login", client_ip, REGISTER_LIMIT)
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
        email=body.email,
        username=username,
        language=body.language,
        password_hash=hash_password(body.password),
    )

    try:
        db.add(user)
        db.flush()

        token_response = start_session(db, user, https_response)
        db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login", ip=client_ip))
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


@router.post("/refresh", response_model=TokenResponse, responses={401: {"description": "invalid_credentials"}})
def refresh(
    http_response: Response,
    db: Session = Depends(get_db),
    received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None,
):
    """Swap the refresh cookie for a new access token. Rotates the cookie; reusing an old one revokes the session."""

    try:
        if not received_token:
            raise HTTPException(status_code=401, detail="invalid_credentials")

        token_response, new_refresh_token, expires_at = rotate_refresh_token(
            received_token, db
        )
    except HTTPException as exc:
        if exc.status_code != 401:
            raise

        error_response = JSONResponse(
            status_code=401,
            content={"detail": exc.detail},
        )
        error_response.delete_cookie("refresh_token", path="/auth")
        return error_response

    remaining_seconds = int((expires_at - datetime.now(timezone.utc)).total_seconds())
    set_refresh_cookie(http_response, new_refresh_token, max(0, remaining_seconds))
    return token_response

def rotate_refresh_token(token: str, db: Session):
    received_hash = sha256(token.encode("utf-8")).hexdigest()
    stored_token = find_and_lock_refresh_token(db, received_hash)

    if stored_token is None:
        raise HTTPException(status_code=401, detail="invalid_credentials")

    now = datetime.now(timezone.utc)
    expires_at = stored_token.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= now:
        raise HTTPException(status_code=401, detail="invalid_credentials")

    user = db.get(User, stored_token.user_id)
    if user is None or user.disabled_at is not None:
        raise HTTPException(status_code=401, detail="invalid_credentials")

    if stored_token.revoked_at is not None:
        revoke_token_family(db, stored_token.family_id, now)
        db.add(
            Log(
                user_id=stored_token.user_id,
                level=LogLevel.warning,
                event="auth.refresh_reuse_detected",
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="invalid_credentials")

    new_refresh_token = secrets.token_urlsafe(32)
    new_token_hash = sha256(new_refresh_token.encode("utf-8")).hexdigest()

    stored_token.revoked_at = now

    db.add(
        RefreshToken(
            user_id=stored_token.user_id,
            family_id=stored_token.family_id,
            token_hash=new_token_hash,
            expires_at=stored_token.expires_at,
        )
    )

    token_response = TokenResponse(
        access_token=create_access_token(user.public_id),
        token_type="bearer",
        expires_in=settings.access_token_ttl_seconds,
        user=UserOut.model_validate(user),
    )

    db.commit()
    return token_response, new_refresh_token, expires_at


@router.post("/logout", status_code=204)
def logout(
    db: Session = Depends(get_db),
    received_token: Annotated[str | None, Cookie(alias="refresh_token")] = None,
) -> Response:
    """Revoke the session behind the refresh cookie and clear it."""

    if received_token:
        received_token_hash = sha256(received_token.encode("utf-8")).hexdigest()
        stored_token = find_and_lock_refresh_token(db, received_token_hash)

        if stored_token is not None:
            now = datetime.now(timezone.utc)
            revoke_token_family(db, stored_token.family_id, now)

            db.add(
                Log(
                    user_id=stored_token.user_id,
                    level=LogLevel.info,
                    event="auth.logout",
                )
            )
            db.commit()

    response = Response(status_code=204)
    response.delete_cookie("refresh_token", path="/auth")
    return response

#Just make readeble the frotnend url path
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

@router.get("/github", status_code=302, response_class=RedirectResponse)
def github_sign_in(redirect_to: str = "/") -> RedirectResponse:
    decoded_path =  unquote(redirect_to)

    try:
        frontend_path = normalize_frontend_path(redirect_to)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="invalid_redirect_to") from exc

    if not settings.github_client_id:
        raise HTTPException(status_code=503, detail="github_oauth_not_configurated")

    state = secrets.token_urlsafe(32)
    code_verifier = secrets.token_urlsafe(32)
    code_challenge = (urlsafe_b64encode(sha256(code_verifier.encode("ascii")).digest()).decode("ascii").rstrip("="))

    signed_state = jwt.encode(
        {
            "state": state,
            "provider": "github",
            "redirect_to": frontend_path,
            "code_verifier": code_verifier,
            "iss": settings.jwt_issuer,
            "aud": OAUTH_STATE_AUDIENCE,
            "exp": datetime.now(timezone.utc) + timedelta(seconds=OAUTH_STATE_TTL_SECONDS)
        },
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )

    param = urlencode(
        {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_redirect_uri,
            "scope": "read:user user:email",
            "state": state,
            "code_challenge": code_challenge,
            "code_challenge_method": "S256",
        }
    )

    response = RedirectResponse(
        url=f"https://github.com/login/oauth/authorize?{param}",
        status_code=302,
    )

    response.set_cookie(
        key = "oauth_state",
        value = signed_state,
        max_age = OAUTH_STATE_TTL_SECONDS,
        httponly=True,
        secure = True,
        samesite = "lax",
        path="/auth/github/callback",
    )

    return response

def read_github_state(cookie: str, state: str) -> dict:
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
        claims["provider"] != "github"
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


def get_github_profile(
    client: httpx.Client, code: str, code_verifier: str
) -> GitHubProfile:
    response = client.post(
        "https://github.com/login/oauth/access_token",
        data={
            "client_id": settings.github_client_id,
            "client_secret": settings.github_client_secret,
            "redirect_uri": settings.github_redirect_uri,
            "code": code,
            "code_verifier": code_verifier,
        },
        headers={"Accept": "application/json"},
    )
    response.raise_for_status()

    token = response.json().get("access_token")
    if not isinstance(token, str) or not token:
        raise ValueError("github_token_exchange_failed")

    client.headers.update({
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
    })

    response = client.get("https://api.github.com/user")
    response.raise_for_status()
    return GitHubProfile.model_validate(response.json())


def resolve_github_user(
    db: Session, client: httpx.Client, profile: GitHubProfile
) -> User:
    github_id = str(profile.id)
    by_github_id = select(User).where(User.github_id == github_id)

    user = db.scalar(by_github_id)
    if user is not None:
        return user

    response = client.get(
        "https://api.github.com/user/emails", params={"per_page": 100}
    )
    response.raise_for_status()

    email = None
    for item in response.json():
        address = GitHubEmail.model_validate(item)
        if address.primary and address.verified:
            email = address.email.lower()
            break

    if email is None:
        raise ValueError("github_verified_email_missing")

    by_email = select(User.id).where(func.lower(User.email) == email)
    if db.scalar(by_email) is not None:
        raise ValueError("account_link_required")

    base = re.sub(r"[^a-z0-9_-]", "_", profile.login.lower())[:30]
    if len(base) < 3 or base in RESERVED_USERNAMES:
        base = f"github-{github_id}"[:30]

    for attempt in range(5):
        suffix = str(attempt) if attempt else ""
        username = base[: 30 - len(suffix)] + suffix

        statement = (
            insert(User)
            .values(
                github_id=github_id,
                email=email,
                username=username,
                name=(profile.name or profile.login)[:100],
                picture_url=str(profile.avatar_url) if profile.avatar_url else None,
                password_hash=None,
            )
            .on_conflict_do_nothing()
            .returning(User)
        )
        user = db.scalar(statement)
        if user is not None:
            return user

        # Another callback may have created this GitHub account first.
        user = db.scalar(by_github_id)
        if user is not None:
            return user
        if db.scalar(by_email) is not None:
            raise ValueError("account_link_required")

    raise ValueError("github_username_unavailable")


@router.get("/github/callback", status_code=302, response_class=RedirectResponse)
def github_callback(
    db: Session = Depends(get_db),
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    oauth_state: Annotated[str | None, Cookie()] = None,
) -> RedirectResponse:
    frontend_url = settings.frontend_url.rstrip("/")

    try:
        if error or not code or not state or not oauth_state:
            raise ValueError("incomplete_oauth_callback")

        claims = read_github_state(oauth_state, state)

        with httpx.Client(timeout=5.0) as client:
            profile = get_github_profile(client, code, claims["code_verifier"])
            user = resolve_github_user(db, client, profile)

        # Lock the row and read its current disabled_at before opening a session.
        user = db.scalar(
            select(User)
            .where(User.id == user.id)
            .with_for_update(read=True)
            .execution_options(populate_existing=True)
        )
        if user is None or user.disabled_at is not None:
            raise ValueError("account_unavailable")

        response = RedirectResponse(
            url=frontend_url + claims["redirect_to"],
            status_code=302,
        )
        start_session(db, user, response)
        db.add(Log(user_id=user.id, level=LogLevel.info, event="auth.login"))
        db.commit()

    except (jwt.InvalidTokenError, httpx.HTTPError, ValueError):
        db.rollback()
        db.add(Log(level=LogLevel.warning, event="auth.login_failed"))
        db.commit()

        response = RedirectResponse(
            url=f"{frontend_url}/login?error=oauth_failed",
            status_code=302,
        )

    response.delete_cookie(
        "oauth_state",
        path="/auth/github/callback",
        secure=True,
        httponly=True,
        samesite="lax",
    )
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response