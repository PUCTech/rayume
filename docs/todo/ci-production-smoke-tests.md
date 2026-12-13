# No written strategy for production smoke tests

> Kind: `ci`. Found: 2026-12-13 in a review of testing and CI, on `ops/worker-health-and-pull-deploy`.
> Blocks: nothing; but on 2026-12-13 the LaTeX worker had stopped compiling in production and only a new check found it.

## What the code does

`.github/workflows/worker-health.yml` (PR #94) runs every 30 minutes: `latex-worker/smoke.py` compiles every template and editor setting through `https://latex.rayume.com`, checks the token, the `422` error lines and a file read, and a second job calls `https://api.rayume.com/health`. Its first run found the worker failing every compile after ~50 (zombie processes, fixed with `init: true`).

Not covered by anything after a deploy: the API beyond `/health` (sign-in, the database, Gemini, Resend), `POST /renders/live` end to end, the dispatcher on the VM (stored renders, R2, signed `/files/` URLs), the site on Vercel, and the extension against production. The Render deploy job in `backend.yml` doesn't run anything after Render reports the deploy live. A failed scheduled run only emails whoever last edited the cron line. And GitHub may not start a new schedule at all: `worker-health.yml` merged at about 06:20 UTC on 2026-12-13 and ran zero scheduled times in 10 hours, until the workflow was disabled and enabled again (`gh workflow disable/enable worker-health.yml`). Nothing told anyone; a check that never runs looks the same as one that passes.

## What the docs say

Nothing. [`docs/backend/architecture/render-worker.md`](../backend/architecture/render-worker.md) (Rollout) describes the worker check only.

## Proposed change

Write `docs/backend/architecture/smoke-tests.md` and build to it:

1. **What runs when.** After every deploy (Render job in `backend.yml`, Vercel deploy hook, worker update on the VM), and on the 30-minute schedule. Each check is read-only or cleans up after itself.
2. **A smoke account.** A dedicated production user (e.g. `smoke-bot`, flagged so it's excluded from metrics), its password in a repo secret. The scheduled run logs in, reads `/me`, creates a resume from fixed text, calls `POST /renders/live`, queues a stored render and waits for the dispatcher to return a signed URL that downloads a PDF, then deletes what it made. That covers the API, Postgres, the worker over the tunnel, the dispatcher and R2 in one pass.
3. **AI calls.** One small Gemini call a day at most (refine a fixed experience), not every 30 minutes, to watch the key and quota without the cost.
4. **Email.** Use Resend's test address for one forgot-password request a day; check only that the API answered `202`.
5. **The site.** A Playwright run against `https://rayume.com`: the landing renders, `/login` signs the smoke account in, `/resumes` lists its resume. Reuse the specs from [`ci-frontend-e2e.md`](ci-frontend-e2e.md).
6. **Alerting.** Who gets told, and how: a failed run opens (or comments on) one GitHub issue labelled `incident` instead of relying on the cron editor's email, and closes it when the next run passes. Plus a dead-man's switch: something outside GitHub (e.g. a free cron monitor pinged at the end of each run) that alerts when no run has finished in an hour.
7. **Load on production.** Checks run one compile at a time and stay small, so they never take the live preview's slots.
