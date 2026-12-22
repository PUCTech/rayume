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

# download every preview right away (Overleaf's links expire in ~4 hours); re-runs fetch only what's missing
python3 scripts/overleaf/previews.py

# tag each one's layout/color/density/language/ats from its preview with Gemini, into shapes.json (free tier: ~25 min)
cd backend && uv run python -m backend.classify_overleaf

# dry run: lists every row missing a preview, PDF or shape; --write refuses while any are
cd backend && uv run python -m backend.load_overleaf
```

## Shipping an import (in this order)

Each step depends on the one before; skipping one is how the gallery ended up with blank cards, then
cards whose PDF and buttons were broken.

1. **Migrate** the target database first (`uv run alembic upgrade head`), so every column the loader
   writes exists. Production migrates on merge (`Deploy to Render`); don't load before that.
2. **Scrape, then `previews.py`** in the same sitting. Files are named by Overleaf id, since slugs repeat.
   Then tag each one's layout, colour, density, language and ATS-friendliness into `shapes.json`
   (keyed by Overleaf id): `backend.classify_overleaf` does it with Gemini (free tier: 15 a minute), or
   split the previews across a few Claude agents that look at them, which is how the current file was
   made. Then **check every `"ats": true` by eye**, since that label is a promise to the user: one column,
   no photo or logo, no tables or boxes holding the body. `shapes.json` is committed; re-runs keep edits.
3. **Merge and wait for both deploys**: Vercel serving `frontend/public/previews/`
   (`curl -I https://rayume.com/previews/<id>.jpg`) and Render serving `GET /templates/{slug}/pdf`.
   Pointing rows at files or routes that aren't live yet breaks the gallery. The same goes the other way:
   never rename or remove files the live rows point at; add the new ones, reload, then clean up.
4. **Dry run, then `--write`** against the target `DATABASE_URL`. The dry run is the gate: zero gaps.
5. **Check the site, not just the API**: request every `preview_url` and `pdf_url` the API returns
   (one at a time), then open a card, the PDF view, Code, and Download PDF on a team template and an
   imported one.

## What it does and does not do

**Captures** per template: `slug`, `id`, `url`, `name`, `author`, `license`, `last_updated`,
`abstract`, `tags`, `main_file`, `latex_engine`, `tex_image`, the preview image URL, the PDF URL
and the **main `.tex` source** (from the page's "View Source" modal).

**Does not capture** the rest of each project: most Overleaf templates are multi-file (a `.cls`
class file, images, fonts) and the modal only shows the main file. A template whose main file
depends on those is not a complete, compilable project here.

## Caveats you must read before using this

1. **Most will not render in Rayume.** Rayume's templates `\input{body}` and define `\resheader`, `\ressection` and
   `\role` (see `frontend/resumes/`); a raw Overleaf source does not, so the dispatcher answers "This template can't
   be rendered yet". See [Filling an import](#filling-an-import) for the ones that do.
2. **Licensing.** Overleaf templates carry their own licenses (MIT, LPPL, CC BY, and some
   unlicensed). Author and license are stored and shown on each template's page. Review each license
   before republishing anything.
3. **Terms of Service.** Scraping Overleaf is against their ToS. Use this for a one-off import of
   templates you have the right to reuse, and keep the scraper polite (it is: sequential, delays,
   real User-Agent).
4. **Team templates are protected.** The loader skips any Overleaf slug that collides with one of
   the slugs in `seed.py`, and it never deletes rows. Re-running is idempotent (upsert on `slug`).
5. **Previews and PDFs.** Overleaf's preview images are S3 URLs signed for ~4 hours, so `previews.py`
   refetches each page and downloads the image to `frontend/public/previews/<id>.jpg` (600px,
   macOS `sips`). It also downloads each sample PDF to `data/pdfs/<slug>/<id>.pdf` (git-ignored, ~60 MB):
   `load_overleaf --write` uploads them to storage (R2 `templates/<slug>.pdf` in production) and sets
   `pdf_url` to `GET /templates/{slug}/pdf`. Don't link or proxy Overleaf's PDFs: proxying got our
   servers rate-limited (429), and PDFs don't belong in `frontend/public`.
6. **A preview isn't a render.** An import shows its sample PDF and source, but only the ones
   rewritten for the shared body can be used with someone's resume (see caveat 1).

## Filling an import

`python3 -I scripts/overleaf/adapt.py` (from the repo root, with `data/`) writes `frontend/resumes/overleaf/<slug>.tex`
for each import in its `TEMPLATES`, and `frontend/app/[lang]/templates/overleaf.json`, the names the site shows. Each entry
says what the original looks like: paper and margins, type size, font, header, section title, entry layout and bullets.
Nothing is taken from the original's preamble by itself: that's how the first 73 ended up with one margin and one header.

1. Read the original's source and measure its sample PDF (paper, margins, type sizes), then add its entry.
2. Compile with the worker's Tectonic (on the VM or in CI), with a long and a short resume, and look at each beside its
   original. One the shared body can't follow (dates in a left column, a photo) stays a sample.
3. Commit. The image build compiles them into the worker's cache, and the deploy's seed puts their LaTeX on their rows.

Run it again whenever the manifest changes: repeated slugs are numbered (`-2`, `-3`) in its order, as the loader does.

## Data

`data/` is git-ignored. The manifest is the durable record (including author and license); the
`.tex` files are a convenience.
