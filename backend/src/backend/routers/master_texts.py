from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import translate
from ..db import get_db
from ..dependencies import CurrentUser, lock_user
from ..languages import master_language
from ..models import Experience, User
from ..schemas import EntryWords, Language, MasterTextsOut, MasterTranslate, ProfileWords
from .experiences import mine

router = APIRouter(prefix="/master-texts", tags=["Master texts"])
Db = Annotated[Session, Depends(get_db)]
AUTH = {401: {"description": "invalid_token"}}
ORIGINAL = {409: {"description": "original_language"}}


def master(db: Session, user: User) -> list[Experience]:
    return list(db.scalars(select(Experience).where(*mine(user)).order_by(Experience.position, Experience.id)))


def shown(db: Session, user: User, language: str) -> dict:
    experiences = master(db, user)
    parts, rows = translate.parts_of(user, experiences, language), translate.stored(db, user, language)

    def text(id: str, words: dict) -> dict:
        if id not in parts:
            return {"original": True, "data": words}
        row = rows.get(id)
        if not translate.usable(row, words):
            return {"original": False, "data": None}
        return {"original": False, "data": row.data, "edited": row.edited_at is not None,
                "stale": row.source_hash != translate.source_hash(words)}

    return {"language": language, "written_in": master_language(user, experiences),
            "profile": text(translate.PROFILE, translate.profile_of(user)),
            "experiences": [{"experience_id": e.public_id, **text(e.public_id, translate.words_of(e.data))} for e in experiences]}


@router.get("/{language}", summary="Get master texts", response_model=MasterTextsOut, responses=AUTH)
def get_master_texts(language: Language, user: CurrentUser, db: Db):
    """The Master Resume's words in one language: the user's own where they wrote in it, else the translation. `data` is
    null for one not translated yet, or whose original changed since. No AI."""
    return shown(db, user, language)


@router.post("/{language}", summary="Translate master", response_model=MasterTextsOut, responses={
    **AUTH, 404: {"description": "experience_not_found"}, 429: {"description": "rate_limited"}, 502: {"description": "translate_failed"},
})
def translate_master(language: Language, user: CurrentUser, db: Db, body: MasterTranslate | None = None):
    """Translate what has no words in this language yet (one AI call, none when nothing is missing). What the user
    corrected stays, unless `redo` names it. A text whose translation can't be trusted (a number or a tool changed) is
    left with `data` null."""
    experiences, redo = master(db, user), body and body.redo
    if redo and redo != translate.PROFILE and redo not in {e.public_id for e in experiences}:
        raise HTTPException(404, "experience_not_found")
    translate.ensure(db, user, experiences, language, "translate_failed", redo)
    return shown(db, user, language)


def correct(db: Session, user: User, experience: Experience | None, language: str, words: dict) -> dict:
    id = experience.public_id if experience else translate.PROFILE
    if id not in translate.parts_of(user, master(db, user), language):
        raise HTTPException(409, "original_language")
    translate.save(db, user, experience, language, words, edited=True)
    db.commit()
    return shown(db, user, language)


@router.put("/{language}/profile", summary="Correct master profile", response_model=MasterTextsOut, responses={**AUTH, **ORIGINAL})
def correct_profile(language: Language, body: ProfileWords, user: CurrentUser, db: Db):
    """The user's own words for the profile in this language. The AI never overwrites them. 409 when the profile is
    already written in it: change it with `PATCH /me`."""
    lock_user(user, db)
    return correct(db, user, None, language, body.model_dump())


@router.put("/{language}/experiences/{public_id}", summary="Correct master entry", response_model=MasterTextsOut,
            responses={**AUTH, **ORIGINAL, 404: {"description": "experience_not_found"}})
def correct_experience(language: Language, public_id: str, body: EntryWords, user: CurrentUser, db: Db):
    """The user's own words for an entry in this language. The AI never overwrites them. 409 when the entry is already
    written in it: change it with `PATCH /experiences/{public_id}`."""
    lock_user(user, db)
    experience = db.scalar(select(Experience).where(Experience.public_id == public_id, *mine(user)))
    if experience is None:
        raise HTTPException(404, "experience_not_found")
    words, own = body.model_dump(), experience.data.get("section")
    if own and not words["section"]:
        row = translate.stored(db, user, language).get(public_id)
        words["section"] = (row and row.data.get("section")) or own
    if not own:
        del words["section"]
    return correct(db, user, experience, language, words)
