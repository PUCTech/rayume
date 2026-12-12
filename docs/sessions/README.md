# Sessions

> Status: **current**. One report per working session, written on request at the end of it. Product context: [`../PROJECT.md`](../PROJECT.md).

A session report records what a session achieved, why things were decided the way they were, and what's left. Commits say *what* changed; these say *why*, and what to pick up next.

## Naming

Each session is a folder named after the local date and time (24h) the report was written:

```
docs/sessions/YYYY-MM-DD-HHMM/README.md
```

e.g. `2026-11-12-1129/`. Sortable, readable, and unique to the minute. Screenshots or other files for that session go in the same folder.

## Template

```markdown
# Session YYYY-MM-DD-HHMM

> Branch: `<branch>` · Commits: `<first>`..`<last>` · Author: <name>

## Summary

Two or three sentences: what the session set out to do and where it ended.

## Done

- What was built or changed, with links to code and docs.

## Decisions

| Decision | Why |
|----------|-----|
| ... | ... |

## Problems found

Bugs caught, wrong assumptions, things that didn't work.

## Open

- Left for next time, with enough context to start without rereading the session.
```

## Index

| Session | Branch | Summary |
|---------|--------|---------|
| [`2026-11-12-1130`](2026-11-12-1130/README.md) | `feat/backend-db` | Local Postgres, SQLAlchemy models for the full schema, CORS, backend docs reorganised |
| [`2026-11-12-2036`](2026-11-12-2036/README.md) | `feat/backend-db` | Backend README for interns (setup, Windows, file guide), schema verified, templates seeded |
| [`2026-11-13-2150`](2026-11-13-2150/README.md) | `feat/frontend-polish` | Signup confirm password; edit-the-PDF resume editor; `/resumes` home replaces `/app`; templates and landing redesign |
| [`2026-11-13-2306`](2026-11-13-2306/README.md) | `feat/frontend-polish` | Editor as one document: caret across the page, save as you write, bold/italic/underline, toolbar with font/size/margins; content form and chat as collapsible panels; links |
| [`2026-11-14-1334`](2026-11-14-1334/README.md) | `feat/frontend-polish` | Rayume as an assistant-ui chatbot; Experience management (any job removable, date order, settings page); CodeMirror Code mode; live rendering ~3.5x faster; link previews; render worker design; PR #16 |
| [`2026-11-16-2103`](2026-11-16-2103/README.md) | `feat/resume-editor-ux` | Editor: nothing typed is lost, page at real size, one save status, add/remove for links and entries, month-pill dates, bullets move on the page; auth pages redesigned with rotating ray photos; a typing bug in new bullets left open |
| [`2026-11-17-1457`](2026-11-17-1457/README.md) | `feat/resume-editor-ux` | Editor follow-ups finished; `/jobs` for saved and applied jobs with real companies and a two-pane job popup; tailoring opens on proposals to review; status colours for errors, warnings and successes |
| [`2026-11-19-1356`](2026-11-19-1356/README.md) | `feat/polish` | Reviewed #25 email auth (7/10), 13 auth tests, Postman auth flow, four auth to-dos, API build order, PR #26 |
| [`2026-11-19-1435`](2026-11-19-1435/README.md) | `feat/polish` | Postman on its v12 Native Git layout: one request per route, collection bearer auth with auto-refresh, OpenAPI import; richer FastAPI spec; local `JWT_SECRET` fix |
| [`2026-11-19-1717`](2026-11-19-1717/README.md) | `ci/github-actions`, `feat/auth-rate-limit` | First GitHub Actions (backend tests, frontend lint/build), PR #27 merged; per-IP rate limits on login and register, fragile auth tests fixed, PR #28 |
| [`2026-11-19-2333`](2026-11-19-2333/README.md) | `feat/auth-rate-limit` | `/resources`: six guides and six posts, geometric covers, first-guide preview with a compact list, motion that answers the reader, no one-word lines; dark mode behind a developer flag; authoring guide |
| [`2026-11-19-2343`](2026-11-19-2343/README.md) | `chore/next-security-upgrade` | Next 16.4.6 security upgrade, patched backend deps (pyasn1, dnspython, opentelemetry), npm and pip audits clean |
| [`2026-12-01-1518`](2026-12-01-1518/README.md) | `feat/github-signup-frontend` | Thierry's #48 finished (nits, Postman, config docs) and merged in; frontend auth wired end to end, PR #49; built routes marked; ten-agent doc review, eleven new to-dos |
| [`2026-12-02-1424`](2026-12-02-1424/README.md) | `feat/alembic-supabase` | Reviewed Lorenzo's #51 (Alembic, Supabase) and fixed it on his branch: working stamp steps, migrations checked in CI, env comments restored; all-routes image for Discord |
| [`2026-12-04-2139`](2026-12-04-2139/README.md) | `docs/job-postings-postman` | Checked Thierry's #52 (job postings); PR #53: Postman folder with demo sign-in, real examples and a real posting, seeded demo jobs, endpoint docs filled in; Gemini working locally |
| [`2026-12-05-2356`](2026-12-05-2356/README.md) | `docs/job-postings-postman` | Render deploy fails on three missing env vars; Supabase hosted MCP added to `.mcp.json` (OAuth, not yet signed in); to-dos checked, none block the DB link |
| [`2026-12-06-0108`](2026-12-06-0108/README.md) | `docs/job-postings-postman` | Supabase rebuilt from Alembic; job applications on `job_postings`; experience caps; render queue and client IP fixes; `rayume.com` and `api.rayume.com` in production; OAuth apps |
| [`2026-12-06-0136`](2026-12-06-0136/README.md) | `chore/compose-stack`, `ci/render-deployments` | Job-applications migration on Supabase; RLS trigger for new tables; Render deploys from `main` after checks (PR #55); Vercel and Render deploys on GitHub Deployments (PR #56 open) |
| [`2026-12-06-0143`](2026-12-06-0143/README.md) | `ci/render-deployments` | #56 deadlocked with Render's check gate; the workflow now starts the deploy after Backend passes (PR #57); Render Auto-Deploy must go Off |
| [`2026-12-06-1515`](2026-12-06-1515/README.md) | `ci/render-deployments` | CI skips untouched sides (PR #59); LaTeX worker live on `openbot-vm` at `latex.rayume.com`; render PDFs in private R2 bucket with 90-day expiry (PR #60 open); dispatcher still needs a home |
| [`2026-12-12-1349`](2026-12-12-1349/README.md) | `feat/templates-api`, `docs/production-data-rules` | Gallery from the API with 316 Overleaf imports; four production breakages (blank cards, fake PDFs, renamed files, Overleaf 429) fixed with `pdf_url`, R2-hosted PDFs, tags and search; rules for changing production data |
