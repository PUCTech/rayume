# Session 2026-12-02-1424

> Branch: `feat/alembic-supabase` (Lorenzo's PR [#51](https://github.com/PUCTech/rayume/pull/51)) · Commits: `203a8b6` · Author: raulkolaric

## Summary

Reviewed Lorenzo's PR #51 (Alembic migrations and the shared Supabase database) with the pr-reviewer agent and submitted the review as a comment. Lorenzo then asked for the fixes to be made directly, so they went onto his branch: working `stamp` steps, migrations in CI, and the `.env.example` comments the PR had deleted. Also made an image of every API route, built and left, to share on Discord.

## Done

- **PR #51 review** ([review](https://github.com/PUCTech/rayume/pull/51#pullrequestreview-6155556361)), four inline comments in pt-BR plus a general comment, submitted as **Comment** (no blockers). The agent tested it on a throwaway Postgres 18: `upgrade head`, a clean `alembic check`, `downgrade base` with nothing left over, `upgrade head` again, and `pytest` 171 passed. The migration matches [`docs/database/README.md`](../../database/README.md).
- **Fixes on #51** (`203a8b6`):
  - [`backend/README.md`](../../../backend/README.md): adopting a `create_all` database is now `stamp head`, then `check`, then `stamp base` to undo if the check lists anything. Old local databases are reset, or stamped and then checked, never stamped blind (setup step 4 and troubleshooting). The README says `JWT_SECRET` and `FILE_URL_SECRET` ship placeholders, and `FILE_URL_SECRET` is in the variables table.
  - [`data-layer.md`](../../backend/architecture/data-layer.md): the same stamp + check rule.
  - [`backend/.env.example`](../../../backend/.env.example): the CORS, `iss`/`aud` and token-lifetime comments are back.
  - [`.github/workflows/backend.yml`](../../../.github/workflows/backend.yml): `alembic upgrade head && alembic check` instead of `create_all`.
  - PR description: the same stamp order.
- **Checks:** on a fresh throwaway database, `alembic upgrade head`, then a clean `alembic check`, then `pytest` 171 passed (with rate limits on).
- **Outside the repo:** an image of all 40 routes (17 built, 1 partial, 22 left: experiences, job postings, resumes), drawn from the table in [`endpoints/README.md`](../../backend/endpoints/README.md) and rendered with headless Chrome for Discord. The routers in the code match that table.

## Decisions

| Decision | Why |
|----------|-----|
| Submit the review as Comment, not Request changes | Nothing blocked the merge: the migration was correct, only the docs and CI were wrong. |
| Make the fixes on Lorenzo's branch | He asked for it; it was faster than a second review round. |
| Reset old local databases rather than stamp them | `stamp head` checks nothing: a database made before the renders PR (no `template_id`) stamps fine and keeps the old shape. |
| Stamp before `check` on Supabase | Without `alembic_version`, `check` always fails with "Target database is not up to date", so it can only compare after the stamp; `stamp base` undoes it. |
| `alembic check` in CI | Otherwise a model change without a migration passes CI. |
| Keep the `.env.example` placeholders and fix the README instead | Deleting them would make a fresh clone fail on start; the README text was what was wrong. |

## Problems found

- The PR's adoption steps couldn't work: they ran `alembic check` on a database with no `alembic_version`, which always fails.
- A blind `stamp head` on an old `create_all` database hides a missing column (`resume_renders.template_id`); the agent reproduced it.
- The README said the API won't start without `JWT_SECRET`, but `.env.example` ships one.
- The GitHub MCP server didn't connect; `gh` and Playwright covered it.
- Two rate-limit tests fail locally only because `backend/.env` has `RATE_LIMITS_ENABLED=false`. Not a bug.

## Open

- **Conflict between #50 and #51:** both rewrite the same CI step. If #51 merges first, the merged step in #50 should become `uv run alembic upgrade head && uv run alembic check && uv run pytest`.
- **Supabase:** its `resume_renders` still has the old shape. Run the `ALTER TABLE` from [`docs/database/README.md`](../../database/README.md), then one person runs `stamp head` and `check`. Nothing was run against it this session.
- `pool_size=5` / `max_overflow=5` in [`db.py`](../../../backend/src/backend/db.py) not checked against the Supabase pooler's connection limit.
- `postman/documents/New Document.md` still says to use `create_all` and that there are no migrations.
