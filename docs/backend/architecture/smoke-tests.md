# Production smoke tests

> Status: **current**. What checks production, when, as whom, and who hears about a failure. Workflow: [`.github/workflows/worker-health.yml`](../../../.github/workflows/worker-health.yml) (named **Production health**; the file keeps its old name so GitHub keeps its schedule).

Unit, integration and end-to-end tests ([`frontend/e2e/`](../../../frontend/e2e/README.md)) say the code works. These say production works: the deployed API, Supabase, Gemini's key and quota, the LaTeX worker behind the tunnel, the dispatcher on the VM, R2, Resend and the site on Vercel. On 2026-12-13 the worker had stopped compiling in production and nothing noticed until a check like this was added.

## What runs when

| Check | Every 30 min (:07, :37) | Daily (09:15 UTC) | After an API deploy | After a site deploy |
|-------|:-:|:-:|:-:|:-:|
| **Worker** ([`latex-worker/smoke.py`](../../../latex-worker/smoke.py)): every template and editor setting compiles through `latex.rayume.com`; tokens, `422` lines, `\input{/etc/passwd}` | ✓ | ✓ | ✓ | ✓ |
| **API** ([`backend/smoke.py`](../../../backend/smoke.py)): `/health`, templates (the database), sign in as the smoke account, `/me`, a live preview (`POST /renders/live`, the worker over the tunnel, uncached), sign out | ✓ | ✓ | ✓ | ✓ |
| **API, full** (`--full`): a resume written by Gemini (`POST /resumes`), its stored PDF (`renders/pdf`: the dispatcher, the worker over its socket, R2), the signed `/files/` URL returns a PDF, the resume deleted, a forgot-password request answers `202` | | ✓ | ✓ | |
| **Site** ([`frontend/e2e/production.smoke.ts`](../../../frontend/e2e/production.smoke.ts)): the landing renders; the smoke account signs in at `rayume.com/login` and sees `/resumes`; signs out | ✓ | ✓ | ✓ | ✓ |

- **After an API deploy:** the `Production health after the deploy` job in `backend.yml`, after Render reports the commit live. A failure is that push's red check.
- **After a site deploy:** the same job in `vercel-deployments.yml`, for Vercel's production deploys only, without the Gemini call.
- **The VM** (worker and dispatcher updates from its cron, `backend/deploy/`) isn't hooked: the next 30-minute run covers the worker, the next daily or deploy run the dispatcher.
- Also by hand: Actions → Production health → Run workflow (tick **full** for the Gemini run).

Gemini is called once a day plus once per API deploy, never every 30 minutes: enough to see a dead key or a spent quota, without the cost.

## The smoke account

A normal production account, used only by these checks:

- **Email** `delivered+rayume-smoke@resend.dev`: Resend's test inbox, so the forgot-password email "delivers" without reaching a person, and Resend counts it as delivered.
- **Secrets:** `SMOKE_EMAIL` and `SMOKE_PASSWORD` (repo secrets, read by the API and site jobs). Rotate the password by resetting it through the site, then updating the secret.
- **Data:** one experience (made by the first full run, without AI) and nothing else for long: each full run deletes the resume it writes. Its stored PDFs expire from R2 with the bucket's 90-day rule.
- **Sessions:** every run signs out, so refresh tokens don't pile up.
- **Metrics:** there are none yet. When some are added, leave this account out (by its email).

Never give it real data, and never use it to sign in by hand: a session it doesn't close is one the checks don't own.

## Who hears about a failure

- **A scheduled run** that fails opens one issue labelled `incident` (or comments on the open one) with the run's link and which check failed. The next passing run closes it. GitHub notifies the repo's watchers of new issues, so watch the repo (at least Issues).
- **A deploy's check** is a red check on that commit, seen by whoever merged.
- **The dead-man's switch:** a passing scheduled run pings `HEARTBEAT_URL` (a repo secret), a free cron monitor such as healthchecks.io set to expect a ping every 30 minutes with a 60-minute grace period (GitHub often starts scheduled runs 5–15 minutes late and sometimes drops one, so a shorter grace pages on noise), emailing the team when pings stop: about 90 minutes without a passing run. This catches the failure nothing else can: GitHub not starting the schedule at all, which happened on 2026-12-13 (zero runs in 10 hours; `gh workflow disable/enable` didn't bring it back, so the cron line was changed to `7,37 * * * *`, since a commit that edits the schedule makes GitHub register it again). Without the secret, the run warns and carries on.

## Load on production

The worker check compiles one document at a time, and the API check one live preview, so the live preview always keeps a free slot. The full run's stored render goes through the same queue as a user's. The site check is three page loads. In all, a few seconds of work every 30 minutes, inside Render's free hours (the check also wakes the sleeping instance, as before).

## Changing a check

- Each check is read-only or deletes what it made. Keep it that way.
- A new production dependency (a new outside service, a new kind of storage) gets a line in the full run, or a reason here why not.
- A change to these files runs the whole workflow on the PR against production (it needs the secrets; fork PRs fail).
