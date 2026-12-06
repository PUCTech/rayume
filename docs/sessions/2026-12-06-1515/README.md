# Session 2026-12-06-1515

> Branch: `ci/render-deployments` · Commits: `b76c75f`..`2e0eacd` (PR #59 merged, PR #60 open) · Author: raulkolaric

## Summary

The session started as "make CI faster" and ended with the LaTeX worker running in production and PDFs moving to R2. CI now skips the side a change doesn't touch (#59, merged). The worker runs on `openbot-vm` behind `https://latex.rayume.com`. Render PDFs go to a private R2 bucket that deletes them after 90 days (#60, waiting for review).

## Done

- **CI (#59, merged):**
  - A `changes` job in [`backend.yml`](../../../.github/workflows/backend.yml) and [`frontend.yml`](../../../.github/workflows/frontend.yml) asks the compare API what changed. `Test` and `Lint and build` are skipped when their folder is untouched. A docs-only PR went from ~34 s + 33 s to ~5 s each.
  - The Render deploy moved from `render-deployments.yml` (deleted) into `backend.yml` as `Deploy to Render`, after `Test`. A merge that doesn't touch `backend/` no longer redeploys the API. It now checks Render every 5 s instead of 15 s.
  - ESLint runs with a content cache inside the existing `.next/cache` restore (5.3 s → 0.5 s locally).
- **R2 storage (#60, open):**
  - `R2Storage` sits next to `LocalStorage` in [`storage.py`](../../../backend/src/backend/storage.py), and `R2_BUCKET` picks it. [`files.py`](../../../backend/src/backend/routers/files.py) reads through `get(key) -> bytes | None`.
  - [`config.py`](../../../backend/src/backend/config.py) adds `R2_*` and `RENDER_RETENTION_DAYS`, and refuses to start when the bucket is set without its key.
  - In [`renders.py`](../../../backend/src/backend/routers/renders.py), an `ok` render older than retention minus one day reads as `failed` ("The file expired. Render it again."), and a `POST` queues it again.
  - Docs: [`renders.md`](../../backend/endpoints/renders.md) gains *Expired files* and *Who can read a file*. [`configuration.md`](../../backend/architecture/configuration.md) and `.env.example` list the new settings.
  - Tests: R2 through botocore's `Stubber` (no network); a two-user end-to-end test (each gets only their own PDF, cross-user requests 404, swapping the id in a signed link fails); expiry. `tests/conftest.py` now forces `R2_BUCKET=""`.
- **Docs:** the deploy as built is recorded in [`render-worker.md`](../../backend/architecture/render-worker.md#deploy), and the Render deploy flow in [`docs/backend/README.md`](../../backend/README.md).
- **`/session-end`** ([`.claude/commands/session-end.md`](../../../.claude/commands/session-end.md)) now pushes when the branch already has an open PR.
- **Outside the repo:**
  - **`openbot-vm`:** the worker runs from `~/rayume-latex-worker`.
    - The image is built on the VM from a shallow clone in `src/` (`rayume-latex-worker:local`).
    - The AppArmor profile is installed in `/etc/apparmor.d/` so it survives reboots.
    - A fresh `COMPILE_TOKEN` is in `latex-worker.env` (mode 600).
    - Checked on the VM: a compile returns a PDF, `\input{/etc/passwd}` gets `422`, no token gets `401`.
  - **Cloudflare Tunnel:** the existing `cloudflared` config on the VM gained `latex.rayume.com → unix:…/run/worker.sock`, with a backup and a 3-minute auto-rollback timer around each restart. Raul added the `latex` CNAME (proxied) on `rayume.com`. Checked over HTTPS: health, `401` without a token, a real PDF in 0.87 s.
  - **R2:** bucket `rayume-renders` (location `enam`, no `r2.dev`, no custom domain, no CORS), with lifecycle rule `expire-renders` (`renders/`, 90 days).
    - Raul created a bucket-only Object Read & Write token and set `R2_*` on `rayume-api` and in `backend/.env`.
    - Checked live: put/get, a missing key reads as missing, `rkolaric-photos` and listing buckets give `AccessDenied`, an anonymous request gets `400`.

## Decisions

| Decision | Why |
|----------|-----|
| Skip jobs with `if:` from a `changes` job, not with `paths:` | `Test` and `Lint and build` are required checks in `main-ruleset`. A `paths:`-filtered workflow never reports and blocks the merge, while a job skipped by `if` reports success (seen on #60). |
| The compare API, not a third-party paths-filter action | A few lines of `gh api` and no new action to pin. With 300+ files or a failed call, everything runs. |
| Deploy job inside `backend.yml` | Lets it be skipped along with `Test`. `workflow_run` couldn't see whether Test was skipped. |
| Not "100×" | The jobs already ran in 30–50 s, and runner startup alone takes seconds. The 28 min run that prompted the request was a Render `403` plus a manual re-run 27 min later. |
| Build the worker image on the VM | The GHCR package is private, and making it public needs an org admin. The repo is public, so a clone builds the same image with no token on the VM. |
| Expose the worker through the existing Cloudflare Tunnel to its socket | No port opened, and the container keeps `network_mode: none`. The bearer token is the gate. |
| `latex.rayume.com`, not `latex.rkolaric.com` or `latex.api.rayume.com` | Project services belong on the project domain (the first pick was a shortcut, since the tunnel's login is tied to rkolaric.com). The free Universal SSL covers only one level, `*.rayume.com`. |
| R2 for PDFs | The dispatcher and the API need shared storage, and local disks on Render are separate per service and wiped on every deploy. Free egress, the free tier fits an MVP, same Cloudflare account. |
| Flat `renders/<render uuid>.pdf`, no per-user folders | Users never touch the bucket, so a prefix adds no security. The ids never leave the backend, and the DB maps renders to users, including for account deletion. |
| An expired file reads as `failed` | Fits the existing state machine (POST again), needs no migration or new status, and never hands out a URL for a deleted file. One day early, because R2 deletes within a day of the deadline. |
| `boto3` added | R2 speaks the S3 API. Hand-rolling SigV4 would be security-sensitive code to own. |
| The R2 API token's "Token value" isn't stored | Only the S3 key pair is used. One less secret. |

## Problems found

- The last Render deploy run's 28 minutes were a `403` from Render's API in 4 s plus a manual re-run 27 min later, not slow CI.
- With `R2_BUCKET` in `backend/.env`, tests went to the **real bucket**. It was caught by four failing file tests and fixed in `conftest.py`. The bucket was checked and found empty.
- The two `test_auth` rate-limit tests fail locally because `backend/.env` sets `RATE_LIMITS_ENABLED`. They pass with it on, as in CI.
- `RENDER_API_KEY` is set on the `rayume-api` service. Only the GitHub workflow needs it (as a repo secret), and on the service it's a key to the whole Render account.
- On Render's free plan, PDFs written to the API's disk before #60 are lost on deploy. Those renders read `ok` but `404` until a new `POST`.

## Open

- **Merge #60.** `rayume-api` already has the four `R2_*` variables, and the merge's `Deploy to Render` job ships the code. Then check one render end to end.
- **Run the dispatcher somewhere.** Nothing compiles stored PDFs in production yet. The plan is the VM: it has DB access over the network, R2, and the worker on a local socket (`RENDER_WORKER_URL=unix:/home/raul/rayume-latex-worker/run/worker.sock`). The alternative is a paid Render Background Worker.
- **Cloudflare:** add the R2 billing alerts (Notifications → Usage Based Billing, at ~80% of the free tier: 8 GB, 800k Class A, 8M Class B). Delete the leftover `latex` CNAME on `rkolaric.com`.
- **Render:** delete `RENDER_API_KEY` from the `rayume-api` service.
- **`/api/render` forwarding** to `RENDER_WORKER_URL` for the live preview is still not built ([render-worker.md, Rollout](../../backend/architecture/render-worker.md#rollout)).
- **Updating the worker on the VM** is manual: `git -C src pull`, `docker build`, `docker compose up -d` (the command is in render-worker.md).
- Carried over from the [last session](../2026-12-06-0143/README.md): live client IP check, migrations by hand, delete `docs/job-postings-postman`, Google branding, `JWT_ISSUER` on Render; next on the plan is `PATCH /me`.
