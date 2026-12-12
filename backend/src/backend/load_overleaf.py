"""Loads Overleaf templates scraped by scripts/overleaf/scrape.py into the `templates` table.

Run from backend/: uv run python -m backend.load_overleaf [--manifest PATH] [--write] [--limit N]

Reads the manifest JSONL written by the scraper (default scripts/overleaf/data/manifest.jsonl) and
upserts each template by `slug`, the same way seed.py seeds the six team templates. Without
--write it only prints the plan (a dry run), so a bulk load into production is a deliberate step.

Guards and caveats:
  - The six team templates (seed.py's TEMPLATES) are never overwritten: an Overleaf slug that
    collides with one of them is skipped with a warning.
  - `author`, `license`, `abstract` and `source` are written and refreshed on re-runs; the shape
    fields (layout, color, density, ats, popular) are left to hand curation.
  - These are raw Overleaf sources: they do not conform to the shared body contract
    (frontend/resumes/*.tex) and are not in latex.BODY_TEMPLATES, so their renders answer
    "can't be rendered yet" until each one is adapted. The gallery list and source view still work.
  - `preview_url` points at frontend/public/previews/<overleaf id>.jpg, and `pdf_url` at
    GET /templates/{slug}/pdf, when scripts/overleaf/previews.py downloaded them (Overleaf's preview
    links expire, and proxying its PDFs got rate-limited); --write uploads the PDFs to storage first.
  - Shapes (layout, color, density, language, ats) come from scripts/overleaf/shapes.json.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .config import settings
from .db import engine
from .storage import get_storage, template_pdf_key
from .models import Template
from .seed import TEMPLATES as TEAM_TEMPLATES

REPO_ROOT = Path(__file__).parents[3]
PREVIEWS = REPO_ROOT / "frontend" / "public" / "previews"
# each template's layout/color/density/ats, tagged by classify_overleaf.py and reviewable by hand
SHAPES = REPO_ROOT / "scripts" / "overleaf" / "shapes.json"
DEFAULT_MANIFEST = REPO_ROOT / "scripts" / "overleaf" / "data" / "manifest.jsonl"
# the slugs the team owns and adapts by hand; never clobber them with a raw Overleaf source
RESERVED = {t["slug"] for t in TEAM_TEMPLATES}
OVERLEAF_TEMPLATES = "https://www.overleaf.com/latex/templates/"
# the sample PDFs scripts/overleaf/previews.py downloaded, at <slug>/<id>.pdf; --write uploads them to storage
PDFS = REPO_ROOT / "scripts" / "overleaf" / "data" / "pdfs"


def local_pdf(url: str | None) -> Path | None:
    """Overleaf's .../latex/templates/<slug>/<id>.pdf as the downloaded copy, if there is one."""
    if not url or not url.startswith(OVERLEAF_TEMPLATES) or not url.endswith(".pdf"):
        return None
    path = PDFS / url.removeprefix(OVERLEAF_TEMPLATES)
    return path if path.exists() else None


def load(manifest: Path, write: bool, limit: int, allow_gaps: bool = False) -> None:
    rows: list[dict] = []
    skipped_reserved: list[str] = []
    skipped_no_source: list[str] = []
    used: set[str] = set(RESERVED)  # slugs already taken: the team's, plus each slug we assign below
    shapes = json.loads(SHAPES.read_text()) if SHAPES.exists() else {}
    for line in manifest.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        item = json.loads(line)
        slug = item["slug"]
        tex = (item.get("tex") or "").strip()
        if slug in RESERVED:
            skipped_reserved.append(slug)
            continue
        if not tex:
            skipped_no_source.append(slug)
            continue
        # Overleaf slugs are not unique (e.g. four templates all named "cv-template"); append -2, -3, ...
        # so no two templates collapse onto one row and none is silently lost.
        base = slug
        n = 1
        while slug in used:
            n += 1
            slug = f"{base}-{n}"
        used.add(slug)
        rows.append(
            {
                "slug": slug,
                "name": item.get("name") or slug,
                "tags": ["overleaf"],
                "tex_source": tex,
                # downloaded by scripts/overleaf/previews.py under the Overleaf id (slugs repeat, ids don't)
                "preview_url": f"/previews/{item['id']}.jpg" if (PREVIEWS / f"{item['id']}.jpg").exists() else None,
                # the sample PDF, uploaded to storage on --write and served by GET /templates/{slug}/pdf
                # (proxying Overleaf got rate-limited, and the files don't belong in the frontend)
                "pdf_url": f"{settings.api_public_url}/templates/{slug}/pdf" if local_pdf(item.get("pdf_url")) else None,
                "_pdf": local_pdf(item.get("pdf_url")),
                # the manifest records these; the columns exist since the gallery-metadata migration
                "author": item.get("author"),
                "license": item.get("license"),
                "abstract": item.get("abstract"),
                "source": "Overleaf",
                # layout, color, density, language, ats; null until classify_overleaf.py tags it
                **(shapes.get(item["id"]) or {"layout": None, "color": None, "density": None, "language": None, "ats": False}),
            }
        )
    if limit:
        rows = rows[:limit]

    print(f"{len(rows)} templates to load from {manifest}")
    # the gate: every row the gallery shows needs an image and a PDF, or its card and page come out broken
    gaps = [r["slug"] for r in rows if not (r["preview_url"] and r["pdf_url"] and r["layout"])]
    if gaps:
        print(f"  {len(gaps)} missing a preview, PDF or shape (run scripts/overleaf/previews.py, then "
              f"backend.classify_overleaf): {', '.join(gaps)}")
    if skipped_reserved:
        print(f"  skipped {len(skipped_reserved)} reserved team slugs: {', '.join(skipped_reserved)}")
    if skipped_no_source:
        print(f"  skipped {len(skipped_no_source)} without source")
    for row in rows[:10]:
        print(f"  {row['slug']}  ({row['name']})")
    if len(rows) > 10:
        print(f"  ... and {len(rows) - 10} more")

    if not write:
        print("\ndry run: pass --write to upsert these into the templates table.")
        return
    if gaps and not allow_gaps:
        sys.exit("refusing to write rows with gaps; fix them or pass --allow-gaps")

    # upload before the rows, so no pdf_url ever points at a file that isn't there yet
    storage = get_storage()
    for row in rows:
        if row["_pdf"]:
            storage.put(template_pdf_key(row["slug"]), row["_pdf"].read_bytes())
    print(f"uploaded {sum(bool(r['_pdf']) for r in rows)} PDFs")
    rows = [{k: v for k, v in r.items() if k != "_pdf"} for r in rows]

    stmt = insert(Template)
    stmt = stmt.on_conflict_do_update(
        index_elements=["slug"],
        set_={c: stmt.excluded[c] for c in ("name", "tags", "tex_source", "preview_url", "pdf_url", "author", "license", "abstract", "source",
                                            "layout", "color", "density", "language", "ats")}
        | {"updated_at": func.now()},
    )
    with Session(engine) as db, db.begin():
        db.execute(stmt, rows)
    print(f"\nloaded {len(rows)} templates.")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    ap.add_argument("--limit", type=int, default=0, help="load at most this many")
    ap.add_argument("--write", action="store_true", help="actually upsert (default is dry run)")
    ap.add_argument("--allow-gaps", action="store_true", help="write even rows missing a preview, PDF or shape")
    args = ap.parse_args()

    if not args.manifest.exists():
        print(f"manifest not found: {args.manifest}", file=sys.stderr)
        print("run scripts/overleaf/scrape.py first.", file=sys.stderr)
        raise SystemExit(1)

    load(args.manifest, write=args.write, limit=args.limit, allow_gaps=args.allow_gaps)


if __name__ == "__main__":
    main()
