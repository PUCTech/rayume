# Overleaf template scraper + loader

Two scripts that bulk-import the Overleaf resume/CV gallery into Rayume's `templates` table.

| File | What |
|------|------|
| [`scrape.py`](scrape.py) | Walks `/latex/templates/tagged/cv`, fetches each template page, extracts metadata + the main LaTeX source, and writes `data/manifest.jsonl` + `data/tex/<slug>.tex`. Stdlib-only. |
| `../../backend/src/backend/load_overleaf.py` | Reads the manifest and upserts into the `templates` table (like `seed.py`). Dry-run by default; `--write` to apply. |

## Run

```bash
# smoke test: one listing page, five templates
python3 scripts/overleaf/scrape.py --pages 1 --limit 5

# the whole cv tag (~36 pages, ~320 templates). Sequential + polite (0.5s between pages)
python3 scripts/overleaf/scrape.py

# review, then load into the database (needs DATABASE_URL, see backend/.env)
cd backend && uv run python -m backend.load_overleaf            # dry run
cd backend && uv run python -m backend.load_overleaf --write    # upsert into templates
```

## What it does and does not do

**Captures** per template: `slug`, `id`, `url`, `name`, `author`, `license`, `last_updated`,
`abstract`, `tags`, `main_file`, `latex_engine`, `tex_image`, the preview image URL, the PDF URL
and the **main `.tex` source** (from the page's "View Source" modal).

**Does not capture** the rest of each project: most Overleaf templates are multi-file (a `.cls`
class file, images, fonts) and the modal only shows the main file. A template whose main file
depends on those is not a complete, compilable project here.

## Caveats you must read before using this

1. **They will not render in Rayume.** Rayume templates conform to a shared body contract — a thin
   `.tex` shell that `\input{common}` and `\input{body}` and defines `\resheader`/`\ressection`
   (see `frontend/resumes/`). A raw Overleaf source does not. Because these slugs are absent from
   `latex.BODY_TEMPLATES`, the render dispatcher answers "This template can't be rendered yet"
   rather than crashing. Turning one of these into a working template is manual work: adapt the
   source to the body contract and register it in `latex.py` (`BODY_TEMPLATES`), `seed.py`,
   `frontend/app/templates/data.ts`, and rebuild the worker image.
2. **Licensing.** Overleaf templates carry their own licenses (MIT, LPPL, CC BY, and some
   unlicensed). The license and author are recorded in the manifest but have **no column yet**
   (open team question — see `docs/backend/endpoints/templates.md`). Review each license before
   republishing anything.
3. **Terms of Service.** Scraping Overleaf is against their ToS. Use this for a one-off import of
   templates you have the right to reuse, and keep the scraper polite (it is: sequential, delays,
   real User-Agent).
4. **Team templates are protected.** The loader skips any Overleaf slug that collides with one of
   the six team slugs, and it never deletes rows. Re-running is idempotent (upsert on `slug`).
5. **Previews.** Overleaf's preview images are S3 URLs signed for ~4 hours, so `previews.py`
   refetches each page and downloads the image to `frontend/public/previews/<slug>.jpg` (600px,
   macOS `sips`). Run it before the loader, which sets `preview_url` to `/previews/<slug>.jpg`.

## Data

`data/` is git-ignored. The manifest is the durable record (including author and license); the
`.tex` files are a convenience.
