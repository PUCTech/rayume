"""The app's chats, docs/backend/endpoints/chat.md: every message the user and Rayume exchanged, read back in order."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..dependencies import CurrentUser
from ..models import ChatMessage, Resume
from ..schemas import ChatMessageOut

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.get("", summary="List chat messages", response_model=list[ChatMessageOut],
            responses={401: {"description": "invalid_token"}, 404: {"description": "resume_not_found"}})
def list_messages(user: CurrentUser, db: Annotated[Session, Depends(get_db)],
                  resume_id: Annotated[str | None, Query(description="A resume's public id: its chat, across versions. "
                                                                     "Omitted: the general chat.")] = None):
    """One chat's messages, oldest first. Someone else's resume, or an unknown one, is `404`.

    A request and its reply are saved in one transaction, so they share created_at: the role (user before assistant,
    the enum's order) breaks the tie."""
    query = select(ChatMessage.role, ChatMessage.text, ChatMessage.created_at, Resume.version) \
        .outerjoin(Resume, Resume.id == ChatMessage.resume_id).where(ChatMessage.user_id == user.id)
    if resume_id is None:
        query = query.where(ChatMessage.resume_id.is_(None))
    else:
        if db.scalar(select(Resume.id).where(Resume.user_id == user.id, Resume.public_id == resume_id).limit(1)) is None:
            raise HTTPException(404, "resume_not_found")
        query = query.where(Resume.public_id == resume_id)
    return [row._asdict() for row in db.execute(query.order_by(ChatMessage.created_at, Resume.version, ChatMessage.role))]
