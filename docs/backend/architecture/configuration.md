# Configuration

> Status: **draft**. Code: `Settings` in [`config.py`](../../../backend/src/backend/config.py). Template: [`backend/.env.example`](../../../backend/.env.example).

## How settings are read

`Settings` is a pydantic-settings class. Each field is read from an environment variable of the same name (case-insensitive), falling back to `backend/.env`, then to the field's default.

```
environment variable  >  backend/.env  >  default in Settings
```

A required field with no value stops the app at startup with a validation error, instead of failing at the first query.

| File | In git | Purpose |
|------|--------|---------|
| `backend/.env.example` | yes | Every setting with safe local values. Add new settings here |
| `backend/.env` | no (gitignored) | Your local copy: `cp backend/.env.example backend/.env` |

`.env` is found relative to `config.py`, so it works from any working directory. In CI and production there is no `.env`: set real environment variables instead. Anything that imports `backend.main` (including the tests) needs `DATABASE_URL`, `JWT_SECRET` and `FILE_URL_SECRET` set; the two secrets must be 32+ characters (`tests/conftest.py` sets fake ones). So does `alembic`: `migrations/env.py` reads `settings.database_url`, so setting the variable for one command (`DATABASE_URL=... uv run alembic upgrade head`) aims it at another database without editing `.env`.

## Settings

| Variable | Required | Default | Meaning |
|----------|----------|---------|---------|
| `DATABASE_URL` | yes | - | SQLAlchemy URL, `postgresql+psycopg://user:password@host:port/db`. Locally it matches the `db` service in [`compose.yaml`](../../../compose.yaml) |
| `CORS_ORIGINS` | no | `["http://localhost:3000"]` | JSON list of frontend origins allowed to call the API from a browser |
| `JWT_SECRET` | yes | - | Key that signs and verifies access tokens. 32+ characters, long and random, e.g. `python -c "import secrets; print(secrets.token_urlsafe(48))"`. No default on purpose: the app refuses to start without it, so it can never run with a known key |
| `JWT_ALGORITHM` | no | `HS256` | Signing algorithm. The decoder only accepts this one and never trusts the token's own `alg`. Must be a valid HMAC name (`HS256`, `HS384`, `HS512`) |
| `JWT_ISSUER` | no | `rayume` | `iss` claim: who issued the token. Tokens with another issuer are rejected. Change per environment so tokens don't cross |
| `JWT_AUDIENCE` | no | `rayume-api` | `aud` claim: which API the token is for. Tokens with another audience are rejected |
| `ACCESS_TOKEN_TTL_SECONDS` | no | `900` | Access token lifetime in seconds (15 min). Used for the JWT `exp` and for `expires_in` in `TokenResponse` |
| `REFRESH_TOKEN_TTL_DAYS` | no | `30` | Lifetime of a refresh token family in days. Used for `refresh_tokens.expires_at`; the cookie's `Max-Age` is this value converted to seconds |
| `GITHUB_CLIENT_ID` | no | `""` | GitHub OAuth app (`rayume-dev` locally). With it or the secret empty, `GET /auth/github` and `POST /auth/github/link` return `503 github_oauth_not_configured` ([`auth.md`](../endpoints/auth.md)) |
| `GITHUB_CLIENT_SECRET` | no | `""` | That app's secret. Real secret: only in `backend/.env`, never in `.env.example` |
| `GITHUB_REDIRECT_URI` | no | `http://localhost:8000/auth/github/callback` | Sent to GitHub as `redirect_uri`. Must match the app's registered callback exactly, so production sets its own API host here |
| `GOOGLE_CLIENT_ID` | no | `""` | Google OAuth client (type Web application). Empty means `503 google_oauth_not_configured`, like GitHub |
| `GOOGLE_CLIENT_SECRET` | no | `""` | That client's secret. Real secret: only in `backend/.env` |
| `GOOGLE_REDIRECT_URI` | no | `http://localhost:8000/auth/google/callback` | Sent to Google as `redirect_uri`. Must be listed under the client's authorized redirect URIs |
| `LINKEDIN_CLIENT_ID` | no | `""` | LinkedIn app (developer portal, with the "Sign In with LinkedIn using OpenID Connect" product). Empty means `503 linkedin_oauth_not_configured` |
| `LINKEDIN_CLIENT_SECRET` | no | `""` | That app's Primary Client Secret. Real secret: only in `backend/.env` |
| `LINKEDIN_REDIRECT_URI` | no | `http://localhost:8000/auth/linkedin/callback` | Sent to LinkedIn as `redirect_uri`. Must be listed under the app's Authorized redirect URLs, exactly |
| `FRONTEND_URL` | no | `http://localhost:3000` | Where the OAuth callback sends the browser: `{FRONTEND_URL}{redirect_to}` on success, `{FRONTEND_URL}/login?error=...` on failure. No trailing slash needed |
| `RATE_LIMITS_ENABLED` | no | `true` | Per-IP limits on login failures (10 per 15 min), registrations (5 per hour) and reset emails (5 per hour). `false` turns both off: only on a local machine, e.g. to rerun the Postman collection. Never in production |
| `CLIENT_IP_HEADER` | no | empty | The header the hosting proxy writes the visitor's IP into, read by `dependencies.client_ip` for those limits and `logs.ip`. Empty uses the direct connection (local runs). On Render: `CF-Connecting-IP`, which Render's Cloudflare edge overwrites on every request, so a client can't forge it. `X-Forwarded-For` is never read: a client can prepend anything to it. A missing or non-IP value falls back to the connection |
| `RENDER_WORKER_URL` | dispatcher; API for the live preview | `""` | Where the LaTeX worker answers: `http://127.0.0.1:8080`, `unix:/path/to/run/worker.sock` for the VM's worker, which has no network, or `https://latex.rayume.com` for the API on Render (through the Cloudflare Tunnel). The dispatcher refuses to start without it; without it the API's `POST /renders/live` answers `503 preview_unavailable` |
| `COMPILE_TOKEN` | dispatcher; API for the live preview | `""` | Bearer token the worker checks. 32+ characters, the same value as the worker's. Never committed. Without it the live preview answers `503`. Surrounding whitespace is stripped (with `RENDER_WORKER_URL` and `RESEND_API_KEY`), since a pasted newline breaks the header |
| `RENDER_TIMEOUT_SECONDS` | no | `40` | How long the dispatcher waits for one compile. Longer than the worker's own 25 s kill |
| `LIVE_PREVIEW_PER_SECOND`, `LIVE_PREVIEW_BURST` | no | `10`, `20` | Live previews one user may ask for each second, and at once. Counted in the API process's memory (one process on Render); off with `RATE_LIMITS_ENABLED=false`. Over it: `429 rate_limited` |
| `LIVE_PREVIEW_TIMEOUT_SECONDS` | no | `30` | How long the API waits for one live preview. Longer than the worker's own 25 s kill |
| `RENDER_STALE_SECONDS` | no | `300` | A render stuck in `running` this long (its dispatcher died) goes back to `queued` |
| `RENDER_POLL_SECONDS` | no | `1.0` | Longest the dispatcher waits when the queue is empty; a `NOTIFY renders` from the API wakes it sooner |
| `DISPATCHER_HEARTBEAT_URL` | no | empty | The Better Stack heartbeat "Render dispatcher": the dispatcher pings it at most once a minute while its loop runs and reaches the database. Empty sends nothing. Production: the VM's `dispatcher.env` |
| `RENDER_STORAGE_DIR` | no | `backend/storage` | Where compiled PDFs are kept (local disk) when `R2_BUCKET` is empty. Git-ignored. A relative value resolves from the working directory, so run from `backend/` |
| `R2_BUCKET` | API and dispatcher, in production | `""` | Cloudflare R2 bucket for compiled PDFs (`rayume-renders`). When set, it replaces `RENDER_STORAGE_DIR`, and the three below are required: the app refuses to start without them |
| `R2_ACCOUNT_ID` | with `R2_BUCKET` | `""` | The Cloudflare account id; the endpoint is `https://<id>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | with `R2_BUCKET` | `""` | An R2 API token limited to that one bucket, with Object Read & Write. Secret |
| `OPENROUTER_API_KEY`, `AI_MODEL` | API | `""`, `anthropic/claude-haiku-5.5` | The LLM, through OpenRouter, used by every AI call in `ai.py`. `AI_MODEL` is any OpenRouter slug with structured outputs. Key is secret |
| `TAILOR_PIPELINE` | API | `single` | Job tailoring: `single` writes the whole resume in one call (`resume_tailor.py`); `staged` plans, rewrites each entry in its own small call with worked examples, then writes the summary (`resume_staged.py`). Changes asked for in words always use `single`. Compare them with `uv run python -m backend.eval_tailor` |
| `DECISION_MODEL` | API | `liquid/d1.3-ultra` | The OpenRouter Decisions model behind the job fit score (`job_fit.py`) |
| `OPENROUTER_BASE_URL` | API | `https://openrouter.ai/api/v1` | Only changed by the e2e stack, to point at its fake upstream |
| `RESEND_API_KEY`, `EMAIL_FROM` | API | `""`, `Rayume <onboarding@resend.dev>` | Resend, for password-reset emails (`mail.py`). A sending-only key, secret. Empty prints the reset link to the console instead. `EMAIL_FROM` must be on a domain verified in Resend; `onboarding@resend.dev` only delivers to the Resend account's owner |
| `RENDER_RETENTION_DAYS` | no | `90` | Days a stored PDF is kept. Must match the bucket's lifecycle rule. An `ok` render older than this minus one day reads as expired, see [`renders.md`](../endpoints/renders.md#expired-files) |
| `FILE_URL_SECRET` | yes | - | HMAC key for signed render URLs. 32+ characters, separate from `JWT_SECRET`. The app refuses to start without it |
| `FILE_URL_TTL_SECONDS` | no | `300` | How long a signed render URL stays valid |
| `API_PUBLIC_URL` | no | `http://localhost:8000` | Public base URL of the API, for the absolute signed URLs in responses |
| `RENDER_QUEUE_LIMIT_PER_USER` | no | `10` | Renders one user may have `queued` at once. A `POST .../renders/{kind}` for new input beyond that returns `429 render_queue_full`; identical input never counts. See [`renders.md`](../endpoints/renders.md) |

### Where each process gets its settings in production

| Process | Where it runs | Settings come from |
|---------|---------------|--------------------|
| API | Render, service `rayume-api` | Environment variables on the service. There is no `.env`. For the live preview: `RENDER_WORKER_URL=https://latex.rayume.com` and the worker's `COMPILE_TOKEN` |
| Dispatcher | `openbot-vm`, container | `backend/deploy/dispatcher.env` (the app settings) and `backend/deploy/.env` (compose only: where the worker's socket is). Both are git-ignored. `RENDER_WORKER_URL` is set in `compose.yaml` |
| LaTeX worker | `openbot-vm`, container | `latex-worker.env` |

The dispatcher still needs `JWT_SECRET` and `FILE_URL_SECRET` because `Settings` requires them. It never uses them, so they hold random values.

`RENDER_API_KEY` is not a setting. It is a GitHub secret for the deploy job in `.github/workflows/backend.yml`, and the API never reads it: a Render account-wide key should not sit in the service's environment.

Never commit real secrets. The password in `compose.yaml` and `.env.example` is for the local database only.

## CORS

A browser blocks a page on one **origin** (scheme + host + port) from reading responses from another, unless the server allows it. `localhost:3000` (Next.js) and `localhost:8000` (the API) are different origins, so every browser call to the API goes through `CORSMiddleware` in `main.py`.

```mermaid
sequenceDiagram
  participant B as Browser on :3000
  participant A as API on :8000
  B->>A: OPTIONS /me (preflight: may origin :3000 call this?)
  A-->>B: Access-Control-Allow-Origin: http://localhost:3000
  B->>A: GET /me
  A-->>B: response, readable by the page
```

| Setting | Value | Why |
|---------|-------|-----|
| `allow_origins` | `settings.cors_origins` | Production sets its own frontend URL without a code change |
| `allow_credentials` | `True` | The refresh token is a cookie ([`auth.md`](../endpoints/auth.md)); the frontend sends it with `fetch(url, { credentials: "include" })` |
| `allow_methods`, `allow_headers` | `*` | Needed for `Authorization: Bearer` and JSON bodies |

Gotchas:

- `http://localhost:3000` and `http://127.0.0.1:3000` are different origins. Use `localhost`, or list both.
- Never use `["*"]` as origins: browsers reject it together with credentials, and it would let any site call the API as the user.
- CORS is enforced by browsers only. curl and Postman ignore it, so "works in Postman, fails in the app" usually means a missing origin.
