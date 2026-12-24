"""News of an application (job_news.py). The user's AI app adds it through the MCP server; here it's taken back."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import job_news
from ..db import get_db
from ..dependencies import CurrentUser
from ..schemas import JobPostingOut
from .job_postings import get_job_posting

router = APIRouter(prefix="/job-postings", tags=["Job postings"])


@router.post("/news/{news_id}/undo", summary="Undo news", response_model=JobPostingOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "news_not_found"},
})
def undo_news(news_id: str, user: CurrentUser, db: Annotated[Session, Depends(get_db)]):
    """Take back one piece of news: the job's stage and the calendar go back to what they were before it, except what
    changed again since. The same email read again doesn't bring it back."""
    return get_job_posting(job_news.undo(news_id, user, db).public_id, user, db)
