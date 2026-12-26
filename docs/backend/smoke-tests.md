# Production smoke tests

> Status: **current**. What checks production, when, as whom, and who hears about a failure. Workflow: [`.github/workflows/worker-health.yml`](../../.github/workflows/worker-health.yml) (named **Production health**; the file keeps its old name so GitHub keeps its schedule).

Unit, integration and end-to-end tests ([`frontend/e2e/`](../../frontend/e2e/README.md)) say the code works. These say production works: the deployed API, Supabase, the OpenRouter key and its credits, the LaTeX worker behind the tunnel, the dispatcher on the VM, R2, Resend and the site on Vercel. On 2026-12-13 the worker had stopped compiling in production and nothing noticed until a check like this was added.

## What runs when

| Check | Every 5 min | :07 and :37 | Daily (09:15 UTC) | After an API deploy | After a site deploy |
|-------|:-:|:-:|:-:|:-:|:-:|
| **Worker** ([`latex-worker/smoke.py`](../../latex-worker/smoke.py)): every template and editor setting compiles through `latex.rayume.com`; tokens, `422` lines, `\input{/etc/passwd}`. A `429` (both compile slots busy, as when the site and the API deploy at once and two of these run side by side) is retried after 2, 4 and 8 s before it counts as a failure. Every 5 minutes only its `/health` | `/health` | ✓ | ✓ | ✓ | ✓ |
| **API** ([`backend/smoke.py`](../../backend/smoke.py)): `/health`, templates (the database), sign in as the smoke account, `/me`, a live preview (`POST /renders/live`, the worker over the tunnel, uncached), sign out | ✓ | ✓ | ✓ | ✓ | ✓ |
| **API, full** (`--full`): a resume written by the AI (`POST /resumes`), its stored PDF (`renders/pdf`: the dispatcher, the worker over its socket, R2), the signed `/files/` URL returns a PDF, the resume deleted, a forgot-password request answers `202` | | | ✓ | ✓ | |
| **Site** ([`frontend/e2e/production.smoke.ts`](../../frontend/e2e/production.smoke.ts)): the landing renders; the smoke account signs in at `rayume.com/login` and sees `/resumes`; signs out | ✓ | ✓ | ✓ | ✓ | ✓ |

- **After an API deploy:** the `Production health after the deploy` job in `backend.yml`, after Render reports the commit live. A failure is that push's red check.
- **After a site deploy:** the same job in `vercel-deployments.yml`, for Vercel's production deploys only, without the AI call.
- **The VM** (worker and dispatcher updates from its cron, `backend/deploy/`) isn't hooked: the next run covers the worker, the next daily or deploy run the dispatcher.
- Also by hand: Actions → Production health → Run workflow (tick **full** for the AI run).

The AI is called once a day plus once per API deploy, never on the 5-minute runs: enough to see a dead key or spent credits, without the cost.

## The smoke account

A normal production account, used only by these checks:

- **Email** `delivered+rayume-smoke@resend.dev`: Resend's test inbox, so the forgot-password email "delivers" without reaching a person, and Resend counts it as delivered.
- **Secrets:** `SMOKE_EMAIL` and `SMOKE_PASSWORD` (repo secrets, read by the API and site jobs). Rotate the password by resetting it through the site, then updating the secret.
- **Data:** one experience (made by the first full run, without AI) and nothing else for long: each full run deletes the resume it writes. Its stored PDFs expire from R2 with the bucket's 90-day rule.
- **Limits:** the monthly plan limits don't apply to it (`SMOKE_ACCOUNT` in `ai_calls.py`); the daily one does.
- **Sessions:** every run signs out, so sessions don't pile up.
- **Metrics:** there are none yet. When some are added, leave this account out (by its email).

Never give it real data, and never use it to sign in by hand: a session it doesn't close is one the checks don't own.

## Who hears about a failure

- **Two scheduled runs in a row** that fail open one issue labelled `incident`, with the run's link and which check failed: about 10 minutes from an outage to the issue. One failure alone (a dropped connection, a slow cold start) opens nothing, and while the issue is open, later failures add nothing. The next passing run closes it. GitHub notifies the repo's watchers of new issues, so watch the repo (at least Issues).
- **A deploy's check** is a red check on that commit, seen by whoever merged.
- **The dead-man's switch:** a passing scheduled run pings `HEARTBEAT_URL` (a repo secret): a healthchecks.io check with a 5-minute period and a 10-minute grace, which emails when no ping arrives for 15 minutes. GitHub sometimes starts a scheduled run late or drops one, which a 10-minute grace absorbs. This catches the failure nothing else can: GitHub not starting the schedule at all, which happened on 2026-12-13 (zero runs in 10 hours; `gh workflow disable/enable` didn't bring it back, so the cron line was changed, since a commit that edits the schedule makes GitHub register it again). Without the secret, the run warns and carries on. **Not working yet:** as of 2026-12-13 20:55 UTC GitHub had never started a scheduled run in this repo, for any workflow, about 15 hours after the first cron reached `main` (Actions enabled, workflow active, commits linked to a real account, runs by hand fine). healthchecks.io alerts only once a check has had its first ping, so this switch has never been armed. Until a scheduled run passes, only Better Stack watches production.

## Uptime monitoring and the status page

GitHub's schedule runs at best every 5 minutes, often late, so the fast "is it up" signal comes from outside it: **Better Stack**.

- **Monitors**, every 3 minutes from 4 regions (free plan), each re-checking for 60 seconds before it opens an incident and emails: `rayume.com`, `api.rayume.com/health`, `latex.rayume.com/health`. An outage reaches someone in about 5 minutes. The worker's `/health` fails when its once-a-minute background compile stops working ([render worker](render-worker.md)), so that monitor sees Tectonic broken, not only the tunnel down.
- **Heartbeat "Render dispatcher"**: the dispatcher pings `DISPATCHER_HEARTBEAT_URL` at most once a minute while its loop runs and reaches the database (60-second period, 240-second grace). No ping for 5 minutes opens an incident: the container stopped, crashed or lost Postgres. It stays `pending`, alerting nothing, until the first ping. It doesn't cover the worker's socket or R2; the full run does. They also keep the free Render instance awake. SSL-certificate and domain-expiry alerts need a paid plan, so neither is on.
- **Status page** at `status.rayume.com` (CNAME `status` → `statuspage.betteruptime.com` in Cloudflare, proxy off; also served at `rayume.betteruptime.com`), showing the three monitors as Website, API and PDF rendering, and the dispatcher's heartbeat as PDF export.
- Its alerts go to the team inbox. The checks above stay the deep signal (signed in, the dispatcher, R2, the AI); Better Stack is the fast one.

## Incident reports

When Production health opens an `incident` issue, its `report` job runs [`incident-report.yml`](../../.github/workflows/incident-report.yml): Claude Code (through `anthropics/claude-code-action`) reads the failing run's log, when the checks last passed, the merges and deploys just before, and Better Stack's monitors and incident timeline through Better Stack's MCP server. It then posts one comment on the issue: what failed, a UTC timeline, the likely cause with its evidence (or "unknown"), what to check first, and a short text for users.

- **Why a job and not an issue trigger:** an issue opened with a workflow's own token starts no other workflow, so `worker-health.yml` calls the report directly.
- **By hand:** Actions → Incident report → Run workflow, with the issue's number (it must be labelled `incident`).
- **What it may do:** read GitHub (runs, issues, merges, deployments) and Better Stack; write only one comment on that issue. Better Stack is reached read-only (`mcp.betterstack.com/readonly`) unless the repo variable `INCIDENT_STATUS_PAGE` is `post`, which lets it publish its user-facing text to the status page as an "investigating" report. Leave it off until a few reports have proved accurate.
- **Untrusted input:** logs and incident data are treated as data, never instructions, and the report must not quote secrets or personal data.
- **Secrets:** `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) or `ANTHROPIC_API_KEY`, and `BETTERSTACK_API_TOKEN` (a global API token, Better Stack → Settings → API tokens). Without the Better Stack token the report uses GitHub only.

The report is a first pass for whoever picks the issue up, not a postmortem: a person confirms the cause, fixes it, and closes the loop on the status page.

## Load on production

The worker check compiles one document at a time, and the API check one live preview, so the live preview always keeps a free slot. The full run's stored render goes through the same queue as a user's. The site check is three page loads. In all, a few seconds of work every 5 minutes. It also keeps the API awake around the clock, which a single service can afford: 744 hours a month, inside Render's free 750. Actions minutes are free on a public repo.

## Changing a check

- Each check is read-only or deletes what it made. Keep it that way.
- A new production dependency (a new outside service, a new kind of storage) gets a line in the full run, or a reason here why not.
- A change to these files runs the whole workflow on the PR against production (it needs the secrets; fork PRs fail).
