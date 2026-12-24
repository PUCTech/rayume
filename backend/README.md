# Rayume backend

The API behind Rayume: **FastAPI** for HTTP, **SQLAlchemy** as the ORM (Python classes that map to database tables), and **PostgreSQL** as the database, which runs locally in Docker so everyone gets the exact same setup.

> More depth: [`docs/backend/`](../docs/backend/README.md) covers the stack, the [API contract](../docs/backend/api.md) and the [architecture](../docs/backend/README.md). The tables are specified in [`docs/database/`](../docs/database/README.md).

> **Windows users:** run everything in **PowerShell** (Windows Terminal opens it by default). Almost every command below works the same there. Where Windows is different, there's a separate **Windows** block or note.

---

## 1. Install the tools (once per machine)

You need two things:

| Tool | Why | macOS | Windows (PowerShell) |
|------|-----|-------|----------------------|
| [uv](https://docs.astral.sh/uv/) | Installs the right Python (3.14), creates the virtualenv and installs dependencies. You don't need to install Python yourself. | `brew install uv` | `winget install --id=astral-sh.uv -e` |
| A Docker engine | Runs Postgres in a container | `brew install colima docker docker-compose` (or use Docker Desktop if you already have it) | `winget install -e --id Docker.DockerDesktop` |

On macOS we use [Colima](https://github.com/abiosoft/colima) instead of Docker Desktop. It's a free, lightweight engine, and the normal `docker` commands work with it.

On Windows, Docker Desktop runs on top of WSL2. The installer turns WSL2 on for you if it isn't already, and may ask you to restart. After installing, **open a new PowerShell window**, so it can find the new `uv` and `docker` commands.

On Linux, install Docker Engine with your package manager, and uv with `curl -LsSf https://astral.sh/uv/install.sh | sh`. Then open a new terminal (or run `source ~/.local/bin/env`) so it finds `uv`.

Check that everything is there:

```bash
uv --version
docker --version
docker compose version
```

## 2. Set up the project (once per clone)

From the **repo root** (the `rayume/` folder):

```bash
# 1. Create your local config file from the template
cp backend/.env.example backend/.env

# 2. Install Python and all dependencies into backend/.venv
cd backend
uv sync

# 3. Generate a secret for signing tokens, and paste it after JWT_SECRET= in backend/.env
uv run python -c "import secrets; print(secrets.token_urlsafe(48))"
```

These work as they are in PowerShell too: `cp` is a built-in shortcut for `Copy-Item` there, and forward slashes in paths are fine.

`backend/.env` holds your local settings and is git-ignored, so it never gets committed. The defaults already match the database from step 3. `JWT_SECRET` and `FILE_URL_SECRET` come with placeholders so the API starts right away. Replace them with your own values (step 3 above prints one) before you deploy or share anything signed with them.

| Variable | What it is |
|----------|------------|
| `DATABASE_URL` | Where to find Postgres. The default points at the Docker container on `localhost:5432` (user, password and database are all `rayume`). |
| `JWT_SECRET` | The key that signs login tokens. At least 32 characters, different for everyone, never committed. |
| `FILE_URL_SECRET` | The key that signs render download links (`/files/{token}`). At least 32 characters, different from `JWT_SECRET`, never committed. |
| `CORS_ORIGINS` | Which frontend URLs may call the API from a browser. The default is the Next.js dev server, `http://localhost:3000`. |

## 3. Start the database

From the **repo root**:

```bash
colima start               # only with Colima, once after each reboot
docker compose up -d --wait
```

**Windows:** skip `colima start`. Instead, open **Docker Desktop** from the Start menu and wait until it says the engine is running. Then run `docker compose up -d --wait`.

- `-d` runs Postgres in the background, so you get your terminal back.
- `--wait` returns only once Postgres is actually ready to accept connections.

Check that it's running:

```bash
docker compose ps          # STATUS should say "Up ... (healthy)"
```

Your data lives in a Docker volume, so it **survives** `docker compose down` and reboots. Only `docker compose down -v` deletes it.

## 4. Create the tables

The tables are created by **Alembic migrations**, the versioned scripts in [`backend/migrations/versions/`](migrations/versions/). From `backend/`:

```bash
uv run alembic upgrade head
```

It's safe to run more than once: it only applies the migrations your database doesn't have yet, and records the last one in a table called `alembic_version`. Run it again after every `git pull` that brings a new file in `migrations/versions/`.

> `alembic` runs against whatever `DATABASE_URL` points at (see [Using the shared Supabase database](#using-the-shared-supabase-database-optional)). Check that `backend/.env` points at the Docker database before you run it.

If your local database was created with the old `create_all` command, reset it: `docker compose down -v`, then steps 3 and 4 again. (`uv run alembic stamp head` would also work, but it doesn't check anything: a database made before a later model change silently keeps the old shape. If you stamp, run `uv run alembic check` right after; if it lists operations, reset.)

To check it worked, open a SQL shell from the repo root and list the tables:

```bash
docker compose exec db psql -U rayume
```

```sql
\dt      -- should list the 8 tables (users, experiences, resumes, ...) plus alembic_version
\q       -- quit
```

Then fill the `templates` table with the gallery from the frontend (the six LaTeX templates in `frontend/resumes/`). From `backend/`:

```bash
uv run python -m backend.seed
```

This is also safe to run again: it updates the templates that already exist instead of duplicating them. It also adds a fake demo user with one resume and three made-up job postings (`demojob00001` to `demojob00003`) for the Postman requests; a deleted demo job comes back on the next run. The demo user goes only into a local database (host `localhost`, `127.0.0.1`, `::1` or Compose's `db`): against Supabase the seed loads the templates and skips it, and `--demo-password` and `--demo-token` refuse to run. The other tables stay empty until the app writes to them.

## 5. Run the API

From `backend/`:

```bash
uv run fastapi dev src/backend/main.py
```

The API runs on **http://localhost:8000** and restarts by itself every time you save a file.

Open these in your browser:

- <http://localhost:8000/health> should show `{"ok": true}`.
- <http://localhost:8000/templates> should list the 6 templates from step 4. Try `?q=modern` or `?tag=overleaf&tag=one-column`, or open one with <http://localhost:8000/templates/jake>.
- <http://localhost:8000/docs> is interactive API documentation that FastAPI generates for you. You can call every route from there.

Stop the server with `Ctrl+C`.

## 6. Run the tests

From `backend/`:

```bash
uv run pytest
```

You need `backend/.env` (step 2) and the database running (step 3), with the tables created (step 4). The template tests insert their own rows inside a transaction and roll it back at the end, so they never change your data and don't need the seed.

---

## Changing the database (migrations)

`models.py` describes the tables; Alembic turns a change to it into a migration, a small script that alters the real database. The rule: **a change to a model and its migration go in the same commit**, and the same PR updates [`docs/database/README.md`](../docs/database/README.md).

1. Edit `src/backend/models.py`.
2. Generate the migration, from `backend/`, against your **local** database (which must be up to date: `uv run alembic upgrade head`):

   ```bash
   uv run alembic revision --autogenerate -m "add phone to users"
   ```

3. **Read the new file** in `migrations/versions/`. Autogenerate is a draft: it compares the models with the database and writes what it finds, and it can't see everything (below).
4. Apply it, then check that models and database agree:

   ```bash
   uv run alembic upgrade head
   uv run alembic check          # prints "No new upgrade operations detected."
   ```

5. Try the way back once (`uv run alembic downgrade -1`, then `upgrade head` again), and commit the model and the migration together.

| Command | What it does |
|---------|--------------|
| `uv run alembic current` | The revision the database is at (`(head)` means up to date) |
| `uv run alembic history` | Every migration, newest first |
| `uv run alembic upgrade head` | Apply every pending migration |
| `uv run alembic downgrade -1` | Undo the last one |
| `uv run alembic upgrade head --sql` | Print the SQL instead of running it, to read it first |
| `uv run alembic stamp head` | Mark the database as up to date **without** running anything |

What autogenerate does **not** notice, so you write it by hand:

- **Renames.** Renaming a column or table looks like a drop plus an add, which deletes the data. Replace both with `op.alter_column(..., new_column_name=...)` or `op.rename_table(...)`.
- **New values in an existing enum.** Adding `"preview"` to a Python `StrEnum` needs `op.execute("ALTER TYPE render_kind ADD VALUE 'x'")`; the new value can't be used in the same transaction, so don't insert rows with it in the same migration.
- **Data changes.** Filling or converting existing rows is `op.execute(...)` in the migration, never in a model.
- **A new enum's `downgrade`.** `drop_table` leaves the Postgres enum type behind, so drop it explicitly, as the initial migration does.

Rules for a team on one repo:

- **Never edit a migration that is already in `main`.** Write a new one.
- **Two heads.** If two branches each add a migration, `alembic upgrade head` fails with "Multiple head revisions". Rebase on `main` and regenerate yours, or join them with `uv run alembic merge heads -m "merge"`.
- **Always `git pull` before generating**, so your migration builds on the latest one.
- Index expressions (`lower(username)`) are written with `text(...)` in the model, as in [`models.py`](src/backend/models.py); look at the generated line to confirm it kept them.

---

## Using the shared Supabase database (optional)

The team also has a Postgres on Supabase. You don't need it to develop: the Docker database is enough. To point your backend at it, ask for an invite to the Supabase organization and for the database password (in a private message, never in git or an issue), then in `backend/.env` comment out the Docker `DATABASE_URL` and use the Supabase one from the commented line in `.env.example`. Copy the host from **Connect → Session pooler** in the dashboard.

- The password goes in the URL, so special characters must be URL-encoded (`@` becomes `%40`), without the `[ ]` the dashboard shows around it.
- Run `uv run pytest` against the **Docker** database only. Switch the line back first.
- `alembic` reads the same `DATABASE_URL`, so **with the Supabase line active, `upgrade`, `downgrade` and `stamp` change the shared database.** Don't run them there: CI applies each migration to Supabase when it merges, right before the deploy (the `Deploy to Render` job in `.github/workflows/backend.yml`). To point a single command at another database without editing `.env`, set the variable for that command: `DATABASE_URL=postgresql+psycopg://rayume:rayume@localhost:5432/rayume uv run alembic upgrade head` (an environment variable beats `.env`).
- Generate migrations against your **Docker** database, never against Supabase.
- Every table in `public` needs row-level security on Supabase, or its REST API serves the table to anyone with the public key. An event trigger there (`rls_auto_enable`) turns it on for each new table, so migrations don't need to. The backend owns the tables, so RLS doesn't apply to it. Dropping and recreating tables keeps the trigger, but a new Supabase project won't have it. To check with `select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;` (no rows means every table is covered).
- `uv run alembic current` and `uv run alembic check` only read, so they're safe on Supabase. No `alembic_version` table there yet means its tables came from the old `create_all`. `alembic check` can't compare those (it always answers "Target database is not up to date"), so one person adopts it, after agreeing with the team: `uv run alembic stamp head`, then `uv run alembic check`. "No new upgrade operations detected" means it's done. If the check lists operations, undo with `uv run alembic stamp base` and fix the schema first. If the database is empty, run `uv run alembic upgrade head` instead.

---

## Daily routine

Once everything is set up, starting work is just:

```bash
colima start                                          # Colima only, after a reboot
docker compose up -d --wait                           # from the repo root
cd backend && uv run fastapi dev src/backend/main.py
```

**Windows (PowerShell):** open Docker Desktop first, then:

```powershell
docker compose up -d --wait                           # from the repo root
cd backend
uv run fastapi dev src/backend/main.py
```

`cd` gets its own line because the older Windows PowerShell 5.1 that comes with Windows doesn't understand `&&`.

After pulling new changes, run `uv sync` in case someone added a dependency.

## Running everything in Docker (optional)

Instead of `uv`, Compose can run the backend too. It still needs `backend/.env` (step 2), and stop your own `fastapi dev` first, since both use port 8000. From the repo root:

```bash
docker compose --profile app up -d --wait --build    # Postgres, migrations, the API on :8000
docker compose exec api python -m backend.seed       # once: the template gallery and the demo user
docker compose logs -f api                           # follow the API's log
docker compose --profile app down                    # stop (add -v to delete the data)
```

- The containers read `backend/.env` but use their own `DATABASE_URL` (the `db` service), `COMPILE_TOKEN` and storage volume, so nothing in your `.env` needs to change.
- `backend/src/` is mounted, so a save reloads the API like `fastapi dev` does. A new dependency needs `--build`.
- The `migrate` service runs `alembic upgrade head` on every `up`, so a database made with the old `create_all` makes it fail with `relation ... already exists`. Reset it first (step 4).
- Commands go through the container: `docker compose exec api alembic current`, `docker compose exec api python -m backend.seed --demo-password demo-password-local`. Run the tests with `uv` as usual.

**Renders.** `--profile render` adds the dispatcher and the LaTeX worker (the sandbox from [`latex-worker/`](../latex-worker/), on an internal network with no way out). It only compiles on **x86-64** machines: on Apple silicon the image runs emulated, and emulation can't create the user namespaces the jail needs, so every render fails. On a host with AppArmor (Linux, Colima), load the worker's profile first, once per boot:

```bash
sudo apparmor_parser -r -W latex-worker/apparmor/latex-worker                       # Linux
colima ssh -- sudo apparmor_parser -r -W "$PWD/latex-worker/apparmor/latex-worker"   # Colima
docker compose --profile app --profile render up -d --wait --build
```

The first build downloads Tectonic's fonts and takes a few minutes.

## Common tasks

| Task | Command | Run from |
|------|---------|----------|
| Install or refresh dependencies | `uv sync` | `backend/` |
| Add a dependency | `uv add <package>` (it updates `pyproject.toml` and `uv.lock`, so commit both) | `backend/` |
| Add a dev-only dependency | `uv add --dev <package>` | `backend/` |
| SQL shell | `docker compose exec db psql -U rayume` | repo root |
| Database logs | `docker compose logs db` | repo root |
| Stop Postgres (keeps your data) | `docker compose down` | repo root |
| Apply pending migrations | `uv run alembic upgrade head` | `backend/` |
| Create a migration after changing `models.py` | `uv run alembic revision --autogenerate -m "what changed"` (see [Changing the database](#changing-the-database-migrations)) | `backend/` |
| Reset the database (**deletes all data**) | `docker compose down -v`, then steps 3 and 4 again | repo root |
| Reload the templates after changing a `.tex` file | `uv run python -m backend.seed` | `backend/` |
| Compile queued renders (its own process, needs the LaTeX worker running) | `uv run python -m backend.dispatcher` | `backend/` |

## Troubleshooting

**`Cannot connect to the Docker daemon`** (on Windows: `error during connect` or `open //./pipe/docker_engine`)
The engine isn't running. With Colima, run `colima start`. With Docker Desktop, open the app and wait until it says the engine is running.

**`port 5432 is already allocated` / `address already in use`**
Another Postgres is already running on your machine.
- macOS: probably one installed with Homebrew. Stop it with `brew services stop postgresql` (or whichever version you have).
- Windows: probably one installed with the EDB installer, running as a Windows service. Find its name with `Get-Service *postgres*`, then stop it from a PowerShell opened **as Administrator** with `Stop-Service <name>` (for example `Stop-Service postgresql-x64-17`).

Then run `docker compose up -d --wait` again.

**Windows: `uv` or `docker` is not recognized**
The terminal was opened before you installed them. Close it and open a new PowerShell window.

**Windows: `running scripts is disabled on this system`**
This happens if you try to activate the virtualenv by hand. You don't need to: `uv run` uses it automatically.

**`ValidationError ... database_url Field required`**
`backend/.env` is missing. Go back to step 2 and run `cp backend/.env.example backend/.env`.

**`connection refused` on port 5432**
The database isn't running. Start it (step 3) and check `docker compose ps`.

**`relation "users" does not exist`**
The tables haven't been created yet. Run step 4 (`uv run alembic upgrade head`).

**`relation "users" already exists` when running `alembic upgrade head`**
The tables were made with the old `create_all`, so Alembic doesn't know they're there. Reset your local database (`docker compose down -v`, then steps 3 and 4). Or `uv run alembic stamp head` followed by `uv run alembic check`, and reset if the check lists anything.

**`Multiple head revisions are present`**
Two migrations follow the same parent, usually from two branches. See [Changing the database](#changing-the-database-migrations).

**`ValueError: invalid interpolation syntax` from alembic**
The URL has a `%` (a URL-encoded password). `migrations/env.py` already escapes it; if you see this, the escape was removed.

**The browser shows a CORS error when the frontend calls the API**
The frontend's URL has to be listed in `CORS_ORIGINS` in your `.env`. Restart the API after you change `.env`.
