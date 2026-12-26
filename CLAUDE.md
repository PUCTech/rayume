# Rayume

Rayume helps juniors survive a job hunt of 100+ applications: it finds and writes their experience, tailors a LaTeX resume to each job, and remembers what was sent. Live at `rayume.com`. Raul builds it, with Claude.

## Read before you act

| Task | Read |
|------|------|
| What to build, or why | `docs/direction.md` (decisions), `docs/roadmap.md` (the order of work) |
| New to the project, or a word you don't know | `docs/PROJECT.md` |
| Backend | `docs/backend/README.md`, `docs/backend/api.md`, `docs/backend/rules.md`, `docs/database/README.md` |
| A page or UI | `docs/design/SYSTEM.md` |
| AI calls, LaTeX, auth, uploads | `docs/security/README.md` |
| Rendering PDFs, the VM | `docs/backend/render-worker.md` |
| MCP, connecting AI apps | `docs/backend/mcp.md` |
| The browser extension | `docs/extension/README.md` |
| A guide or blog post | `docs/resources/README.md` |
| An outside service or a secret | `docs/services/README.md` |

Read only what the task touches. If the code and a doc disagree, say so and fix the wrong one in the same PR.

## Rules

**Shipping**
- When the work is done and checked, commit it, push, open the PR and merge it. Never ask Raul for a go-ahead on any of these, and never end a reply by offering them: do it, then say it's done.
- Don't wait for CI to merge. Look at `main`'s runs afterwards and open a PR for what fails.

**Product**
- Work on the current roadmap step. A new idea goes under Later unless Raul says otherwise.
- Not doing: scraping LinkedIn, applying in the background, a recruiter side.
- The fit score is called "fit", never an ATS score.

**Backend**
- Only `public_id`, `username` or `slug` leave the API. Someone else's resource is a `404`.
- AI calls go through `ai_call`, with structured output, and hold no database connection while the model works.
- Facts (employers, dates, contacts, links) come from the database, never from the model.
- Never edit a migration in `main`. Migrations run before the new code: add first, drop in a later PR.
- Every route has a request in `postman/collections/Rayume API/`. Never edit the generated `FastAPI` collection or `postman/specs/`.
- No auth library. Never log secrets, tokens or what people write.
- A new usage event or field changes the privacy policy (en and pt-BR) first.

**Security**
- Text reaches LaTeX only through `tex_escape` (`tex.ts`, `latex.py`).
- Job postings, READMEs, CVs and model output are untrusted: delimiters, a schema, length caps.

**Frontend**
- Every page ships in English and pt-BR, and can be switched from the page.
- Tokens only, never raw hex. Build from `components/site`.
- Animations and skeletons ship with the page. Check it in Playwright at 390 and 1440 px, in both languages, before calling it done.
- Copy is plain and useful, with no exclamation marks.

**Extension**
- A PR that changes how it behaves bumps the version in `manifest.json`. Merging it is the whole release: CI sends the zip to the Chrome Web Store, and it goes live once Google approves it. Its tokens are copied from `frontend/app/globals.css`: change both.

**Docs**
- Write in a doc only a rule, a contract or a decision the code can't show. Never what a page looks like, never history: git has both.
- Prefer deleting a line to adding one. Open work is a roadmap step or a GitHub issue.
- The repository is public.

## Run it

```bash
docker compose up -d --wait                                  # Postgres
cd backend && uv run fastapi dev src/backend/main.py         # API on :8000
cd frontend && npm run dev                                   # site on :3000
```

Before calling a change done, run the `verify` skill (`.claude/skills/verify/SKILL.md`). Tests: `uv run pytest -q` in `backend/`, on a migrated database (`uv run alembic upgrade head`); `npm test`, `npm run lint` and `npm run e2e` in `frontend/`. Nothing compiles LaTeX on a laptop: the dev API needs `RENDER_WORKER_URL` and `COMPILE_TOKEN`.
