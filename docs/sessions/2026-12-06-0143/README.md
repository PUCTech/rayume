# Session 2026-12-06-0143

> Branch: `ci/render-deployments` · Commits: `7b03402` (PR #57) · Author: raulkolaric

## Summary

PR #56 merged and deadlocked: Render's "After CI checks pass" waited for `render-deployments.yml`, which waited for Render. The workflow now starts the deploy itself once the Backend checks pass, and PR #57 carries the fix.

## Done

- [`render-deployments.yml`](../../../.github/workflows/render-deployments.yml) rewritten: it triggers on `workflow_run` when **Backend** completes green on a `main` push. It starts a deploy of that exact commit (`POST /v1/services/{id}/deploys` with `commitId`), polls that deploy by id and records it as the GitHub deployment **API** (`in_progress`, then `success`, `failure`, `inactive` or `error` after ~18 min). It fails the job when the deploy fails or `RENDER_API_KEY` is missing (it used to only warn).
- [Deploys](../../backend/README.md#deploys) in `docs/backend/README.md` describes the new flow and why Render's auto-deploy must stay Off.
- **PR #57** (`ci/render-deployments` → `main`) opened with the fix and the previous session report.

## Decisions

| Decision | Why |
|----------|-----|
| The workflow triggers the deploy, Render's Auto-Deploy goes Off | Render's check gate counts every check on the commit, this job included. A job that waits for Render can never be a check Render waits for. Gating in the workflow keeps "a red build never goes live". |
| Gate on the Backend workflow only | The API image only depends on `backend/`. A frontend or LaTeX worker failure shouldn't hold the API back. |
| `workflow_run` instead of `needs:` in `backend.yml` | Keeps deploy logic out of the test workflow, and PR runs never reach it (`event == 'push'` check). |
| Poll the deploy by its id, not by commit SHA in the latest 20 | We created it, so we know which deploy to watch; no guessing between duplicates. |

## Problems found

- The #56 design was a loop: Render's "After CI checks pass" waited for the workflow's own check, and the workflow waited for Render's deploy. Missed when it was written.

## Open

- **Render: set `rayume-api` Auto-Deploy to Off** before or right after merging #57, or each commit deploys twice.
- **Merge #57**, then check the next `main` push: a "Deploy to Render" run after Backend, and an **API** entry under Deployments. `workflow_run` only runs from the default branch, so nothing could be tested before the merge.
- If a deploy was stuck from the #56 loop, cancel that workflow run; with #57 in, the next push deploys.
- Carried over from the [last session](../2026-12-06-0136/README.md): live client IP check, migrations by hand, delete `docs/job-postings-postman`, Cloudflare DNS-only, Google branding, `JWT_ISSUER` on Render; next on the plan is `PATCH /me`.
