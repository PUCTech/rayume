# Backend rules

> Status: **current**. The checklist for every change to [`backend/`](../../backend/), by people and agents. Context: [`README.md`](README.md).

A PR that adds or changes a route is done only when the code, its tests, its doc and its Postman request all agree.

## Before you write code

1. Read [`CLAUDE.md`](../../CLAUDE.md), then [`../database/README.md`](../database/README.md), the route's file in [`endpoints/`](endpoints/README.md) and [`architecture/`](architecture/README.md). For auth, AI calls, uploads or rendering, also read [`../security/README.md`](../security/README.md).
2. Check [`../todo/`](../todo/README.md) for open items in the area you're touching.
3. Build what the endpoint doc says: path, fields, status codes, `detail` codes, limits. If the code has to differ, change the doc in the same PR and say why in the PR description.

## Every route has a Postman request

[`postman/collections/Rayume API/`](../../postman/collections/) is the hand-kept catalogue: **one request per route**, one folder per resource. This applies to the routes you add, to the routes you change, and to any route you find without a request, even if someone else added it. Fix it in your PR, or log a to-do if it's out of scope.

- **Where:** `postman/collections/Rayume API/<Resource>/<Verb noun>.request.yaml`, e.g. `Auth/Login.request.yaml`. A new resource folder gets a `.resources/definition.yaml` with `$kind: collection`.
- **Auth:** private routes inherit `Bearer {{accessToken}}` from the collection (with auto-refresh); don't set auth on them. Public folders set `auth` to `type: noauth` in their `definition.yaml`, like `Auth/` and `Templates/`. Folders that start on seeded demo data (`Renders/` on `demoresume001`, `Job postings/` on `demojob00001`, `Resumes/` tailoring to `demojob00001` from the demo user's seeded experience) sign in as the demo user from their folder's script; run `uv run python -m backend.seed --demo-password demo-password-local` once so it can log in.
- **Shape:** copy an existing request. Use `{{baseUrl}}` and environment variables, never a hard-coded host, id or token. Add an `afterResponse` script that checks the status and one key field, and saves ids the next request needs (as **List templates** saves `templateSlug`).
- **Keep it in sync:** when a route's path, method, body, query parameters or success status changes, update its request in the same PR. When a route is removed, delete its file.
- **Environment:** new variables go in [`postman/environments/local.environment.yaml`](../../postman/environments/) with empty or fake values. Tokens and passwords are never real.
- **Don't hand-edit** the generated `postman/collections/FastAPI/` collection or `postman/specs/`. Postman regenerates them from FastAPI's `/openapi.json`. Improve the spec at the source (route `responses=`, docstrings, Pydantic models).
- Ordered scenarios (register → login → refresh → reuse) belong in pytest, not in Postman.

Check that the two lists match before you open the PR:

```bash
# routes the app serves (from backend/)
DATABASE_URL=postgresql+psycopg://x:x@localhost/x JWT_SECRET=test-secret-test-secret-test-secret-1234 \
  FILE_URL_SECRET=test-secret-test-secret-test-secret-1234 \
  uv run python -c "from backend.main import app
for p, ops in app.openapi()['paths'].items():
    [print(m.upper(), p) for m in ops]"

# requests in the catalogue (from the repo root)
grep -rhE '^(url|method):' "postman/collections/Rayume API" | paste - -
```

## Code

- Follow the layout in [`architecture/`](architecture/README.md): one `APIRouter` per resource in `routers/`, Pydantic shapes in `schemas.py`, imports only go downward.
- Only `public_id` (or `slug`) leaves the API, never a `uuid`. Someone else's resource returns **404**, never 403.
- Validate jsonb with Pydantic before saving. Never log secrets, tokens or resume/job content.
- A new setting goes in `.env.example`. A new column goes in [`../database/README.md`](../database/README.md) in the same PR.
- Declare error responses on the route (`responses={409: {"description": "email_taken"}}`) so `/docs` and the Postman import show them.

## Tests

- Each new route gets pytest tests for its success case and every documented error.
- Use fake values only (see [`configuration.md`](architecture/configuration.md)). Never commit `.env`.
- Run `uv run pytest -q` in `backend/` before you push. CI runs `uv run pytest --cov` (branch coverage, table in the job summary) and fails below `fail_under` in `pyproject.toml` (83%; 86% measured on 2026-12-13). Run the same locally to see the lines a change left untested. Raise the floor when coverage goes up; never lower it to merge. Tests that need Postgres fail without Docker: say so in the PR, don't skip or fake them.

## Changing production data

Bulk loads, seeds and anything that writes files rows point at (the Overleaf import, `seed.py`, template PDFs in R2). The gallery broke four times in one day by skipping these; see [the 2026-12-12 session](../sessions/2026-12-12-1349/README.md).

1. **Plan the order before the first PR.** Code, stored files and rows ship separately, so every step must leave production working: migrate → deploy the files and routes → load the rows → clean up. A row must never point at a file or route that isn't live yet.
2. **Never rename or delete what live rows point at.** Add the new files, reload the rows, then remove the old ones in a later PR.
3. **Dry run first.** The loader's dry run must report zero gaps (no missing preview, PDF or shape) before `--write`.
4. **Host what we serve.** Don't link or proxy third-party files (signed links expire, proxies get rate-limited). Images the frontend shows go in `frontend/public/`; PDFs and other large files go in storage (R2) behind an API route, never in the repo.
5. **One field, one meaning.** Don't infer a capability from an unrelated field (a preview image is not "has a PDF", and neither is "can be used"). Add the field you need.
6. **Verify the real thing.** After a write, request every URL the API returns (one at a time, so you don't get rate-limited), then open the pages in a browser: a team template and an imported one, PDF view, Code, Download, search and each filter. A correct API response is not a working site.
7. **Template LaTeX reaches production twice.** A merge that changes `frontend/resumes/` rebuilds the LaTeX worker (whose offline cache holds only the packages the templates use) and, in `Deploy to Render`, rewrites the `tex_source` of the templates Rayume fills (`overleaf/` too) with `seed.py`. The VM updates on its own schedule, so for a while the old worker compiles the new LaTeX, or the new worker the old: keep the old packages loadable, or switch in two PRs (cache the new ones first, change the template after). Issue #183 was the template change reaching the worker and never the database.
8. **Labels are promises.** A tag users filter by (ATS-friendly above all) is checked by a person before it ships, whoever or whatever proposed it.

## The PR

- One focused change, conventional commit messages (`feat(auth): …`), English.
- The description lists the routes added or changed and confirms their Postman requests and endpoint doc are updated.
