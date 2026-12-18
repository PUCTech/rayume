import re
import secrets
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from uuid import uuid4, UUID

from fastapi import Request, Response
from sqlalchemy import select, update, text
from sqlalchemy.orm import Session

from .config import settings
from .models import RefreshToken, User
from .schemas import TokenResponse, UserOut
from .security import create_access_token

def set_refresh_cookie(response: Response, token: str, max_age: int) -> None:
    response.headers["Cache-Control"] = "no-store"  # the body carries an access token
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
    """What the device list stores about the caller: its user agent, its country and whether it's the extension.

    The country is Cloudflare's CF-IPCountry (Render's edge sets it); the IP itself is never kept here.
    """
    country = request.headers.get("cf-ipcountry", "").upper()
    return {
        "user_agent": request.headers.get("user-agent", "")[:512] or None,
        "country": country if re.fullmatch(r"[A-Z]{2}", country) and country not in ("XX", "T1") else None,  # unknown, Tor
        "extension": request.headers.get("origin", "").startswith("chrome-extension://"),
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


def start_session(db: Session, user: User, https_response: Response, request: Request) -> TokenResponse:
    refresh_token = secrets.token_urlsafe(32)
    token_hash = sha256(refresh_token.encode("utf-8")).hexdigest()

    lifetime = timedelta(days=settings.refresh_token_ttl_days)
    expires_at = datetime.now(timezone.utc) + lifetime

    db.add(
        RefreshToken(
            user_id=user.id,
            family_id=uuid4(),
            token_hash=token_hash,
            expires_at=expires_at,
            **device(request),
        )
    )

    set_refresh_cookie(https_response, refresh_token, int(lifetime.total_seconds()))

    return TokenResponse(
        access_token=create_access_token(user.public_id),
        token_type="bearer",
        expires_in=settings.access_token_ttl_seconds,
        user=UserOut.model_validate(user),
    )


def revoke_token_family(db: Session, family_id: UUID, revoked_at: datetime) -> None:
    statement = (
        update(RefreshToken)
        .where(
            RefreshToken.family_id == family_id,
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=revoked_at)
    )
    db.execute(statement)


def find_and_lock_refresh_token(db: Session, token_hash: str) -> RefreshToken | None:
    token_matches = RefreshToken.token_hash == token_hash
    family_id = db.scalar(select(RefreshToken.family_id).where(token_matches))
    stored_token = None

    if family_id is not None:
        if db.get_bind().dialect.name == "postgresql":
            lock_key = int.from_bytes(family_id.bytes[:8], "big", signed=True)
            db.execute(text("SELECT pg_advisory_xact_lock(CAST(:lock_key AS bigint))"),{"lock_key": lock_key},)

        stored_token = db.scalar(
            select(RefreshToken).where(token_matches).with_for_update()
        )

    return stored_token