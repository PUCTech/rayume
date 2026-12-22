# Backend architecture

> Status: **draft**. Describes the code in [`backend/src/backend/`](../../../backend/src/backend/) as it is; update it in the PR that changes it.

## Contents

| Doc | What it answers |
|-----|-----------------|
| [`data-layer.md`](data-layer.md) | `db.py`, `models.py`, `schemas.py`: how data gets from Postgres to JSON, and why "schema" means two things |
| [`configuration.md`](configuration.md) | Settings, `.env`, environment variables, CORS |
| [`render-worker.md`](render-worker.md) | How LaTeX is compiled in production: the compile sandbox, its isolation, keeping it fast |
| [`smoke-tests.md`](smoke-tests.md) | What checks production after each deploy and every 30 minutes, as which account, and who hears about a failure |

## Production

```mermaid
flowchart LR
  user[Browser] --> fe[Frontend, Vercel<br/>rayume.com]
  fe --> api[API, Render<br/>api.rayume.com]
  api --> db[(Postgres, Supabase)]
  api --> r2[(R2 bucket<br/>rayume-renders)]
  subgraph vm[VM openbot-vm]
    disp[Render dispatcher]
    worker[LaTeX worker<br/>no network]
    disp -- socket file --> worker
  end
  disp --> db
  disp --> r2
  tunnel[Cloudflare Tunnel<br/>latex.rayume.com] -- socket file --> worker
```

The API only queues renders and serves signed `/files/{token}` URLs. The dispatcher claims queued rows, compiles through the worker's socket and writes PDFs to R2. The worker is also reachable at `https://latex.rayume.com` through the tunnel. The live preview is `POST /renders/live` in the API, which passes the LaTeX to the worker.

## Code layout

```
backend/
├── pyproject.toml        dependencies, managed with uv
├── alembic.ini           Alembic settings (the database URL comes from settings, not from here)
├── migrations/           Alembic: env.py and versions/ (one file per schema change)
├── .env.example          every setting, with local defaults (committed)
├── .env                  your copy (gitignored)
├── src/backend/
│   ├── main.py           the FastAPI app, middleware, /health, include_router
│   ├── routers/          one APIRouter per resource: auth, users, templates, renders, files
│   ├── dependencies.py   route dependencies: get_current_user (bearer token), CurrentUser
│   ├── config.py         Settings, read from the environment and backend/.env (configuration.md)
│   ├── security.py       argon2 password hashes, access token encode/decode
│   ├── auth_session.py   signed-in devices: start a session, refresh it, end it, set the cookie
│   ├── rate_limits.py    tries per key and window: sign-in, codes, the FAQ
│   ├── cleanup.py        deletes what's past its time; the dispatcher runs it daily
│   ├── signing.py        HMAC-signed render URLs: make and verify the token (GET /files/{token})
│   ├── storage.py        where compiled PDFs live: the RenderStorage interface, with an R2 backend (when `R2_BUCKET` is set) and a local-disk one
│   ├── latex.py          LaTeX text for the templates: tex_escape and the resume body builder
│   ├── compile_client.py HTTP client for the LaTeX worker (render-worker.md)
│   ├── dispatcher.py     the render queue worker, a separate process: claims queued renders, compiles, stores
│   ├── db.py             engine, declarative Base, get_db
│   ├── models.py         SQLAlchemy models: one class per table
│   ├── schemas.py        Pydantic models: shapes of jsonb columns and HTTP bodies
│   └── seed.py           loads the template gallery, the demo user, resume and jobs
└── tests/                pytest
```

Imports only go downwards, so there are no cycles:

```mermaid
flowchart TD
  main[main.py] --> routers[routers/*.py]
  routers --> schemas[schemas.py]
  routers --> models[models.py]
  routers --> db[db.py]
  routers --> services[dependencies, security, auth_session, signing, storage]
  services --> models
  services --> schemas
  main --> config[config.py]
  schemas --> models
  models --> db
  db --> config
  dispatcher[dispatcher.py] --> latex[latex.py]
  dispatcher --> services
  dispatcher --> models
  latex --> schemas
```

`dispatcher.py` is not imported by the app: it runs on its own (`uv run python -m backend.dispatcher`).

Routes live in one `APIRouter` per resource under `routers/`, mirroring the files in [`../endpoints/`](../endpoints/README.md): `endpoints/templates.md` is `routers/templates.py`. `main.py` only creates the app, adds middleware and includes each router.

**Add a resource:** create `routers/<resource>.py` with `router = APIRouter(prefix="/<resource>", tags=["<resource>"])`, write its routes with `@router.get(...)` (paths relative to the prefix), then add `app.include_router(<resource>.router)` in `main.py`. Its request and response bodies go in `schemas.py`.

## One request, end to end

```mermaid
sequenceDiagram
  participant B as Browser (:3000)
  participant M as CORS middleware
  participant R as Route function
  participant S as Session (get_db)
  participant P as Postgres

  B->>M: GET /templates
  M->>R: origin allowed
  R->>S: Depends(get_db) opens a session
  R->>P: select(Template) ...
  P-->>R: rows as Template objects
  R-->>B: response_model turns them into JSON
  S->>S: session closed after the response
```
