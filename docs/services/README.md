# Outside services

> Status: **current**. Every service Rayume runs on or calls, what it's for, and where its settings and secrets live. Add a row in the same PR that starts using a service; remove it in the PR that stops. Product context: [`../PROJECT.md`](../PROJECT.md).

Shared logins and the team inbox are `rayume.app@gmail.com` unless a row says otherwise. Secrets are never written here: only where they're kept.

## Hosting and data

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **Vercel** | The site (`rayume.com`, `www.rayume.com`), and preview deploys for PRs that change it. [`frontend/vercel.json`](../../frontend/vercel.json) keeps under the Hobby plan's daily deployment limit (100 in five hours on 2026-12-13, 40 of them Dependabot's): no deploys at all for `dependabot/**` branches (CI's Lint and build still builds them), and an `ignoreCommand` ([`frontend/vercel-ignore.sh`](../../frontend/vercel-ignore.sh)) that skips a build when nothing under `frontend/` that ships changed since the branch's last deploy (`VERCEL_GIT_PREVIOUS_SHA`), or, on a branch's first deploy, since `main` (`e2e/`, `*.test.ts(x)`, `*.md` and the Playwright configs don't count), so a backend-, docs-, CI- or tests-only PR gets no preview. Unsure (the fetch of `main` fails, a commit outside the shallow clone): it builds. Speed Insights (`@vercel/speed-insights`, `<SpeedInsights />` in `app/[lang]/layout.tsx`) reports real users' Web Vitals; it needs Speed Insights turned on in the project's dashboard | Project `rayume`, Git integration on `PUCTech/rayume` | `NEXT_PUBLIC_API_URL` in the project's env vars. Each production deploy calls back into GitHub (`vercel-deployments.yml`) |
| **Render** | The API `rayume` (`api.rayume.com`, Docker, Oregon, next to the Supabase database in AWS `us-west-2`, so a query is ~1 ms instead of ~70 ms from Virginia; free plan: sleeps after 15 idle minutes) | Service `srv-dcfm4vs0916s73bhshng`, auto-deploy **off**: `backend.yml` deploys it, only when a merge changes what goes into the image or the database (`backend/src/`, `migrations/`, `alembic.ini`, `Dockerfile`, `.dockerignore`, `pyproject.toml`, `uv.lock`); tests, docs and `smoke.py` don't redeploy, and the GHCR image for the VM follows the same rule | App settings in the service's environment ([configuration](../backend/architecture/configuration.md)); repo secret `RENDER_API_KEY` |
| **Supabase** | Production Postgres | One project; the API connects through the session pooler | `DATABASE_URL` on Render and in the VM's `dispatcher.env`; repo secret `PRODUCTION_DATABASE_URL` (migrations in `backend.yml`) |
| **The VM `openbot-vm`** | The LaTeX worker and the render dispatcher, kept in step with `main` by `latex-worker/deploy/update.sh` from cron ([render-worker](../backend/architecture/render-worker.md#deploy)); and the shared dev stack (Postgres, worker, dispatcher) in `~/rayume-dev` ([dev stack](../backend/architecture/render-worker.md#dev-stack)) | Hosted on **Azure** (a Linux VM). SSH as `raul` through Cloudflare Access ([root access to-do](../todo/security-vm-root-access.md)) | `latex-worker.env`, `backend/deploy/dispatcher.env`, a GHCR read token; for dev, `~/rayume-dev/dev.env` and `latex-worker.env` (their own token and Postgres password) |
| **Cloudflare** | The registrar of `rayume.com`, and its DNS; the Tunnel that serves `latex.rayume.com` from the VM's socket and the dev database as `db-dev.rayume.com`; Access in front of the VM's SSH and of `db-dev` (policy `Team`); Email Routing; **R2** bucket `rayume-renders` for stored PDFs (private, 90-day expiry), and `rayume-renders-dev` for the dev stack's | The `rayume.com` zone and the account it sits in | `R2_*` settings on Render and the dispatcher (a token for that one bucket); the dev bucket's own token (`rayume-dev-token`) in `~/rayume-dev/dev.env` and developers' `backend/.env` |
| **GitHub Container Registry** | Images `ghcr.io/puctech/rayume-backend` (the dispatcher) and `ghcr.io/puctech/rayume-latex-worker` | `PUCTech` org packages, pushed by `backend.yml` and `latex-worker.yml` | The workflows' own token to push; a read token on the VM to pull |

## Services the app calls

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **OpenRouter** (plain `httpx`, OpenAI-compatible API) | Every AI call: CV import, refine, tailoring, job keywords ([`ai.py`](../../backend/src/backend/ai.py)). The model is `AI_MODEL` (default `anthropic/claude-haiku-5.5`); any slug with structured outputs works. The job fit score uses the Decisions API (`/decisions`) with `DECISION_MODEL` (default `liquid/d1.3-ultra`, about $0.00004 a job) | Prepaid credits on an OpenRouter account; the key is made there | `OPENROUTER_API_KEY`, `AI_MODEL`, `DECISION_MODEL` on Render (the last two optional) |
| **Resend** | Password-reset and email-verification emails from `no-reply@mail.rayume.com` ([`mail.py`](../../backend/src/backend/mail.py)); click and open tracking off | Domain `mail.rayume.com` verified there. To give your Claude Code access (sent emails, delivery status, domains): `claude mcp add --scope user --transport http resend https://mcp.resend.com/mcp`, then `/mcp` → resend → Authenticate (your own Resend login, OAuth) | `RESEND_API_KEY` (sending only), `EMAIL_FROM` on Render |
| **GitHub OAuth** | "Continue with GitHub" | An OAuth app (`rayume-dev` for local) | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` |
| **Google OAuth** | "Continue with Google" | A web client in Google Cloud console → APIs & Services → Credentials; branding verification still open | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` |
| **LinkedIn** | "Continue with LinkedIn" (OpenID Connect) | An app on linkedin.com/developers with Sign In with LinkedIn | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI` |

## Email

| Service | What we use it for | Where it's set up |
|---------|-------------------|-------------------|
| **Cloudflare Email Routing** | Forwards `no-reply@mail.rayume.com`, `dmarc@`, `privacy@` and `hello@rayume.com` to the team inbox ([PROJECT](../PROJECT.md)) | The `rayume.com` and `mail.rayume.com` zones |
| **Gmail** | The team inbox `rayume.app@gmail.com`, where every address above lands | Google account |

## Development, CI and monitoring

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **GitHub** | The repo `PUCTech/rayume`, Actions (CI, deploys, production checks; free on a public repo), Releases (the extension's zip), Dependabot, CodeQL, secret scanning with push protection ([security](../security/README.md#5-dependencies-and-scanning)) | Org `PUCTech` | Repo secrets: `RENDER_API_KEY`, `PRODUCTION_DATABASE_URL`, `LATEX_WORKER_TOKEN`, `SMOKE_EMAIL`, `SMOKE_PASSWORD`, `HEARTBEAT_URL`, `BETTERSTACK_API_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` |
| **Better Stack** | Uptime monitors every 3 minutes on the site, the API and the worker (whose `/health` reports a real compile), emailing on an incident; the heartbeat "Render dispatcher", pinged by the dispatcher on the VM; the status page `status.rayume.com` (Website, API, PDF rendering, PDF export; response-time charts on the monitors); the log source `rayume-dispatcher` (HTTP, 3-day logs, 30-day metrics `render_ms` and `outcome`), one line per finished render with no ids or content, charted on the dashboard "Rayume renders"; its MCP server, which the incident reports read ([smoke tests](../backend/architecture/smoke-tests.md#uptime-monitoring-and-the-status-page)) | Free plan, on Raul's account; `status` CNAME in Cloudflare. To give your Claude Code access: `claude mcp add --transport http betterstack https://mcp.betterstack.com`, then `/mcp` → betterstack → Authenticate (your own Better Stack login, kept on your machine) | Repo secret `BETTERSTACK_API_TOKEN` (a global API token); repo variable `INCIDENT_STATUS_PAGE`; the heartbeat's URL as `DISPATCHER_HEARTBEAT_URL` and the log source's host and token as `RENDER_LOGS_URL` / `RENDER_LOGS_TOKEN` in the VM's `dispatcher.env` |
| **Anthropic (Claude)** | Writes the first report on each production incident (`incident-report.yml`, [smoke tests](../backend/architecture/smoke-tests.md#incident-reports)) | Claude Code GitHub Action | Repo secret `CLAUDE_CODE_OAUTH_TOKEN` (or `ANTHROPIC_API_KEY`) |
| **healthchecks.io** | The dead-man's switch for the production checks: emails when no passing scheduled run pings it for 15 minutes ([smoke tests](../backend/architecture/smoke-tests.md)) | Check "rayume production health": 5-minute period, 10-minute grace, alerting the account's email | Repo secret `HEARTBEAT_URL` (its ping URL) |
| **Resend's test inbox** | The smoke account's address, `delivered+rayume-smoke@resend.dev`, so its reset emails go nowhere real | Nothing to set up | `SMOKE_EMAIL`, `SMOKE_PASSWORD` |
| **Postman** | The API's request collection, kept in `postman/` in the repo ([rules](../backend/rules.md)) | The repo is the source; the generated `FastAPI` collection comes from the API's OpenAPI | none |

## Not a service, but easy to forget

- **The domain `rayume.com`** is registered at Cloudflare (Registrar), in the same account as its DNS. Keep auto-renew on and the card on that account current: if it lapses, everything above goes with it.
- **The browser extension** is released as GitHub Releases. The Chrome Web Store is planned, not set up ([extension](../extension/README.md#not-built)).
- **Photos** on the sign-in pages come from Unsplash, credited on the page. There's no account and nothing to renew.
