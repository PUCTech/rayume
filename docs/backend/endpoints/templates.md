# Templates

Table: `templates`. Written by the team, read-only through the API (seeded by migrations/scripts, no admin endpoints). No auth: the gallery is browsable before login.

## Template object

> **Fillable:** Rayume can write a resume in 39 templates: the twelve below, set by hand, and 27 Overleaf imports that [`scripts/overleaf/adapt.py`](../../../scripts/overleaf/adapt.py) rewrote onto the shared body (`frontend/resumes/overleaf/<slug>.tex`). There's no list: `models.Template.fills` reads it from the row's LaTeX (it inputs `body` and defines, or gets from `common`, the header macro), and the dispatcher and MCP go by it. `seed.py` puts the rewritten LaTeX on the imports' rows at each deploy, touching nothing else.
>
> **Retired:** 48 Indian universities' placement formats (`RETIRED` in `routers/templates.py`, `dtu-sample-resume` among them) are left out of `GET /templates` and MCP's `list_templates`. Their rows stay: `GET /templates/{slug}` and its PDF still answer, and a resume already in one keeps rendering.
>
> **Seeded:** the templates set by hand (`classic`, `modern`, `jake`, `awesome`, `altacv`, `moderncv`, and six rewritten from Overleaf under the slug they were imported with: `cv-harvard-like`, `clean-resume`, `mbzuai-resume-template`, `minimal-cv-template`, `sde-template-sharath`, `dtu-sample-resume`) come from [`seed.py`](../../../backend/src/backend/seed.py), run with `uv run python -m backend.seed`. Their `preview_url` is the frontend's `/resumes/<slug>.png` until renders go to object storage. Their `pdf_url` is `/resumes/<slug>.pdf`. The Overleaf imports (`load_overleaf.py`) point `preview_url` at `/previews/<overleaf id>.jpg`, Overleaf's own preview downloaded by `scripts/overleaf/previews.py`, and `pdf_url` at this API's `GET /templates/{slug}/pdf` (absolute, from `API_PUBLIC_URL`): the loader uploads Overleaf's sample PDF to storage under `templates/<slug>.pdf` (R2 in production, not under the `renders/` expiry rule). Proxying Overleaf directly got rate-limited (429). Their `layout`, `color`, `density`, `language` and `ats` come from `scripts/overleaf/shapes.json`, tagged from the preview by Gemini (`backend.classify_overleaf`) and corrected by hand; `popular` stays 0, so they rank after the team's six.

```json
{
  "slug": "classic",
  "name": "Classic",
  "preview_url": "/resumes/classic.png",
  "pdf_url": "/resumes/classic.pdf",
  "tags": ["one-column", "rayume"],
  "author": "Rayume",
  "license": "MIT",
  "abstract": "Our own one-column template: a Times serif, uppercase name, bold section titles over a thin rule, and 0.45 inch margins so a full first job fits on one page.",
  "source": "Rayume",
  "layout": "One column",
  "color": "Black & white",
  "density": "Compact",
  "language": "English",
  "ats": true,
  "popular": 5,
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

The `author`, `license`, `abstract` and `source` fields are the credit (who made it and how it's licensed); `layout`, `color`, `density`, `language`, `ats` and `popular` are the gallery's shape and ranking. All are nullable except `ats` and `popular`: a template imported but not yet curated leaves them null, and the gallery treats a null as "not listed under that filter".

Every template is open source (ours are MIT, the Overleaf ones keep their own licenses), so `GET /templates/{slug}` adds `tex_source` (the list leaves it out): the template page shows it and lets people edit and re-render it. `preview_url` (nullable) is stored as is, not signed: the generic sample preview; previews with the user's data come from [`renders.md`](renders.md).

### GET /templates

| Param | In | Type | Rules |
|-------|----|------|-------|
| `q` | query | string | optional, case-insensitive match on `name` |
| `tag` | query | string | optional, repeatable (`?tag=ats&tag=minimal`); a template must have all of them |

- `200` `[Template]` ordered by `name`.

### GET /templates/{slug}

- `200` Template, with `tex_source`.
- `404` `{"detail": "Template not found"}` (a plain message, not a snake_case code).

### GET /templates/{slug}/pdf

An imported template's sample PDF, read from storage. No auth; the gallery's viewer fetches it cross-origin (CORS allows the frontend).

The gallery (`frontend/app/[lang]/templates/api.ts`) caches `GET /templates` and `GET /templates/{slug}` with `cacheLife("minutes")`: pages are served from the cache and refetched in the background, so a template loaded into the database shows within a few minutes, without a deploy.

The PDFs live under `templates/<slug>.pdf` in the bucket `R2_BUCKET` names: `rayume-renders` for production, `rayume-renders-dev` for the dev database. [`load_overleaf --write`](../../../backend/src/backend/load_overleaf.py) uploads them to whichever bucket its environment points at, so load each database with that database's R2 values. Rows loaded without their PDFs show "Couldn't draw this PDF" in the gallery. The buckets' 90-day expiry rule covers only `renders/`, never `templates/`.

- `200` `application/pdf`, `Cache-Control: public, max-age=86400`.
- `404` `{"detail": "Template not found"}`, or `{"detail": "Template PDF not found"}` when nothing is stored for it (the PDFs of the templates Rayume fills are the frontend's `/resumes/<slug>.pdf`).
