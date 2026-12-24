"""One import Rayume can't fill, as most of production's are, next to the templates `backend.seed` loads. Run from backend/."""

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from backend.db import engine
from backend.models import Template

with Session(engine) as db, db.begin():
    db.execute(insert(Template).values(
        slug="sample-only-cv", name="Sample Only CV", tags=["overleaf"], source="Overleaf", layout="One column", color="Color", density="Roomy",
        language="French", ats=False, preview_url="/resumes/classic.png", pdf_url="/resumes/classic.pdf",
        tex_source="\\documentclass{article}\\begin{document}Camille\\end{document}",
    ).on_conflict_do_nothing())
