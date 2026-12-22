"""Signed-in devices (docs/database/README.md, sessions). The only module that reads or writes the refresh cookie.

The cookie is `<session id>.<secret>` and changes on every refresh. Theft shows without keeping every old secret: one
that is neither the current nor the previous one means two people hold this session, so it ends for both."""

import re
import secrets
from datetime import datetime, timedelta, timezone
from hashlib import sha256

from fastapi import HTTPException, Request, Response
from sqlalchemy import exists, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .config import settings
from .dependencies import is_extension
from .events import visit
from .models import Log, LogLevel, RefreshToken, User, UserSession, new_public_id
from .schemas import TokenResponse, UserOut
from .security import create_access_token


def set_refresh_cookie(response: Response, token: str, max_age: int) -> None:
    response.set_cookie(
        key="refresh_token",
        value=token,
        max_age=max_age,
        httponly=True,
        secure=True,
        samesite="lax",
        path="/auth",
    )

def device(request: Request) -> dict:
    """What the device list stores about the caller: its user agent, its country and which client it is.

    The country is Cloudflare's CF-IPCountry (Render's edge sets it); the IP itself is never kept here.
    """
    country = request.headers.get("cf-ipcountry", "").upper()
    return {
        "user_agent": request.headers.get("user-agent", "")[:512] or None,
        "country": country if re.fullmatch(r"[A-Z]{2}", country) and country not in ("XX", "T1") else None,  # unknown, Tor
        "client": "extension" if is_extension(request) else "web",
    }


# First match wins: iPads and Android tablets say "Mobile" too, Edge and Opera also say Chrome, Chrome also says Safari
OPERATING_SYSTEMS = (("iPhone", "iOS"), ("iPad", "iPadOS"), ("Android", "Android"), ("CrOS", "ChromeOS"),
                     ("Windows", "Windows"), ("Macintosh", "macOS"), ("Linux", "Linux"))
BROWSERS = (("Edg/", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"), ("FxiOS/", "Firefox"), ("CriOS/", "Chrome"),
            ("Chrome/", "Chrome"), ("Safari/", "Safari"))


def describe_device(user_agent: str | None) -> dict:
    """The OS and browser a user agent names (None when it names none we know), and whether it's a phone or tablet."""
    ua = user_agent or ""
    return {
        "os": next((name for key, name in OPERATING_SYSTEMS if key in ua), None),
        "browser": next((name for key, name in BROWSERS if key in ua), None),
        "mobile": any(key in ua for key in ("Mobile", "iPad", "Android")),
    }


def digest(secret: str) -> str:
    return sha256(secret.encode("utf-8")).hexdigest()


def answer(user: User, session: UserSession) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(user.public_id, session.public_id),
        token_type="bearer",
        expires_in=settings.access_token_ttl_seconds,
        user=UserOut.model_validate(user),
    )


def renew(session: UserSession, response: Response, now: datetime) -> None:
    """A new secret, in the row and in the cookie, and the deadline pushed on. The caller moves the old one aside."""
    secret = secrets.token_urlsafe(32)
    session.secret_hash = digest(secret)
    session.rotated_at = now
    session.expires_at = min(now + timedelta(days=settings.refresh_token_ttl_days),
                             session.created_at + timedelta(days=settings.session_max_days))
    set_refresh_cookie(response, f"{session.public_id}.{secret}", max(0, int((session.expires_at - now).total_seconds())))


def start_session(db: Session, user: User, https_response: Response, request: Request) -> TokenResponse:
    now = datetime.now(timezone.utc)
    restored = user.disabled_at is not None
    if restored:
        if not user.can_sign_in:  # every way in checks it first
            raise HTTPException(status_code=401, detail="invalid_credentials")
        user.disabled_at = user.erase_after = None
        db.add(Log(user_id=user.id, level=LogLevel.info, event="user.restored"))
    session = UserSession(public_id=new_public_id(), user_id=user.id, created_at=now, last_seen_at=now, **device(request))
    renew(session, https_response, now)
    db.add(session)
    db.flush()  # gives it its id
    db.info.update(session_id=session.id, source=session.client)
    visit(db, user)
    https_response.headers["Cache-Control"] = "no-store"  # the body carries an access token
    tokens = answer(user, session)
    tokens.restored = restored
    return tokens


def adopt(db: Session, *where) -> None:
    """Turn signed-in devices from before `sessions` into sessions with their family's id. Running twice does nothing."""
    alive = db.scalars(select(RefreshToken).where(
        *where, RefreshToken.revoked_at.is_(None), RefreshToken.expires_at > func.now(),
        ~exists().where(UserSession.id == RefreshToken.family_id))).all()
    for token in alive:
        family = select(RefreshToken).where(RefreshToken.family_id == token.family_id)
        before = db.scalar(family.where(RefreshToken.revoked_at.is_not(None)).order_by(RefreshToken.revoked_at.desc()).limit(1))
        db.execute(insert(UserSession).values(
            id=token.family_id, public_id=new_public_id(), user_id=token.user_id,
            secret_hash=token.token_hash, previous_hash=before and before.token_hash,
            created_at=db.scalar(select(func.min(RefreshToken.created_at)).where(RefreshToken.family_id == token.family_id)),
            rotated_at=token.created_at, last_seen_at=token.created_at, expires_at=token.expires_at,
            client="extension" if token.extension else "web", user_agent=token.user_agent, country=token.country,
        ).on_conflict_do_nothing())


def cookie_session(db: Session, cookie: str | None, lock: bool = False) -> tuple[UserSession | None, str]:
    """The live session a cookie names, and the hash of the secret sent with it. Naming a session proves
    nothing: compare the hash before trusting it."""
    if not cookie:
        return None, ""
    public_id, dot, secret = cookie.partition(".")
    if dot:
        named = UserSession.public_id == public_id
    else:  # from before `sessions`: the whole cookie is the secret, and its row knows the family
        secret = cookie
        family = db.scalar(select(RefreshToken.family_id).where(RefreshToken.token_hash == digest(secret)))
        if family is None:
            return None, ""
        adopt(db, RefreshToken.family_id == family)
        named = UserSession.id == family
    query = select(UserSession).where(named, UserSession.ended_at.is_(None), UserSession.expires_at > func.now())
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    return db.scalar(query), digest(secret)


def current_session(db: Session, cookie: str | None) -> UserSession | None:
    """This browser's session, when its cookie really holds it."""
    session, sent = cookie_session(db, cookie)
    return session if session and sent in (session.secret_hash, session.previous_hash) else None


def refresh_session(db: Session, cookie: str, response: Response, request: Request) -> TokenResponse:
    """A new access token, and a new cookie unless the browser already holds a newer one. 401 for anything else."""
    refused = HTTPException(status_code=401, detail="invalid_credentials")
    session, sent = cookie_session(db, cookie, lock=True)
    if session is None:
        raise refused
    user = db.get(User, session.user_id)
    if user is None or user.disabled_at is not None:
        raise refused
    now = datetime.now(timezone.utc)
    if sent == session.secret_hash:
        session.previous_hash = sent
        renew(session, response, now)
    elif sent == session.previous_hash:
        # Two clients sharing the cookie (a site tab and the extension) can refresh at the same moment, and the slower
        # one sends the secret the faster one just replaced: the browser has the newer cookie already. Later than that,
        # the answer with the newer cookie never arrived, so send another
        if now - session.rotated_at > timedelta(seconds=settings.refresh_reuse_grace_seconds):
            renew(session, response, now)
    else:
        session.ended_at, session.end_reason = now, "reuse"
        db.add(Log(user_id=session.user_id, level=LogLevel.warning, event="auth.refresh_reuse_detected"))
        db.commit()
        raise refused
    caller = device(request)
    session.last_seen_at, session.user_agent, session.country = now, caller["user_agent"], caller["country"]
    if caller["client"] == "extension":  # once the extension has used it, it stays marked
        session.client = "extension"
    db.info.update(session_id=session.id, source=caller["client"])
    visit(db, user)
    tokens = answer(user, session)
    db.commit()
    return tokens


def live_sessions(db: Session, user: User) -> list[UserSession]:
    """One per signed-in device, newest use first."""
    adopt(db, RefreshToken.user_id == user.id)
    return list(db.scalars(select(UserSession).where(
        UserSession.user_id == user.id, UserSession.ended_at.is_(None), UserSession.expires_at > func.now())
        .order_by(UserSession.last_seen_at.desc())).all())


def end_sessions(db: Session, user: User, reason: str, keep: UserSession | None = None) -> int:
    """Sign the user out everywhere, or everywhere but `keep`. Their access tokens stop working too."""
    adopt(db, RefreshToken.user_id == user.id)
    where = [UserSession.id != keep.id] if keep else []
    return db.execute(update(UserSession).where(
        UserSession.user_id == user.id, UserSession.ended_at.is_(None), UserSession.expires_at > func.now(), *where)
        .values(ended_at=func.now(), end_reason=reason)).rowcount
