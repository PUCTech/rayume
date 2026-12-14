from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, UploadFile, Response

from datetime import datetime, timezone

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from io import BytesIO
from PIL import Image

from ..dependencies import get_current_user
from ..models import User, LogLevel, Log, RefreshToken
from ..schemas import UserOut, UserUpdate, PublicUserOut
from ..db import get_db

router = APIRouter(tags=["Users"])
MAX_PICTURE_BYTES = 2 * 1024 * 1024
MAX_PICTURE_PIXELS = 4096 * 4096
PICTURE_FORMATS = ("JPEG", "PNG", "WEBP")


@router.get("/me", summary="Get me", response_model=UserOut, responses={401: {"description": "invalid_token"}})
def get_me(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    """The signed-in account, with its private fields."""
    return current_user

@router.patch("/me", summary="Update me", response_model=UserOut, responses={401: {"description": "invalid_token"}, 409: {"description": "username_taken"}})
def update_me(body: UserUpdate, current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> User:
    """Partial edit of the signed-in account: send only the fields to change."""
    changes = body.model_dump(exclude_unset=True, mode="json")
    # onboarded: true stamps the time once; sending it again keeps the first
    if changes.pop("onboarded", None) and current_user.onboarded_at is None:
        current_user.onboarded_at = datetime.now(timezone.utc)
    elif not changes:
        return current_user

    for field, value in changes.items():
        setattr(current_user, field, value)

    try:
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


@router.put("/me/picture", summary="Upload picture", response_model=UserOut, responses={401: {"description": "invalid_token"}, 413: {"description": "picture_too_large"}, 422: {"description": "invalid_picture"}, 501: {"description": "picture_storage_pending"}})
def update_picture(file: UploadFile, current_user: Annotated[User, Depends(get_current_user)]) -> User:
    """Profile picture: JPEG, PNG or WebP, up to 2 MB and 4096×4096. Storage isn't built yet, so a valid image gets 501."""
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
    
    # shortcut: no picture storage yet, so a valid upload stops here; store it and return 200 once storage lands
    raise HTTPException(status_code=501, detail="picture_storage_pending")


# Soft delete, and sign out every device by revoking all refresh tokens
@router.delete("/me", summary="Delete me", status_code=204, response_class=Response, responses={401: {"description": "invalid_token"}})
def disable_user(current_user: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]) -> Response:
    """Disable the signed-in account and sign it out on every device. 204 has no body."""
    now = datetime.now(timezone.utc)
    current_user.disabled_at = now

    db.execute(
        update(RefreshToken).where(RefreshToken.user_id == current_user.id,
        RefreshToken.revoked_at.is_(None),).values(revoked_at=now)
    )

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