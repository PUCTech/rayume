# Session 2026-12-05-2356

> Branch: `docs/job-postings-postman` · Commits: none (this report only) · Author: raulkolaric

## Summary

Followed [render.com/agents.md](https://render.com/agents.md) to check the Render setup for Claude Code, then found out why `rayume-api` on Render never came up. Added Supabase's hosted MCP server to the repo and checked `docs/todo/` for anything that has to happen before Render is wired to the database. Nothing on Render was changed.

## Done

- **Why the Render deploy fails:** both deploys of `rayume-api` (Dec 2, branch `chore/compose-stack`, commit `a89b045`) ended `update_failed`. At startup `Settings` raises `ValidationError: 3 validation errors`: `DATABASE_URL`, `JWT_SECRET` and `FILE_URL_SECRET` are missing. The service only has `API_PUBLIC_URL`, `CORS_ORIGINS`, `FRONTEND_URL` and `JWT_ISSUER`.
- **Supabase MCP:** [`.mcp.json`](../../../.mcp.json) (new, not committed) adds `supabase` → `https://mcp.supabase.com/mcp` over HTTP with OAuth. No token on disk, so the file is safe to share with the team.
- **To-do check** ([`docs/todo/`](../../todo/README.md)): no item blocks connecting a database. [`security-proxy-client-ip`](../../todo/security-proxy-client-ip.md) and [`security-oauth-rate-limits`](../../todo/security-oauth-rate-limits.md) block deploying the API publicly: behind Render's proxy, the per-IP limits would count the proxy. [`contradiction-cleanup-jobs`](../../todo/contradiction-cleanup-jobs.md) could later run on Supabase's `pg_cron`.
- **Outside the repo:** the Render plugin and its skills were already installed and enabled in [`.claude/settings.json`](../../../.claude/settings.json). `list_workspaces` returns one workspace (`rkolaric`), which is the procedure's definition of done. Nothing was installed or edited for Render.

## Decisions

| Decision | Why |
|----------|-----|
| Didn't copy `backend/.env` to Render as asked | It's a dev file: `DATABASE_URL` points at `localhost:5432`, `RATE_LIMITS_ENABLED=false`, and the OAuth redirects go to localhost. Copied as-is, the API would still crash on the DB connection and run with rate limits off. Each env update also triggers a deploy. |
| Supabase's hosted MCP with OAuth, at project scope (`.mcp.json`) | It's the official server. OAuth keeps the token off disk, and project scope gives the whole team the same setup. The Supabase CLI isn't logged in, so a token-based setup would have needed a secret anyway. |
| Not pinned to a project (`project_ref`) yet | No project was known when it was added. Once signed in, scope it to the one project, and consider `read_only=true`. |
| Render → Supabase through the session pooler (port 5432) | I believe the direct connection is IPv6-only and Render can't reach it. The transaction pooler (6543) doesn't work well with psycopg's prepared statements. [`.env.example`](../../../backend/.env.example) already says to use the session pooler. |

## Problems found

- I first offered to create a Render Postgres. That was wrong: the team already shares a Supabase database (Lorenzo's #51, [session 2026-12-02-1424](../2026-12-02-1424/README.md), [backend README](../../../backend/README.md#using-the-shared-supabase-database-optional)). I only saw this while writing this report.
- Render deploys from `chore/compose-stack`, which isn't merged into `main`, so `main` has no `backend/Dockerfile`. Its `CMD` runs `fastapi run` and no migrations, so the schema has to be applied separately.
- The Supabase CLI here is 2.48.3 (3.5.0 is out) and not logged in.

## Open

- **Finish the MCP setup:** restart Claude Code, approve the `supabase` server, then `/mcp` → supabase → Authenticate. Check the connection, pin `project_ref` in [`.mcp.json`](../../../.mcp.json), and commit it.
- **Use the existing shared Supabase project** instead of creating one. The [2026-12-02 open items](../2026-12-02-1424/README.md#open) still apply: its `resume_renders` has the old shape (run the `ALTER TABLE`, then `stamp head` and `check`), and `pool_size=5` / `max_overflow=5` in [`db.py`](../../../backend/src/backend/db.py) hasn't been checked against the pooler's connection limit.
- **Render env vars**, set without `replace` so the existing four stay: `DATABASE_URL` (session pooler, URL-encoded password), new prod `JWT_SECRET` and `FILE_URL_SECRET` (not the dev ones), `GEMINI_API_KEY` and `GEMINI_MODEL`. The OAuth clients need prod redirect URIs on `rayume-api.onrender.com` before their keys are useful. Leave rate limits on.
- **Branch:** decide whether Render keeps deploying `chore/compose-stack` or the Dockerfile gets merged and Render moves to `main`.
- **Before going public:** fix the two security to-dos above.
- **Health check:** `healthCheckPath` is empty on Render; `/health` exists.
