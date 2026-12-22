"""The app's chats, docs/backend/endpoints/chat.md: a resume's (GET /chat), and the home page's (POST /chat answers,
/chats keeps the conversations)."""

from datetime import datetime, timezone
from time import monotonic
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .. import home_chat
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import Chat, ChatMessage, Experience, Log, LogLevel, Resume
from ..schemas import ChatItem, ChatMessageCreate, ChatMessageOut, ChatOut, ChatReplyOut, ChatSave
from .experiences import check_ai_quota, lock_user, mine

router = APIRouter(prefix="/chat", tags=["Chat"])
chats = APIRouter(prefix="/chats", tags=["Chat"], responses={401: {"description": "invalid_token"}})
Db = Annotated[Session, Depends(get_db)]
ChatId = Annotated[str, Path(pattern=r"^[A-Za-z0-9_-]{12}$")]


@router.get("", summary="List chat messages", response_model=list[ChatMessageOut],
            responses={401: {"description": "invalid_token"}, 404: {"description": "resume_not_found"}})
def list_messages(user: CurrentUser, db: Annotated[Session, Depends(get_db)],
                  resume_id: Annotated[str | None, Query(description="A resume's public id: its chat, across versions.")] = None):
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
    job a pasted posting is for (`job`). Nothing is saved: the page keeps the conversation (PUT /chats/{id}), and the
    user adds the line and the job (PATCH /experiences, POST /job-postings)."""
    lock_user(user, db, nowait=True)
    check_ai_quota(user, db)
    experiences = db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)).all()
    audit = Log(user_id=user.id, level=LogLevel.info, event="ai.call", entity_type="chat",
                created_at=datetime.now(timezone.utc), data={"model": settings.ai_model, "tokens": None})
    started = monotonic()
    try:
        out, tokens, removed = home_chat.answer(body.message, body.topic, user.language, experiences,
                                                [(turn.role, turn.text) for turn in body.history])
    except (httpx.HTTPError, ValueError) as e:
        audit.level = LogLevel.error
        audit.data.update(success=False, error=type(e).__name__, status=getattr(e, "code", None), latency_ms=round((monotonic() - started) * 1000))
        db.add(audit)
        db.commit()
        raise HTTPException(502, "chat_failed") from None
    audit.data.update(success=True, tokens=tokens, contacts_removed=removed, latency_ms=round((monotonic() - started) * 1000))
    db.add(audit)
    db.commit()
    return out.model_dump()


@chats.get("", summary="List chats", response_model=list[ChatItem])
def list_chats(user: CurrentUser, db: Db):
    """The home page's past chats, the last one talked in first, without their messages. The newest 100."""
    # shortcut: older than the newest 100 can't be reached, page it if anyone gets there
    return db.execute(select(Chat.public_id, Chat.title, Chat.updated_at).where(Chat.user_id == user.id)
                      .order_by(Chat.updated_at.desc(), Chat.id).limit(100)).all()


@chats.get("/{public_id}", summary="Get chat", response_model=ChatOut, responses={404: {"description": "chat_not_found"}})
def get_chat(public_id: ChatId, user: CurrentUser, db: Db):
    """One past chat with its messages, as the page left it."""
    chat = db.scalar(select(Chat).where(Chat.user_id == user.id, Chat.public_id == public_id))
    if chat is None:
        raise HTTPException(404, "chat_not_found")
    return chat


@chats.put("/{public_id}", summary="Save chat", response_model=ChatItem)
def save_chat(public_id: ChatId, body: ChatSave, user: CurrentUser, db: Db):
    """Keep a chat as the page has it now: created the first time, replaced after. The page picks the id."""
    first = next((m for m in body.messages if m.role == "user"), body.messages[0])
    title = " ".join((first.text or getattr(first.card, "name", "")).split())[:80]
    messages = [m.model_dump(mode="json", exclude_none=True) for m in body.messages]
    # one statement, so two saves at once can't both insert
    row = db.execute(insert(Chat).values(public_id=public_id, user_id=user.id, title=title, messages=messages)
                     .on_conflict_do_update(constraint="uq_chats_user_public", set_={"title": title, "messages": messages, "updated_at": func.now()})
                     .returning(Chat.public_id, Chat.title, Chat.updated_at)).one()
    db.commit()
    return row


@chats.delete("/{public_id}", summary="Delete chat", status_code=204, response_class=Response,
              responses={404: {"description": "chat_not_found"}})
def delete_chat(public_id: ChatId, user: CurrentUser, db: Db):
    """Delete a past chat. The lines added from it stay on the resume."""
    gone = db.scalar(delete(Chat).where(Chat.user_id == user.id, Chat.public_id == public_id).returning(Chat.id))
    db.commit()
    if gone is None:
        raise HTTPException(404, "chat_not_found")
