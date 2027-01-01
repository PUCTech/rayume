# Outside services

> Status: **current**. Every service Rayume runs on or calls, what it's for, and where its settings and secrets live. Add a row in the same PR that starts using a service; remove it in the PR that stops. Product context: [`../PROJECT.md`](../PROJECT.md).

Shared logins and the team inbox are `rayume.app@gmail.com` unless a row says otherwise. Secrets are never written here: only where they're kept.

## Hosting and data

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **Vercel** | The site (`rayume.com`, `www.rayume.com`), and preview deploys for PRs that change it. [`frontend/vercel.json`](../../frontend/vercel.json) keeps under the Hobby plan's daily deployment limit (100 in five hours on 2026-12-13, 40 of them Dependabot's): no deploys at all for `dependabot/**` branches (CI's Lint and build still builds them), and an `ignoreCommand` ([`frontend/vercel-ignore.sh`](../../frontend/vercel-ignore.sh)) that skips a build when nothing under `frontend/` that ships changed since the branch's last deploy (`VERCEL_GIT_PREVIOUS_SHA`), or, on a branch's first deploy, since `main` (`e2e/`, `*.test.ts(x)`, `*.md` and the Playwright configs don't count), so a backend-, docs-, CI- or tests-only PR gets no preview. Unsure (the fetch of `main` fails, a commit outside the shallow clone): it builds. Speed Insights (`@vercel/speed-insights`, `<SpeedInsights />` in `app/[lang]/layout.tsx`) reports real users' Web Vitals; it needs Speed Insights turned on in the project's dashboard. Web Analytics (`@vercel/analytics`, `<Analytics />` in the same layout) counts page views, referrers, countries and devices, cookieless and aggregated (listed in the Privacy Policy); the script is served same-origin from `/_vercel/insights/*`, so the CSP needs nothing. It needs Web Analytics turned on in the project; the Hobby plan includes it at no cost, within its monthly event limit | Project `rayume`, Git integration on `PUCTech/rayume` | `NEXT_PUBLIC_API_URL` in the project's env vars. Each production deploy calls back into GitHub (`vercel-deployments.yml`) |
| **Render** | The API `rayume` (`api.rayume.com`, Docker, Oregon, next to the Supabase database in AWS `us-west-2`, so a query is ~1 ms instead of ~70 ms from Virginia; free plan: sleeps after 15 idle minutes) | Service `srv-dcfm4vs0916s73bhshng`, auto-deploy **off**: `backend.yml` deploys it, only when a merge changes what goes into the image or the database (`backend/src/`, `migrations/`, `alembic.ini`, `Dockerfile`, `.dockerignore`, `pyproject.toml`, `uv.lock`); tests, docs and `smoke.py` don't redeploy, and the GHCR image for the VM follows the same rule | App settings in the service's environment ([configuration](../backend/README.md)); repo secret `RENDER_API_KEY` |
| **Supabase** | Production Postgres | One project; the API connects through the session pooler | `DATABASE_URL` on Render and in the VM's `dispatcher.env`; repo secret `PRODUCTION_DATABASE_URL` (migrations in `backend.yml`) |
| **The VM `openbot-vm`** | The LaTeX worker and the render dispatcher, kept in step with `main` by `latex-worker/deploy/update.sh` from cron ([render-worker](../backend/render-worker.md#deploy)); and the shared dev stack (Postgres, worker, dispatcher) in `~/rayume-dev` ([dev stack](../backend/render-worker.md#dev-stack)) | Hosted on **Azure** (a Linux VM). SSH as `raul` through Cloudflare Access (issue #218) | `latex-worker.env`, `backend/deploy/dispatcher.env`, a GHCR read token; for dev, `~/rayume-dev/dev.env` and `latex-worker.env` (their own token and Postgres password) |
| **Cloudflare** | The registrar of `rayume.com`, and its DNS; the Tunnel that serves `latex.rayume.com` from the VM's socket and the dev database as `db-dev.rayume.com`; Access in front of the VM's SSH and of `db-dev` (policy `Team`); Email Routing; **R2** bucket `rayume-renders` for stored PDFs (private, 90-day expiry), and `rayume-renders-dev` for the dev stack's | The `rayume.com` zone and the account it sits in | `R2_*` settings on Render and the dispatcher (a token for that one bucket); the dev bucket's own token (`rayume-dev-token`) in `~/rayume-dev/dev.env` and developers' `backend/.env` |
| **GitHub Container Registry** | Images `ghcr.io/puctech/rayume-backend` (the dispatcher) and `ghcr.io/puctech/rayume-latex-worker` | `PUCTech` org packages, pushed by `backend.yml` and `latex-worker.yml` | The workflows' own token to push; a read token on the VM to pull |

## Services the app calls

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **OpenRouter** (plain `httpx`, OpenAI-compatible API) | Every AI call: CV import, refine, tailoring, job keywords ([`ai.py`](../../backend/src/backend/ai.py)), and the home chat's web searches, which it runs on Exa at about $0.007 each, on the same bill. The model is `AI_MODEL` (default `anthropic/claude-haiku-5.5`); any slug with structured outputs works. The GitHub import, which reads the most, uses `GITHUB_MODEL` (default `deepseek/deepseek-v4.1-flash-1214`), and `AI_MODEL` when no host of it answers. Every completion asks for `data_collection: "deny"` (only providers that neither keep nor train on the request), which the Privacy Policy promises; keep the account-wide setting of the same name on too, since it also covers the Decisions call. The job fit score uses the Decisions API (`/decisions`) with `DECISION_MODEL` (default `liquid/d1.3-ultra`, about $0.00004 a job). The landing FAQ's public question box uses `FAQ_MODEL` (default `anthropic/claude-haiku-5.5`) | Prepaid credits on an OpenRouter account; the key is made there | `OPENROUTER_API_KEY`, `AI_MODEL`, `GITHUB_MODEL`, `DECISION_MODEL`, `FAQ_MODEL` on Render (all but the key optional) |
| **Resend** | Password-reset, sign-in code, email-verification and reminder emails from `no-reply@mail.rayume.com` ([`mail.py`](../../backend/src/backend/mail.py)); click and open tracking off | Domain `mail.rayume.com` verified there. To give your Claude Code access (sent emails, delivery status, domains): `claude mcp add --scope user --transport http resend https://mcp.resend.com/mcp`, then `/mcp` → resend → Authenticate (your own Resend login, OAuth) | `RESEND_API_KEY` (sending only), `EMAIL_FROM` on Render; `RESEND_API_KEY` in the VM's `dispatcher.env`, for the reminders |
| **Stripe** (plain `httpx`) | One-off payments for Plus and Pro on Stripe's own page ([`billing.py`](../../backend/src/backend/billing.py)). **On in production:** without its two settings nothing is on sale and nothing is limited ([how](#selling-plus-and-pro)) | A live account and a sandbox, with cards and Pix on | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, on Render: both or neither |
| **GitHub OAuth** | "Continue with GitHub", and reading public repositories for the GitHub import (the credentials raise GitHub's limit from 60 to 5,000 requests an hour) | An OAuth app (`rayume-dev` for local) | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` |
| **Google OAuth** | "Continue with Google" | A web client in Google Cloud console → APIs & Services → Credentials; branding verification still open | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` |
| **Chrome Web Store** | Where people install the extension; CI sends each new version ([release](../extension/README.md#ci-and-release)) | A Google service account with the Chrome Web Store API on, its email saved in the [developer dashboard](https://chrome.google.com/webstore/devconsole) under Settings → Service account | Repo secret `CHROME_WEB_STORE_KEY`, repo variable `CHROME_PUBLISHER_ID` |
| **LinkedIn** | "Continue with LinkedIn" (OpenID Connect) | An app on linkedin.com/developers with Sign In with LinkedIn | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI` |

### Selling Plus and Pro

**No company is needed to open the account.** Stripe in Brazil accepts an individual: the CNPJ is optional, and it asks for a CPF active at the Receita Federal, 18 years or more, an address in Brazil, an ID with a selfie, a monthly income range, and a bank account in reais under the same CPF ([what an account needs](https://support.stripe.com/questions/brazil-specific-information-to-open-a-stripe-account), [the 2026 checks](https://support.stripe.com/questions/2026-updates-to-brazil-verification-requirements)). No Stripe page we found says whether an individual gets both cards and Pix: the Dashboard's Payment methods page does.

Before selling:

1. `/pricing` and the terms name the seller, Raul, by name only (`owner` in [`info.ts`](../../frontend/app/[lang]/legal/info.ts)). Have a lawyer read the terms, and say what else [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm), art. 2, needs on the page.
2. Ask an accountant how the income is taxed, and whether each sale needs a nota fiscal.

Try it in a [sandbox](https://docs.stripe.com/sandboxes), with a local API. A sandbox has its own keys, and no money moves.

1. Create the account at [dashboard.stripe.com](https://dashboard.stripe.com), with a passkey or an authenticator app, not SMS. Open a sandbox.
2. In [Payment methods](https://dashboard.stripe.com/settings/payment_methods), turn on cards and Pix. The code never names them.
3. In [API keys](https://dashboard.stripe.com/apikeys), create a **restricted key** whose only permission is Checkout Sessions: Write. That's `STRIPE_SECRET_KEY`.
4. `stripe listen --forward-to localhost:8000/stripe/webhook` ([CLI](https://docs.stripe.com/cli)) prints a `whsec_...`. That's `STRIPE_WEBHOOK_SECRET`. Put both in `backend/.env` and restart the API.
5. Buy each plan with a [test card](https://docs.stripe.com/testing), any future date and any CVC: `4000 0007 6000 0002` (Brazil) pays, `4000 0000 0000 3220` asks for 3D Secure, `4000 0000 0000 0002` is declined, `4000 0000 0000 0259` pays and is contested at once. Then refund one in the Dashboard. Settings, Plan should follow each time.

Then for real:

1. Leave the sandbox. Repeat steps 2 and 3 there: nothing carries over.
2. In [Webhooks](https://dashboard.stripe.com/webhooks), add the endpoint `https://api.rayume.com/stripe/webhook`, on API version `2026-12-16.endive` (`STRIPE_VERSION` in `billing.py`; change both together), with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.funds_withdrawn`, `charge.dispute.funds_reinstated`. Its signing secret is `STRIPE_WEBHOOK_SECRET`.
3. In the business settings, set the public name, the support email, the statement descriptor and the branding (icon, logo, colours: Checkout shows a grey shop without them), and turn on receipts by email.
4. Put both settings on Render together and deploy: the API won't start with only one. The site follows within an hour; redeploy it on Vercel to have it at once.
5. Buy one month yourself, see the plan start, and refund it.
6. The terms get their Paid plans section by themselves. Move `termsUpdated` and `termsEffective` in [`info.ts`](../../frontend/app/[lang]/legal/info.ts), and `LEGAL_VERSION` in `auth.py`, when they change. Material changes need notice 30 days before, as the terms promise.

**To stop selling,** remove both settings: every limit goes too, payments stay, and the API refuses new ones at once, before the site's buttons go. Refund anyone with months left first.

**A refund** is made in the Dashboard, in full, and the plan ends by itself. If Stripe emails that a refund failed, send the money another way. Pix can be refunded for 90 days, and a contested Pix can't be fought ([Pix](https://docs.stripe.com/payments/pix)).

## Email

| Service | What we use it for | Where it's set up |
|---------|-------------------|-------------------|
| **Cloudflare Email Routing** | Forwards `no-reply@mail.rayume.com`, `dmarc@`, `privacy@`, `hello@` and `support@rayume.com` to the team inbox ([PROJECT](../PROJECT.md)) | The `rayume.com` and `mail.rayume.com` zones |
| **Gmail** | The team inbox `rayume.app@gmail.com`, where every address above lands | Google account |

## Development, CI and monitoring

| Service | What we use it for | Where it's set up | Secrets / settings |
|---------|-------------------|-------------------|--------------------|
| **GitHub** | The repo `PUCTech/rayume`, Actions (CI, deploys, production checks; free on a public repo), Releases (the extension's zip), Dependabot, CodeQL, secret scanning with push protection ([security](../security/README.md#5-dependencies-and-scanning)) | Org `PUCTech` | Repo secrets: `RENDER_API_KEY`, `PRODUCTION_DATABASE_URL`, `LATEX_WORKER_TOKEN`, `SMOKE_EMAIL`, `SMOKE_PASSWORD`, `HEARTBEAT_URL`, `BETTERSTACK_API_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` |
| **Better Stack** | Uptime monitors every 3 minutes on the site, the API and the worker (whose `/health` reports a real compile), emailing on an incident; the heartbeat "Render dispatcher", pinged by the dispatcher on the VM; the status page `status.rayume.com` (Website, API, PDF rendering, PDF export; response-time charts on the monitors); the log source `rayume-dispatcher` (HTTP, 3-day logs, 30-day metrics `render_ms` and `outcome`), one line per finished render with no ids or content, charted on the dashboard "Rayume renders"; its MCP server, which the incident reports read ([smoke tests](../backend/smoke-tests.md#uptime-monitoring-and-the-status-page)) | Free plan, on Raul's account; `status` CNAME in Cloudflare. To give your Claude Code access: `claude mcp add --transport http betterstack https://mcp.betterstack.com`, then `/mcp` → betterstack → Authenticate (your own Better Stack login, kept on your machine) | Repo secret `BETTERSTACK_API_TOKEN` (a global API token); repo variable `INCIDENT_STATUS_PAGE`; the heartbeat's URL as `DISPATCHER_HEARTBEAT_URL` and the log source's host and token as `RENDER_LOGS_URL` / `RENDER_LOGS_TOKEN` in the VM's `dispatcher.env` |
| **Anthropic (Claude)** | Writes the first report on each production incident (`incident-report.yml`, [smoke tests](../backend/smoke-tests.md#incident-reports)) | Claude Code GitHub Action | Repo secret `CLAUDE_CODE_OAUTH_TOKEN` (or `ANTHROPIC_API_KEY`) |
| **healthchecks.io** | The dead-man's switch for the production checks: emails when no passing scheduled run pings it for 15 minutes ([smoke tests](../backend/smoke-tests.md)) | Check "rayume production health": 5-minute period, 10-minute grace, alerting the account's email | Repo secret `HEARTBEAT_URL` (its ping URL) |
| **Resend's test inbox** | The smoke account's address, `delivered+rayume-smoke@resend.dev`, so its reset emails go nowhere real | Nothing to set up | `SMOKE_EMAIL`, `SMOKE_PASSWORD` |
| **Postman** | The API's request collection, kept in `postman/` in the repo ([rules](../backend/rules.md)) | The repo is the source; the generated `FastAPI` collection comes from the API's OpenAPI | none |
| **IndexNow** | Tells Bing which public pages a production deploy changed ([`indexnow.mjs`](../../frontend/scripts/indexnow.mjs), run by `indexnow.yml`). Free, with no account and no Bing API key. To send every page but the single templates: `gh workflow run indexnow.yml` | Nothing to set up | The key is public: `frontend/public/<key>.txt`, the same as in the script |
| **MCP registry** | Lists the [MCP server](../backend/mcp.md#the-app-directories) for MCP clients and directories, as `io.github.PUCTech/rayume` | Published by `mcp-registry.yml` as this repository, with no account | none |
| **Bing Webmaster Tools, Google Search Console** | What the search engines index, and for which searches the site shows | `rayume.com` verified in both, with the team inbox's Google account; Google's proof is `frontend/public/google*.html`, so don't delete it | none |

## Not a service, but easy to forget

- **The domain `rayume.com`** is registered at Cloudflare (Registrar), in the same account as its DNS. Keep auto-renew on and the card on that account current: if it lapses, everything above goes with it.
- **The browser extension** is released by CI, as a GitHub Release and to the Chrome Web Store, under the publisher account, with `support@rayume.com` as its contact ([extension](../extension/README.md)).
- **Photos** on the sign-in pages come from Unsplash, credited on the page. There's no account and nothing to renew.
