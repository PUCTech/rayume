# Local testing

How to run Rayume on your machine and test the API with this collection. Commands start from the repo root unless a step says otherwise. More detail: `backend/README.md`, `docs/backend/rules.md`.

## Ports

| What | Where |
|------|-------|
| Postgres | `localhost:5432` (user, password and database: `rayume`) |
| API (FastAPI) | `http://localhost:8000`, interactive docs at `/docs` |
| Frontend (Next.js) | `http://localhost:3000` |

## First time only

```bash
brew install uv colima docker docker-compose tectonic   # Docker Desktop works instead of Colima
cp backend/.env.example backend/.env                     # the defaults match the local database
cd backend && uv sync && cd ..
cd frontend && npm ci && cp .env.example .env.local && cd ..
```

Tectonic is only for the editor's live preview (`/api/render` compiles on your machine, in `next dev` only).

## Run it (three terminals)

**1. Database**

```bash
colima start                    # Colima only, once after each reboot
docker compose up -d --wait     # returns when Postgres is healthy
```

First run, and after every `git pull` that brings a new migration, create or update the tables, then seed the data, from `backend/`:

```bash
uv run alembic upgrade head                                          # creates or updates the tables
uv run python -m backend.seed                                        # templates and the demo user's resume
uv run python -m backend.seed --demo-password demo-password-local    # lets Postman sign in as the demo user
```

**2. Backend**

```bash
cd backend
uv run fastapi dev src/backend/main.py
```

Check: `http://localhost:8000/health` answers `{"ok": true}`. The server reloads when a `.py` file changes, but not when `.env` changes: restart it (or save any `.py` file) after editing `.env`.

**3. Frontend**

```bash
cd frontend
npm run dev
```

Open `http://localhost:3000`. Signed-in pages are still a localStorage demo; they don't call the API yet.

## Settings for local testing (`backend/.env`)

| Setting | Local value | Why |
|---------|-------------|-----|
| `RATE_LIMITS_ENABLED` | `false` | Every collection run registers a new user, and registration is limited to 5 an hour per IP. Never `false` in production |
| `DATABASE_URL` | the default | Points at the Docker Postgres |
| `JWT_SECRET`, `FILE_URL_SECRET` | any 32+ characters | Required; the API won't start without them. The example's placeholders work locally; make real ones with `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |

## The Postman collection

Use the **local** environment. The requests are in `postman/collections/Rayume API/`.

- **Auth:** Register makes a fresh user each run and saves its tokens. Login, Refresh and Logout reuse them. Logout clears both tokens.
- **Templates:** public, no token.
- **Renders:** these use `demoresume001`, which belongs to the seeded demo user, so the folder signs in as that user by itself. It needs the `--demo-password` seed above; if it isn't there, the request fails with a message saying so.
- **Download render** is skipped until a render is `ok`. That needs the render dispatcher running (below).
- Private requests get `Bearer {{accessToken}}` from the collection, which refreshes the token when it has under a minute left.

### From the terminal (Postman CLI)

Install once (it lands in `/usr/local/bin` or `~/.local/bin`, no sudo):

```bash
curl -o- "https://dl-cli.pstmn.io/install/unix.sh" | sh
```

Run the whole collection against your local API:

```bash
postman collection run "postman/collections/Rayume API" -e postman/environments/local.environment.yaml
```

Run one request with its folder's auth and scripts:

```bash
postman collection run "postman/collections/Rayume API/Renders/Get render.request.yaml" \
  -e postman/environments/local.environment.yaml
```

The CLI labels every script-side request (the auto-refresh, the demo sign-in) `[errored] Could not read response data` even when it worked; look at the real request's status instead.

## Tests

```bash
cd backend && uv run pytest -q        # needs the database running with the tables created
cd frontend && npm test               # Vitest, no database or browser needed
```

The LaTeX worker's tests (`latex-worker/tests`) mostly need Linux (bubblewrap, AppArmor) and run in CI. On a Mac only the unit tests run:

```bash
cd latex-worker && uvx --with pytest pytest -q tests
```

## Stored renders (optional)

`POST /resumes/{id}/renders/pdf` only queues a render. The dispatcher compiles queued renders by calling the LaTeX worker, from `backend/`:

```bash
uv run python -m backend.dispatcher   # needs RENDER_WORKER_URL and COMPILE_TOKEN in backend/.env
```

The worker is a Linux container (`latex-worker/`, see `docs/backend/architecture/render-worker.md`), so on a Mac renders stay `queued` unless a worker is running somewhere you can reach.

## Reset the database

A database made with the old `create_all` command, or one that fell behind, can fail with `500` and `UndefinedColumn` in the API log. Run `uv run alembic upgrade head` first; if that doesn't fix it, recreate the database:

```bash
docker compose down -v && docker compose up -d --wait   # deletes all local data
```

Then run the table, seed and `--demo-password` commands from step 1 again.

## When something fails

| You see | Cause | Fix |
|---------|-------|-----|
| `401 invalid_token` | No token, an expired one, or a token for a user that's gone | Run Auth → Register (or Login); for Renders, run the `--demo-password` seed |
| `429 rate_limited` | The per-IP limits | `RATE_LIMITS_ENABLED=false` in `backend/.env`, then restart the API |
| `404 resume_not_found` on Renders | The request used a non-demo user's token | Let the Renders folder sign in (don't paste a token by hand) |
| `500`, `UndefinedColumn` in the log | Stale tables | `uv run alembic upgrade head`, else reset the database |
| The API won't start | Missing `JWT_SECRET` or `FILE_URL_SECRET` | Copy them from `backend/.env.example` |
