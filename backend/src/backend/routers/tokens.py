"""Personal API tokens for the MCP server (docs/backend/endpoints/mcp.md).

Only a signed-in session (the access JWT) manages them: an API token can't create, list or revoke tokens.
"""

import secrets
from datetime import UTC, datetime
from hashlib import sha256

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..dependencies import CurrentUser
from ..models import ApiToken, Log, LogLevel, User
from ..schemas import ApiTokenCreate, ApiTokenCreated, ApiTokenOut

router = APIRouter(prefix="/me/tokens", tags=["Users"])
DbSession = Annotated[Session, Depends(get_db)]

PREFIX = "rym_"
# shortcut: a fixed cap per user, no plans; raise it if someone has a real need for more apps
MAX_ACTIVE = 10


def hash_token(token: str) -> str:
    return sha256(token.encode("utf-8")).hexdigest()


def issue_token(db: Session, user: User, name: str) -> tuple[ApiToken, str]:
    """A new token for the user (flushed, not committed): from this page, or from an app's OAuth sign-in."""
    active = db.scalar(select(func.count()).where(ApiToken.user_id == user.id, ApiToken.revoked_at.is_(None)))
    if active >= MAX_ACTIVE:
        raise HTTPException(status_code=409, detail="too_many_tokens")
    token = PREFIX + secrets.token_urlsafe(32)
    row = ApiToken(user_id=user.id, name=name, token_hash=hash_token(token))
    db.add(row)
    db.flush()
    db.add(Log(user_id=user.id, level=LogLevel.info, event="api_token.created", entity_type="api_token", entity_id=row.id))
    return row, token


@router.get("", summary="List API tokens", response_model=list[ApiTokenOut], responses={401: {"description": "invalid_token"}})
def list_tokens(user: CurrentUser, db: DbSession):
    """Your API tokens, newest first, revoked ones included. The tokens themselves are never shown again."""
    return db.scalars(select(ApiToken).where(ApiToken.user_id == user.id).order_by(ApiToken.created_at.desc())).all()


@router.post("", summary="Create API token", status_code=201, response_model=ApiTokenCreated,
             responses={401: {"description": "invalid_token"}, 409: {"description": "too_many_tokens"}})
def create_token(body: ApiTokenCreate, user: CurrentUser, db: DbSession):
    """A new token for an AI app (Claude, Cursor, ...). Its value is in this response only."""
    row, token = issue_token(db, user, body.name.strip())
    db.commit()
    db.refresh(row)
    return ApiTokenCreated(**ApiTokenOut.model_validate(row).model_dump(), token=token)


@router.delete("/{public_id}", summary="Revoke API token", status_code=204, response_class=Response,
               responses={401: {"description": "invalid_token"}, 404: {"description": "token_not_found"}})
def revoke_token(public_id: str, user: CurrentUser, db: DbSession) -> Response:
    """Revoke one of your tokens. It stops working at once; revoking it again does nothing."""
    row = db.scalar(select(ApiToken).where(ApiToken.public_id == public_id, ApiToken.user_id == user.id))
    if row is None:
        raise HTTPException(status_code=404, detail="token_not_found")
    if row.revoked_at is None:
        row.revoked_at = datetime.now(UTC)
        db.add(Log(user_id=user.id, level=LogLevel.info, event="api_token.revoked", entity_type="api_token", entity_id=row.id))
        db.commit()
    return Response(status_code=204)
