# Backend

> Status: **current**. FastAPI in [`backend/`](../../backend/).

| Doc | What it answers |
|-----|-----------------|
| [`rules.md`](rules.md) | What a backend PR needs |
| [`api.md`](api.md) | What holds for every route: errors, sign-in, AI calls, versions |
| [`mcp.md`](mcp.md) | The MCP server and signing AI apps in |
| [`render-worker.md`](render-worker.md) | Compiling LaTeX: the sandbox, the dispatcher, the VM |
| [`smoke-tests.md`](smoke-tests.md) | How production is checked |

## Run it locally

Prerequisites: [uv](https://docs.astral.sh/uv/) and a Docker engine. On macOS without Docker Desktop, [Colima](https://github.com/abiosoft/colima) works: `brew install colima`.

First time only, from the repo root:

```bash
cp backend/.env.example backend/.env
cd backend && uv sync
```

Then, with the database up (below), create the tables with `cd backend && uv run alembic upgrade head`; repeat it after pulling a new migration.

Every time:

```bash
colima start                               # macOS + Colima only, once per boot
docker compose up -d --wait                # Postgres on :5432, from the repo root
cd backend && uv run fastapi dev src/backend/main.py   # API on :8000, reloads on save
```

Check: <http://localhost:8000/health> returns `{"ok": true}`; <http://localhost:8000/docs> lists the routes.

| Task | Command |
|------|---------|
| Create or update the tables | `cd backend && uv run alembic upgrade head` |
| New migration after a model change | `cd backend && uv run alembic revision --autogenerate -m "what changed"` |
| Run the tests | `cd backend && uv run pytest` |
| Seed templates and the demo user | `cd backend && uv run python -m backend.seed --demo-password demo-password-local` |
| Render dispatcher (needs `RENDER_WORKER_URL`, `COMPILE_TOKEN`; point it at the real worker with `RENDER_WORKER_URL=https://latex.rayume.com`) | `cd backend && uv run python -m backend.dispatcher` |
| The whole backend in Docker (Postgres, migrations, API; `--profile render` adds the dispatcher and worker, x86-64 only) | `docker compose --profile app up -d --wait --build`, see [`backend/README.md`](../../backend/README.md#running-everything-in-docker-optional) |
| SQL shell | `docker compose exec db psql -U rayume` |
| Database logs | `docker compose logs db` |
| Stop Postgres (keeps data) | `docker compose down` |
| Stop and **delete** all data | `docker compose down -v` |

## Code

- One `APIRouter` per resource in `routers/`, included in `main.py`. HTTP bodies and jsonb shapes are in `schemas.py`, tables in `models.py`.
- Imports only go down: `main` → `routers` → services → `schemas` → `models` → `db` → `config`. The dispatcher (`python -m backend.dispatcher`) is its own process.
- A setting is a field in `config.py` and a line in `backend/.env.example`. An environment variable wins over `backend/.env`. In production they're set on each service: [`services/`](../services/README.md).
- CORS origins come from `CORS_ORIGINS` and are never `*`. "Works in Postman, fails in the app" usually means one is missing.

## Migrations

- Change `models.py`, run `uv run alembic revision --autogenerate -m "what changed"`, then **read the file**: autogenerate writes a rename as drop + add, which loses data, and misses new enum values.
- Never edit a migration that is in `main`.
- It runs on production **before** the new code does. Add first (nullable, or with a default); drop in a later PR.
- Update [`database/`](../database/README.md) in the same PR.

## Deploys

The API runs on Render as `rayume` (`https://api.rayume.com`). It builds [`backend/Dockerfile`](../../backend/Dockerfile) from `main`. After every merge that changes what goes into the image or the database (`backend/src/`, `migrations/`, `alembic.ini`, `Dockerfile`, `.dockerignore`, `pyproject.toml`, `uv.lock`), the `Deploy to Render` job in [`backend.yml`](../../.github/workflows/backend.yml) waits for `Test`, then starts the deploy through Render's API. A red build never goes live, and a merge that only touches tests, docs, `smoke.py` or the rest of the repo doesn't redeploy. Render's own auto-deploy stays **Off**: in "after CI checks pass" mode it would wait for that job, which waits for Render.

- The rest of production: frontend on Vercel (`rayume.com`), Postgres on Supabase, the LaTeX worker on the VM `openbot-vm` at `https://latex.rayume.com` (Cloudflare Tunnel to the worker's socket). The render dispatcher runs on that VM too, from [`backend/deploy/`](../../backend/deploy/compose.yaml) (setup steps in its header), and stores PDFs in the private R2 bucket `rayume-renders`. See [render-worker](render-worker.md#deploy).
- Production is checked every 30 minutes and after each deploy, signed in as a smoke account: [smoke-tests](smoke-tests.md).
- CI skips `Test` (and the frontend's `Lint and build`) when their folder is untouched. Both are required checks, and a skipped job reports success.
- Settings live in Render's environment, not in git ([services](../services/README.md)). The R2 settings are `R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `RENDER_RETENTION_DAYS`.
- **CI migrates Supabase before every deploy.** The `Deploy to Render` job runs `alembic upgrade head` with the `PRODUCTION_DATABASE_URL` secret (the same value as `DATABASE_URL` on Render), then starts Render's deploy. A failed migration stops the job, so the old version stays live. The image itself runs none, and the free plan has no pre-deploy step. Added after 2026-12-11, when a merged migration that nobody applied by hand took every sign-in down.
- **Migrations must work with the code still running**, because they run before the new version is live: add a column (nullable, or with a default) in one PR, and drop or rename the old one only in a later PR, once no deployed code reads it.
- Each deploy shows on GitHub under **Deployments → API**. The workflow needs the `RENDER_API_KEY` repo secret. Vercel's frontend deploys show as **Production** and **Preview**.
