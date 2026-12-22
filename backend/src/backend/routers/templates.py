"""Template gallery, docs/backend/endpoints/templates.md. No auth: the gallery is browsable before login."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, undefer

from ..db import get_db
from ..models import Template
from ..schemas import TemplateDetail, TemplateOut
from ..storage import get_storage, template_pdf_key

# Templates out of the gallery: Indian universities' own placement formats, near copies of one another. Their rows and
# pages stay, so a resume already in one keeps rendering and a link to one keeps opening.
RETIRED = frozenset("""
    assam-engineering-college-cv bihar-engineeringnce-chandi-resume-template dtu-sample-resume ggsipu-cv-template
    guru-nanak-institute-of-technology-resume iiit-allahabad-resume-template iiit-guwahati-resume iiit-kota-resume
    iiit-kurnool-resume iiit-pune-resume-template iiit-vadodara-resume iiitdmj-resume-template iiser-bhopal-cv
    iit-bombay-resume-template-2021 iit-dhanbad-resume-oncampus iit-guwahati-resume
    iit-madras-resume-template-2-page iit-patna-resume iit-ropar-cv-template
    indian-institute-of-technology-bombay-resume intern-fair-cv-template isi-kolkata-resume-template
    isi-resume-template jnu-resume mbm-university-cv-template mnit-jaipur-resume-template
    narula-institute-of-technology-resume nit-agartala-resume nit-allahabad-resume nit-ap-resume
    nit-jalandhar-resume nit-jamshedpur-resume nit-manipur-cv-template nit-patna-resume
    nit-patna-resume-template-v2-dot-1 nit-raipur-mme-oncampus nit-raipur-resume-template
    nit-srinagar-resume-template nit-warangal-resume nit-warangal-resume-template nitk-surathkal-resume
    nsut-tnp-resume research-cv-iiser-bhopal sliet-punjab-resume-template srm-resume sru-sample-resume
    suiit-burla-resume vssut-burla-resume
""".split())

router = APIRouter(prefix="/templates", tags=["Templates"])


@router.get("", summary="List templates", response_model=list[TemplateOut])
def list_templates(
    db: Annotated[Session, Depends(get_db)],
    q: Annotated[str | None, Query(description="Name contains this text.")] = None,
    tag: Annotated[list[str], Query(description="Has this tag; repeat the param to require several.")] = [],
):
    """List gallery templates, filtered by name (`q`) and tags (`tag`, all must match)."""
    # the card has no LaTeX (tex_source is deferred in the model); loading it for ~300 rows cost the gallery a second
    stmt = select(Template).where(Template.slug.notin_(RETIRED)).order_by(Template.name)
    if q:
        # autoescape so a % or _ typed in the search box matches itself, not everything
        stmt = stmt.where(Template.name.icontains(q, autoescape=True))
    if tag:
        stmt = stmt.where(Template.tags.contains(tag))  # tags @> array: has every one of them
    return db.scalars(stmt).all()


@router.get("/{slug}", summary="Get template", response_model=TemplateDetail, responses={404: {"description": "Template not found"}})
def get_template(slug: str, db: Annotated[Session, Depends(get_db)]):
    """One template with its LaTeX source."""
    template = db.scalar(select(Template).options(undefer(Template.tex_source)).where(Template.slug == slug))
    if template is None:
        raise HTTPException(404, "Template not found")
    return template


@router.get(
    "/{slug}/pdf",
    summary="Get template PDF",
    response_class=Response,
    responses={200: {"content": {"application/pdf": {}}}, 404: {"description": "Template or its PDF not found"}},
)
def get_template_pdf(slug: str, db: Annotated[Session, Depends(get_db)]):
    """An imported template's sample PDF, kept in storage (the PDFs of the templates Rayume fills are the frontend's)."""
    if db.scalar(select(Template.id).where(Template.slug == slug)) is None:
        raise HTTPException(404, "Template not found")
    try:
        pdf = get_storage().get(template_pdf_key(slug))
    except ValueError:  # a slug the storage key can't hold has no PDF
        pdf = None
    if pdf is None:
        raise HTTPException(404, "Template PDF not found")
    # the sample never changes for a slug; a day in the browser and the CDN keeps the API out of the way
    return Response(pdf, media_type="application/pdf", headers={"Cache-Control": "public, max-age=86400"})
