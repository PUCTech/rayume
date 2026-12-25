"""The app's chats, docs/backend/api.md: a resume's (GET /chat), and the home page's (POST /chat answers,
/chats keeps the conversations)."""

from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import and_, case, column, delete, func, or_, select
from sqlalchemy.dialects.postgresql import JSONB, insert
from sqlalchemy.orm import Session, load_only

from .. import home_chat, page_read, web_search
from ..ai_calls import ai_call
from ..db import get_db
from ..dependencies import CurrentUser
from ..events import record
from ..languages import master_language
from ..models import LIVE, Chat, ChatMessage, Experience, JobPosting, Resume, new_public_id
from ..rate_limits import count_try
from ..schemas import ChatFound, ChatItem, ChatMessageCreate, ChatMessageOut, ChatOut, ChatReplyOut, ChatSave, PageOut, PageRead, SearchAsk, SearchOut
from .calendar import events_of
from .experiences import mine

router = APIRouter(prefix="/chat", tags=["Chat"])
chats = APIRouter(prefix="/chats", tags=["Chat"], responses={401: {"description": "invalid_token"}})
Db = Annotated[Session, Depends(get_db)]
# search without accents or case: both sides folded the same way, one character for one, so positions still line up
ACCENTS, PLAIN = "áàâãäéèêëíìîïóòôõöúùûüçñ", "aaaaaeeeeiiiiooooouuuucn"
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
        if db.scalar(select(Resume.id).where(Resume.user_id == user.id, Resume.public_id == resume_id, LIVE).limit(1)) is None:
            raise HTTPException(404, "resume_not_found")
        query = query.where(Resume.public_id == resume_id)
    return [row._asdict() for row in db.execute(query.order_by(ChatMessage.created_at, Resume.version, ChatMessage.role))]


@router.post("", summary="Send chat message", status_code=201, response_model=ChatReplyOut, responses={
    401: {"description": "invalid_token"}, 429: {"description": "rate_limited, daily_limit or chat_limit (the month's messages)"}, 502: {"description": "chat_failed"},
})
def send_message(body: ChatMessageCreate, user: CurrentUser, db: Annotated[Session, Depends(get_db)]):
    """The home page's chat: the model reads the user's experience, saved jobs and calendar with the conversation, and
    answers, or asks for a web search first (`search`: run it with POST /chat/search and send the message again with what it
    found in `sources`). An answer can come with a resume line written or improved from what they said (`draft`), the job a pasted posting is for (`job`) or
    something to do with a saved one (`step`). Nothing is saved: the page keeps the conversation (PUT /chats/{id}), and
    the user confirms each (PATCH /experiences, POST and PATCH /job-postings, POST /calendar/events)."""
    experiences = db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)).all()
    written_in = master_language(user, experiences)
    jobs = db.scalars(select(JobPosting).where(JobPosting.user_id == user.id).order_by(JobPosting.updated_at.desc(), JobPosting.id)
                      .limit(home_chat.JOBS)).all()
    resumes = db.scalars(select(Resume).options(load_only(Resume.job_posting_id)).where(Resume.user_id == user.id, LIVE)).all()
    today = datetime.now(timezone.utc)
    events = [e for e in events_of(db, user) if (e.day or e.starts_at.date()) >= today.date()][:20]
    said = "\n".join([*(turn.text for turn in body.history), body.message, *(s.text for s in body.sources if s.text)])
    about = home_chat.context(user, experiences, jobs, resumes, events, said, written_in)
    with ai_call(db, user, "chat", "chat_failed") as call:
        out, usage, removed = home_chat.answer(body.message, body.topic, user.language, about, experiences, jobs, body.history, body.sources, body.images)
        call.used(usage, removed)
        if out.search:
            call.purpose = "chat_search"
    suggestion = new_public_id() if out.draft else None
    if suggestion:
        record(db, user, "suggestion.shown", call=call, suggestion=suggestion)
        db.commit()
    return out.model_dump() | {"suggestion": suggestion}


@router.post("/pages", summary="Read a link", response_model=PageOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "page_not_opened"}, 429: {"description": "rate_limited"}, 502: {"description": "page_failed"},
    422: {"description": "not a public web address, or LinkedIn's"},
})
def read_page(body: PageRead, user: CurrentUser, db: Db):
    """What a link sent in the home page's chat says, to go with the message (`sources` of POST /chat). OpenRouter opens it, with
    up to three more pages of the same site. LinkedIn is never read."""
    host = page_read.host_of(body.url)
    if host.endswith(("linkedin.com", "lnkd.in")):
        raise HTTPException(422, "page_not_allowed")
    count_try(db, f"page:user:{user.id}", (40, timedelta(hours=1)))
    with ai_call(db, user, "page", "page_failed") as call:
        page, usage = page_read.read(body.url)
        call.used(usage)
    if page is None:
        raise HTTPException(404, "page_not_opened")
    return page


@router.post("/search", summary="Search the web", response_model=SearchOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "nothing_found"}, 429: {"description": "rate_limited"}, 502: {"description": "search_failed"},
})
def search_web(body: SearchAsk, user: CurrentUser, db: Db):
    """What the web says about the `search` that POST /chat asked for, to go with the message (`sources`, kind `search`). Only
    those words leave, by way of OpenRouter to a search provider."""
    count_try(db, f"search:user:{user.id}", (60, timedelta(days=1)))
    with ai_call(db, user, "search", "search_failed") as call:
        results, usage = web_search.search(body.query)
        call.used(usage)
    if not results:
        raise HTTPException(404, "nothing_found")
    return SearchOut(text="\n\n".join(f"{r.title}\n{r.url}\n{r.says}" for r in results), found=[{"title": r.title, "url": r.url} for r in results])


def fold(column):
    return func.translate(func.lower(column), ACCENTS, PLAIN)


@chats.get("", summary="List chats", response_model=list[ChatFound])
def list_chats(user: CurrentUser, db: Db,
               q: Annotated[str, Query(max_length=100, description="Only the chats that say every one of these words.")] = ""):
    """The home page's past chats, the last one talked in first, without their messages. The newest 100, or the newest 100
    that say every word of `q` in the title, a message, a line or a job, whatever the case and accents."""
    # shortcut: without q, older than the newest 100 can't be listed (a search still finds them), page it if anyone gets there
    # shortcut: a search reads all of the user's own chats, add a text index if one person's history gets slow
    query = select(Chat.public_id, Chat.title, Chat.updated_at).where(Chat.user_id == user.id).order_by(Chat.updated_at.desc(), Chat.id).limit(100)
    words = q.lower().translate(str.maketrans(ACCENTS, PLAIN)).split()
    if not words:
        return db.execute(query).all()
    messages = func.jsonb_array_elements(Chat.messages).table_valued(column("value", JSONB), name="m")
    m = messages.c.value
    card = m["card"]
    said = (select(func.string_agg(func.concat_ws(" ", m["text"].astext, card["draft"]["bullet"].astext, card["title"].astext,
                                                  card["company"].astext, card["name"].astext), " "))
            .select_from(messages).correlate(Chat).scalar_subquery())
    title = fold(Chat.title)
    in_title = and_(*(func.strpos(title, w) > 0 for w in words))
    found = query.where(*(or_(func.strpos(title, w) > 0, func.strpos(fold(said), w) > 0) for w in words))
    # from the first word that isn't in the title, a little before it
    first = case(*((func.strpos(title, w) == 0, func.strpos(fold(said), w)) for w in words), else_=1)
    around = case((in_title, None), else_=func.substr(said, func.greatest(first - 24, 1), 120))
    return [{**row._mapping, "match": row.match and " ".join(row.match.split())} for row in db.execute(found.add_columns(around.label("match")))]


@chats.get("/export", summary="Export chats", response_model=list[ChatOut])
def export_chats(user: CurrentUser, db: Db):
    """Every past chat with its messages, for the download of the user's data."""
    return db.scalars(select(Chat).where(Chat.user_id == user.id).order_by(Chat.updated_at.desc(), Chat.id)).all()


@chats.get("/{public_id}", summary="Get chat", response_model=ChatOut, responses={404: {"description": "chat_not_found"}})
def get_chat(public_id: ChatId, user: CurrentUser, db: Db):
    """One past chat with its messages, as the page left it."""
    chat = db.scalar(select(Chat).where(Chat.user_id == user.id, Chat.public_id == public_id))
    if chat is None:
        raise HTTPException(404, "chat_not_found")
    return chat


@chats.put("/{public_id}", summary="Save chat", response_model=ChatItem)
def save_chat(public_id: ChatId, body: ChatSave, user: CurrentUser, db: Db):
    """Keep a chat as the page has it now: created the first time, replaced after. The page picks the id. `title` is
    the name `POST /chat` gave it; without one, the first thing the user said."""
    first = next((m for m in body.messages if m.role == "user"), body.messages[0])
    title = body.title or " ".join((first.text or getattr(first.card, "name", "") or (first.sources[0].name if first.sources else "")).split())[:80]
    messages = [m.model_dump(mode="json", exclude_none=True) for m in body.messages]
    # one statement, so two saves at once can't both insert
    row = db.execute(insert(Chat).values(public_id=public_id, user_id=user.id, title=title, messages=messages, updated_at=func.clock_timestamp())
                     .on_conflict_do_update(constraint="uq_chats_user_public", set_={"title": title, "messages": messages, "updated_at": func.clock_timestamp()})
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
