"""GET /files/{token}: the PDF behind a signed render URL (docs/backend/endpoints/renders.md).

No bearer token: the signature is the authorization, and it expires. Every failure is the same 404, so a
caller can't tell a forged, expired or unfinished render from a missing one.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import signing
from ..db import get_db
from ..models import RenderStatus, ResumeRender
from ..storage import get_storage

router = APIRouter(tags=["Renders"])


@router.get("/files/{token}", summary="Download render", response_class=Response, responses={
    200: {"content": {"application/pdf": {}}, "description": "The PDF"}, 404: {"description": "file_not_found"},
})
def get_file(token: str, db: Annotated[Session, Depends(get_db)]):
    """The PDF behind the signed `url` from Get render. No bearer token: the signature is the authorization, and it expires."""
    render_id = signing.verify(token)
    render = db.get(ResumeRender, render_id) if render_id else None
    if render is None or render.status != RenderStatus.ok or not render.file_url:
        raise HTTPException(status_code=404, detail="file_not_found")
    try:
        data = get_storage().get(render.file_url)
    except ValueError:
        data = None
    if data is None:  # a bad stored key, or a file that was never written or has expired
        raise HTTPException(status_code=404, detail="file_not_found")
    return Response(data, media_type="application/pdf", headers={"Cache-Control": "private, no-store"})
