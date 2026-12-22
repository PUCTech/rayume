"""The app's chats, docs/backend/endpoints/chat.md: every message the user and Rayume exchanged, read back in order."""

from datetime import datetime, timedelta, timezone
from time import monotonic
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import home_chat
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import ChatMessage, ChatRole, Experience, Log, LogLevel, Resume
from ..schemas import ChatMessageCreate, ChatMessageOut, ChatReplyOut
from .experiences import check_ai_quota, lock_user, mine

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


@router.post("", summary="Send chat message", status_code=201, response_model=ChatReplyOut, responses={
    401: {"description": "invalid_token"}, 429: {"description": "rate_limited"}, 502: {"description": "chat_failed"},
})
def send_message(body: ChatMessageCreate, user: CurrentUser, db: Annotated[Session, Depends(get_db)]):
    """The home page's chat: one AI call answers, with a resume line written from what the user said (`draft`) or the
    job a pasted posting is for (`job`). Both messages are saved to the general chat; the line and the job are not:
    the user adds them (PATCH /experiences, POST /job-postings). On 429 or 502 nothing is saved."""
    lock_user(user, db, nowait=True)
    check_ai_quota(user, db)
    experiences = db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)).all()
    # this sitting's conversation, newest first (the reply before its request), then turned around
    recent = db.execute(
        select(ChatMessage.role, ChatMessage.text)
        .where(ChatMessage.user_id == user.id, ChatMessage.resume_id.is_(None),
               ChatMessage.created_at > datetime.now(timezone.utc) - timedelta(hours=1))
        .order_by(ChatMessage.created_at.desc(), ChatMessage.role.desc()).limit(home_chat.HISTORY)).all()
    audit = Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="chat",
                created_at=datetime.now(timezone.utc), data={"model": settings.ai_model, "tokens": None})
    started = monotonic()
    try:
        out, tokens, removed = home_chat.answer(body.message, body.topic, user.language, experiences,
                                                [(role, text[:2000]) for role, text in reversed(recent)])
    except (httpx.HTTPError, ValueError) as e:
        audit.level = LogLevel.error
        audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        db.commit()
        raise HTTPException(502, "chat_failed") from None
    audit.data.update(success=True, tokens=tokens, contacts_removed=removed, latency_ms=round((monotonic() - started) * 1000))
    db.add_all([audit, ChatMessage(user_id=user.id, role=ChatRole.user, text=body.message),
                ChatMessage(user_id=user.id, role=ChatRole.assistant, text=out.reply)])
    db.commit()
    return out.model_dump()
