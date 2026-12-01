"""Route dependencies shared by the bearer routes (docs/database/README.md, "Access token")."""

from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import User
from .security import decode_access_token

# auto_error off: a missing or non-bearer header is our 401, not FastAPI's 403
bearer = HTTPBearer(auto_error=False)


def unauthorized() -> HTTPException:
    return HTTPException(status_code=401, detail="invalid_token", headers={"WWW-Authenticate": "Bearer"})


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. 401 for a missing, expired, forged or wrongly scoped token, or a disabled user."""
    if credentials is None:
        raise unauthorized()
    # decode_access_token pins the algorithm and requires exp, iss, aud and sub; nbf and iat are checked when present
    claims = decode_access_token(credentials.credentials)
    if claims is None or not isinstance(claims.get("sub"), str):
        raise unauthorized()
    user = db.scalar(select(User).where(User.public_id == claims["sub"], User.disabled_at.is_(None)))
    if user is None:
        raise unauthorized()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
