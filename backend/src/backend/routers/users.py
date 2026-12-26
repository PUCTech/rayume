from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, UploadFile, Response

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

import re
import secrets
from io import BytesIO
from PIL import Image, ImageOps

from ..dependencies import get_current_user
from ..auth_session import end_sessions
from ..events import agreed, forget, record
from ..models import User, UserSkill, LogLevel, Log, Template
from ..schemas import UserOut, UserUpdate, PublicUserOut
from ..db import get_db
from ..config import settings
from ..storage import get_storage

router = APIRouter(tags=["Users"])
MAX_PICTURE_BYTES = 2 * 1024 * 1024
MAX_PICTURE_PIXELS = 4096 * 4096
PICTURE_FORMATS = ("JPEG", "PNG", "WEBP")


@router.get("/me", summary="Get me", response_model=UserOut, responses={401: {"description": "invalid_token"}})
def get_me(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    """The signed-in account, with its private fields."""
    return current_user


@router.post("/reminders/unsubscribe/{token}", summary="Unsubscribe from reminders", status_code=204, response_class=Response,
             responses={404: {"description": "link_not_found"}})
def unsubscribe(token: str, db: Annotated[Session, Depends(get_db)]):
    """Turns the reminder emails off, from the link in one. No sign-in: the token is the secret, and this is all it does. Mail
    apps' own unsubscribe button posts here too (RFC 8058)."""
    user = db.scalar(select(User).where(User.unsubscribe_token == token, User.disabled_at.is_(None)))
    if user is None:
        raise HTTPException(404, "link_not_found")
    user.preferences = {**(user.preferences or {}), "reminder_emails": False}
    db.commit()


@router.patch("/me", summary="Update me", response_model=UserOut, responses={401: {"description": "invalid_token"}, 404: {"description": "template_not_found"}, 409: {"description": "username_taken"}})
def update_me(body: UserUpdate, current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> User:
    """Partial edit of the signed-in account: send only the fields to change."""
    changes = body.model_dump(exclude_unset=True, mode="json")
    if body.preferences is not None:
        picked = body.preferences.model_dump(exclude_unset=True, mode="json")
        if "template" in picked and db.scalar(select(Template.id).where(Template.slug == picked["template"])) is None:
            raise HTTPException(status_code=404, detail="template_not_found")
        changes["preferences"] = {**(current_user.preferences or {}), **picked}
    # onboarded: true stamps the time once; sending it again keeps the first
    if changes.pop("onboarded", None) and current_user.onboarded_at is None:
        current_user.onboarded_at = datetime.now(timezone.utc)
        record(db, current_user, "onboarding.finished")
    elif not changes:
        return current_user

    if changes.get("skills", current_user.skills) != current_user.skills:
        # what their jobs ask for was checked against the old list: "missing" may not be true any more
        db.execute(update(UserSkill).where(UserSkill.user_id == current_user.id).values(status="unknown", checked_at=None))
    for field, value in changes.items():
        setattr(current_user, field, value)

    try:
        if "preferences" in changes and not agreed(current_user):  # off also takes back what was recorded
            db.flush()
            forget(db, current_user)
        db.commit()
    except IntegrityError as exc:
        db.rollback()

        constraint_name = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)

        if (
                constraint_name == "uq_users_username_lower"
                or str(exc.orig) == "UNIQUE constraint failed: index 'uq_users_username_lower'"
        ):
            raise HTTPException(status_code=409, detail="username_taken") from exc
        raise

    db.refresh(current_user)
    return current_user


@router.get("/users/{username}", summary="Get user", response_model=PublicUserOut, responses={404: {"description": "user_not_found"}})
def get_user(username: str, db: Annotated[Session, Depends(get_db)])-> User:
    """A public profile, by username (any case). No auth; no email, phone or address."""
    user = db.scalar(
        select(User).where(
            func.lower(User.username) == username.lower(),
            User.disabled_at.is_(None),
        )
    )

    if user is None:
        raise HTTPException(status_code=404, detail="user_not_found")

    return user


PICTURE_SIDE = 512
ERASE_AFTER = timedelta(days=30)  # frontend/app/[lang]/legal/info.ts, eraseDays
PICTURE_NAME = re.compile(r"^[A-Za-z0-9_-]{22}\.webp$")


def picture_base() -> str:
    return f"{settings.api_public_url.rstrip('/')}/pictures/"


def drop_stored_picture(user: User) -> None:
    """Delete the user's uploaded picture, if the current one is ours (a provider's avatar URL isn't)."""
    if user.picture_url and user.picture_url.startswith(picture_base()):
        name = user.picture_url.removeprefix(picture_base())
        if PICTURE_NAME.fullmatch(name):
            get_storage().delete(f"pictures/{name}")


@router.put("/me/picture", summary="Upload picture", response_model=UserOut, responses={401: {"description": "invalid_token"}, 413: {"description": "picture_too_large"}, 422: {"description": "invalid_picture"}})
def update_picture(file: UploadFile, current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> User:
    """Profile picture: JPEG, PNG or WebP, up to 2 MB and 4096×4096. Stored re-encoded as a 512 px WebP with no
    metadata (no EXIF, no location), under a new random name; the previous upload is deleted."""
    contents = file.file.read(MAX_PICTURE_BYTES + 1)

    if len(contents) > MAX_PICTURE_BYTES:
        raise HTTPException(status_code=413, detail="picture_too_large")

    try:
        with Image.open(BytesIO(contents), formats=PICTURE_FORMATS) as img:
            if img.width * img.height > MAX_PICTURE_PIXELS:
                raise ValueError("picture_too_many_pixels")
            img.verify()

        with Image.open(BytesIO(contents), formats=PICTURE_FORMATS) as img:
            img.load()

    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(status_code=422, detail="invalid_picture") from exc
    
    # re-encoded from the pixels only: whatever else the file carried (EXIF, GPS, scripts in metadata) is dropped
    with Image.open(BytesIO(contents), formats=PICTURE_FORMATS) as img:
        img = ImageOps.exif_transpose(img).convert("RGBA" if img.mode in ("RGBA", "LA", "P") else "RGB")
        img.thumbnail((PICTURE_SIDE, PICTURE_SIDE))
        out = BytesIO()
        img.save(out, format="WEBP", quality=85)
    name = f"{secrets.token_urlsafe(16)}.webp"
    get_storage().put(f"pictures/{name}", out.getvalue())
    drop_stored_picture(current_user)
    current_user.picture_url = picture_base() + name
    db.add(Log(user_id=current_user.id, level=LogLevel.info, event="user.picture_updated"))
    db.commit()
    db.refresh(current_user)
    return current_user


@router.delete("/me/picture", summary="Remove picture", response_model=UserOut, responses={401: {"description": "invalid_token"}})
def remove_picture(current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> User:
    """Back to initials: the uploaded file is deleted, and a provider's avatar is forgotten."""
    drop_stored_picture(current_user)
    current_user.picture_url = None
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/pictures/{name}", summary="Picture", include_in_schema=False)
def get_picture(name: str) -> Response:
    """A stored profile picture. Public like an avatar anywhere; its name is random and changes with every upload,
    so it can be cached for good."""
    if not PICTURE_NAME.fullmatch(name):
        raise HTTPException(status_code=404, detail="picture_not_found")
    data = get_storage().get(f"pictures/{name}")
    if data is None:
        raise HTTPException(status_code=404, detail="picture_not_found")
    return Response(data, media_type="image/webp", headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})


@router.delete("/me", summary="Delete me", status_code=204, response_class=Response, responses={401: {"description": "invalid_token"}})
def disable_user(current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> Response:
    """Close the signed-in account and sign it out on every device. Signing in within 30 days undoes it; after that
    everything is erased (cleanup.py) and the email is free again. 204 has no body."""
    now = datetime.now(timezone.utc)
    current_user.disabled_at, current_user.erase_after = now, now + ERASE_AFTER

    end_sessions(db, current_user, "account")
    record(db, current_user, "account.deleted")

    db.add(
        Log(
            user_id=current_user.id,
            level=LogLevel.info,
            event="user.disabled",
        )
    )

    db.commit()

    response = Response(status_code=204)
    response.delete_cookie("refresh_token", path="/auth")
    return response