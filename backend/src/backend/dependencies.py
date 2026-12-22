"""Route dependencies shared by the bearer routes (docs/database/README.md, "Access token")."""

import ipaddress
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import and_, false, select
from sqlalchemy.orm import Session

from .config import settings
from .db import get_db
from .models import User, UserSession
from .security import decode_access_token

# auto_error off: a missing or non-bearer header is our 401, not FastAPI's 403
bearer = HTTPBearer(auto_error=False)


def client_ip(request: Request) -> str | None:
    """The visitor's IP: from settings.client_ip_header behind the hosting proxy, else the direct connection.

    Never X-Forwarded-For: a client can prepend anything to it.
    """
    if settings.client_ip_header:
        try:
            return str(ipaddress.ip_address(request.headers.get(settings.client_ip_header, "").strip()))
        except ValueError:
            pass  # missing or not an IP (logs.ip is inet): fall back to the connection
    return request.client.host if request.client else None


def unauthorized() -> HTTPException:
    return HTTPException(status_code=401, detail="invalid_token", headers={"WWW-Authenticate": "Bearer"})


def is_extension(request: Request) -> bool:
    return request.headers.get("origin", "").startswith("chrome-extension://")


def get_current_user(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. 401 for a missing, expired, forged or wrongly scoped token, a session that ended, or a
    disabled user."""
    if credentials is None:
        raise unauthorized()
    # decode_access_token pins the algorithm and requires exp, iss, aud and sub; nbf and iat are checked when present
    claims = decode_access_token(credentials.credentials)
    if claims is None or not isinstance(claims.get("sub"), str):
        raise unauthorized()
    query = select(User, UserSession.id).where(User.public_id == claims["sub"], User.disabled_at.is_(None))
    if "sid" in claims:
        query = query.join(UserSession, and_(UserSession.public_id == claims["sid"], UserSession.user_id == User.id,
                                             UserSession.ended_at.is_(None)))
    else:  # tokens from seed.py, and those issued before sessions existed, name none
        query = query.outerjoin(UserSession, false())
    row = db.execute(query).first()
    if row is None:
        raise unauthorized()
    user, session_id = row
    db.info.update(session_id=session_id, source="extension" if is_extension(request) else "web")  # for events.py
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def lock_user(user: User, db: Session) -> None:
    """Serialize this user's writes across API instances: the AI turn, new positions, reorders and versions. Held for
    a few queries at most, never while a model works (ai_calls.py), so everyone waits for it.

    FOR NO KEY UPDATE (key_share): FOR UPDATE would also stop every insert that points at the user, such as a
    session's refresh or a chat being saved."""
    db.scalar(select(User.id).where(User.id == user.id).with_for_update(key_share=True))
