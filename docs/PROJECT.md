# Rayume

> Status: **current**. What Rayume is and what it's made of. Why, and every product decision: [`direction.md`](direction.md). What's next: [`roadmap.md`](roadmap.md).

**Rayume helps juniors survive a job hunt of 100+ applications.** AI finds and writes their experience, tailors it to each job, typesets it in LaTeX, and Rayume remembers what was sent. Live at [rayume.com](https://rayume.com), free, in English and Brazilian Portuguese.

## The words we use

| Term | Meaning |
|---|---|
| Master Resume | The user's whole record: profile and experiences. Not a resume row: it's drawn from them |
| Tailoring | Writing a resume for one job, from the Master Resume |
| Version | Every change to a resume adds one; none is ever edited |
| Fit | A 0–100 score, by a model, of how well the Master Resume matches a job. Never called an ATS score |
| Fillable template | One that sets the shared body, so Rayume can write a resume in it. The other templates are samples |

## The parts

| Path | What |
|---|---|
| `frontend/` | The site: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4. Vitest and Playwright (`e2e/`) |
| `frontend/resumes/` | The LaTeX templates. `overleaf/` holds the rewritten imports; `setup.json` the fonts, sizes and margins; `words.json` the headings per language |
| `backend/` | The API: Python 3.14, FastAPI, SQLAlchemy 2, Alembic, Postgres. Also the MCP server (`/mcp`) and the render dispatcher |
| `latex-worker/` | The sandbox that compiles LaTeX. Holds no secrets |
| `extension/` | The Chrome extension: Vite, React, Manifest V3 |
| `connectors/` | What we upload to the AI apps' directories ([mcp.md](backend/mcp.md#the-app-directories)) |
| `postman/` | One request per API route |

The AI goes through OpenRouter (`backend/src/backend/ai.py`), always with structured outputs: `AI_MODEL` writes, `DECISION_MODEL` scores. Where everything runs, and where its secrets live: [`services/`](services/README.md).

## Rules that hold everywhere

- **Sign-in is ours, with no auth library.** It began as a course requirement and stays: it works and it's tested.
- **Facts come from the database, never from the model:** employers, dates, contacts, links.
- **The user never has to touch LaTeX.** They can, in Code mode.
- **Never log or measure what people write.** Usage events hold names and counts only, and only with consent.
- **A resume is in one language.** The interface's language never changes a resume.

## Languages on the site

Every page lives under `frontend/app/[lang]/` (`en`, `pt-BR`) and has one address, with no language in it. `proxy.ts` picks the language: `?lang=`, then the `locale` cookie, then the browser. Signed in, `user.language` wins. Copy sits beside its component as `copy({ en, "pt-BR" })` (`lib/i18n.ts`), so a missing translation fails the type check. Server components read it with `getLang()`, client ones with `useLang()`.

**Every new page ships in both, and you can switch from the page itself.** Check both in Playwright before calling it done.

## How we work

- Changes reach `main` only through a pull request, squash-merged: one commit, with the PR's title. No direct or force push. Raul lets Claude merge its own.
- Start each PR's branch from `main`, and don't reuse one after its merge: a squash leaves its old commits out of `main`, so they come back in the next PR.
- CI runs on every PR and push. A merge that touches `backend/` migrates the database and then deploys the API, so **a migration must work with the old code still running**. The site deploys from Vercel.
- Open work that isn't on the roadmap is a GitHub issue.
- The repository is public: nothing private about a person goes in it.
