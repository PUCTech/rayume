# Session 2026-12-06-0136

> Branch: `docs/job-postings-postman` → `chore/compose-stack` → `ci/render-deployments` · Commits: `dde7238`, `e9d546d`..`8b80d7a` (PR #55), `4d9df84` (PR #56) · Author: raulkolaric

## Summary

Closed the two Supabase items the [last session](../2026-12-06-0108/README.md) left open: the job-applications migration is applied, and new tables get RLS by themselves. Then moved the API's Render deploys onto `main` (PR #55, merged and live) and made both Vercel and Render deploys show up under the repo's GitHub Deployments, which ends on PR #56 waiting for an approval.

## Done

- **Migration `f619866839ff` applied to Supabase** through the MCP: checked `alembic_version` was at `66768360a179` and `job_postings` was empty, then ran the SQL from `alembic upgrade 66768360a179:f619866839ff --sql` plus the version bump in one transaction. Columns, FK, index and check constraint verified afterwards.
- **RLS on every new table**: an event trigger on Supabase, `rls_auto_enable` (function `public.rls_auto_enable()`, `security definer`, execute revoked from `public`, `anon`, `authenticated`), runs `enable row level security` after `CREATE TABLE`, `CREATE TABLE AS` and `SELECT INTO` in `public`. Probed with two throwaway tables in a rolled-back transaction: RLS off before, on after. Documented in the Supabase section of [`backend/README.md`](../../../backend/README.md#using-the-shared-supabase-database-optional), with a query that lists any table without RLS.
- **PR #55** (`chore/compose-stack` → `main`, merged): `backend/Dockerfile`, the compose `app` and `render` profiles, and a new [Deploys](../../backend/README.md#deploys) section in `docs/backend/README.md` (Render builds from `main` after the checks pass; the image runs no migrations).
- **PR #56** (`ci/render-deployments`, open): [`render-deployments.yml`](../../../.github/workflows/render-deployments.yml) waits for Render's deploy of each `main` commit through the Render API and records it as the GitHub deployment **API**, `in_progress` then `success`, `failure` or `inactive`. Skips with a warning without `RENDER_API_KEY`. One line about it in the Deploys section.
- **Outside the repo:**
  - Render (`rayume-api`): Raul switched the branch to `main` and Auto-Deploy to "After CI checks pass". The #55 merge is live: `/health` answers `200`, `/` redirects to `/docs`.
  - Vercel: Raul turned on `repository_dispatch` events in the project's Git settings. `vercel-deployments.yml` ran for the first time and recorded a Preview deployment for `4d9df84`.
  - GitHub: the repo's website is now `https://rayume.com` (was `rayume.vercel.app`). Raul added the `RENDER_API_KEY` repository secret.

## Decisions

| Decision | Why |
|----------|-----|
| Apply the migration through the MCP from `alembic upgrade --sql` | Same path as the last session: no Supabase URL in the local `.env`, and the offline SQL is exactly what Alembic would run. |
| An event trigger instead of an `ENABLE ROW LEVEL SECURITY` line in each migration | Nobody has to remember it, it also covers tables made by hand in the SQL editor, and local Docker needs no RLS. The backend owns the tables, so RLS never applies to it. |
| Merge `chore/compose-stack` whole rather than only the Dockerfile | It merged cleanly, and its compose profiles and docs were already written and only waited on a PR. |
| Auto-Deploy "After CI checks pass", not "On Commit" | A red build never goes live. |
| A workflow polling the Render API for GitHub deployments | Render only posts GitHub deployments for Blueprint services and PR previews. Moving the service to a `render.yaml` would mean re-creating its config; deploy webhooks need a paid plan. |
| `repository_dispatch` on Vercel, not `deployment_status` | `vercel-deployments.yml` already handles the dispatch. Turning on both would list every deploy twice. |
| The RLS doc commit rode on #55 instead of its own PR | It's one README bullet about the same deploy setup, and `main` needs a reviewed PR for anything. |

## Problems found

- Render already auto-deployed, but it watched `chore/compose-stack`, the only branch with the Dockerfile, which had no pushes since 2 Dec. Nothing merged since then had reached `api.rayume.com`.
- `vercel-deployments.yml` had never run once: Vercel sent no `repository_dispatch` because the event was off in the project's Git settings. The Vercel app on the org already had `contents: write`, so permissions weren't the issue.
- #55 was merged a minute before the workflow commit was pushed to its branch, so the workflow needed a follow-up PR (#56).
- The first `RENDER_API_KEY` wasn't a repository secret, so a workflow without `environment:` couldn't read it. Raul moved it.
- The Supabase MCP's confirmation for a statement containing `drop event trigger` was cancelled by the client; rerunning without the `drop` worked.
- Render API keys have no scopes: the key in GitHub can change or delete any service on the account. Accepted; only `main` pushes can use it.
- `execute_sql` only returns the last statement's rows, so multi-query checks need one combined `select`.

## Open

- **Merge #56**, then check that the push adds an **API** entry under the repo's Deployments within a few minutes. If not, read the run's log.
- **Check the client IP live** (from the last session): the code is deployed now. One wrong-password login on `https://api.rayume.com/auth/login`, then confirm the `auth.login_failed` row in `logs` has the real public IP.
- **Migrations still go by hand**: after any PR with a migration merges, one person applies it to Supabase, or the deployed code fails there (see [Deploys](../../backend/README.md#deploys)).
- `docs/job-postings-postman` holds `dde7238`, unpushed and already in `main` as `e9d546d`; the branch can be deleted.
- From the last session, still open: Cloudflare DNS-only on `@`, `www`, `api`; Google branding verification; `JWT_ISSUER` value on Render; the frontend's bullet caps and `/jobs` on `applied_on`/`sent_resume`; [`security-oauth-rate-limits`](../../todo/security-oauth-rate-limits.md).
- **Next on the plan:** `PATCH /me` behind Personal information, then `/experiences` and `/resumes`.
