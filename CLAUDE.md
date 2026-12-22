# Rayume

## Rule: consult the docs first, every chat

This file loads at the start of every session, including after `/clear`. Before you write code, plan, review or answer anything about the project:

1. Use the summary below to find which doc covers the task.
2. **Read that doc in full** before you act. The summary is only a map: the docs hold the contracts, limits and edge cases.
3. Read the latest session report in `docs/sessions/` (see the index in `docs/sessions/README.md`) to see what was left open.
4. If the code and a doc disagree, say so. Update the doc in the same PR that changes the behaviour.
5. Check `docs/todo/` for open items in the area you're touching. `/docs-check` logs new mismatches there.

| Task | Read first |
|------|------------|
| Anything | `docs/PROJECT.md` (scope, stack, current state) |
| Deciding what to build, or why | `docs/direction.md` (decisions; wins over `PROJECT.md`) → `docs/roadmap.md` (the order of work) |
| Backend feature | `docs/database/README.md` → `docs/backend/endpoints/<resource>.md` → `docs/backend/architecture/` → `docs/backend/rules.md` |
| A page or UI | `docs/design/README.md` |
| LaTeX rendering, AI calls, auth, uploads | `docs/security/README.md` (+ `docs/backend/architecture/render-worker.md` for rendering) |
| The browser extension | `docs/extension/README.md` (+ `docs/security/README.md` for page capture) |
| Writing a guide or blog post | `docs/resources/README.md` |
| Adding, changing or dropping an outside service, account or secret | `docs/services/README.md` (every service we use and where its secrets live) |
| Resuming work | newest `docs/sessions/YYYY-MM-DD-HHMM/README.md` |

---

## Documentation summary

### Product (`docs/PROJECT.md`)

- PUCTech university project by Raul Kolaric, Lorenzo Cunha and Thierry Nadjarian, with a ~2-month MVP window. Ship a focused MVP rather than breadth.
- **What it does:** generates ATS-friendly LaTeX resumes for tech students and early-career devs (Gen Z). AI writes and tailors the content, and the user never touches LaTeX.
- **MVP:** in-house JWT auth (GitHub, Google, LinkedIn, email, forgot-password reset by email; the directors require that no auth library is used), the Master Resume, job tailoring (web + browser extension, plus a `/jobs` notebook of saved and applied jobs), a template gallery with live previews of the user's own data, and PDF export.
- **AI** (any model on OpenRouter, `AI_MODEL`, behind `backend/src/backend/ai.py`) always uses structured JSON outputs. It does three jobs: refine/extract skills, tailor to a job, and map data to templates. A Decisions model (`DECISION_MODEL`, `job_fit.py`) scores each saved job's fit with the Master Resume, 0–100 (numbers only, never text).
- **Out of scope:** job board, recruiter tools, ATS scoring, pricing, scrapers/alerts, auto-apply. Flag the drift if a task heads toward these; don't build them.
- **Language:** user copy is English first with pt-BR. Code, commits and docs are in English. Weekly report issues are in pt-BR.
- **Languages in the frontend:** every page is under `app/[lang]/` (`en`, `pt-BR`), and `proxy.ts` picks one. One address per page on `rayume.com` (no `/pt-br`): `?lang=`, then the `locale` cookie (which follows `user.language` once signed in, `lib/auth.ts`), then the browser. The setting is Settings → Languages → Display language. Copy sits beside each component as `copy({ en, "pt-BR" })` (`lib/i18n.ts`); server components use `getLang()`, client ones `useLang()`. **Every new page ships in English and pt-BR, and you can reach both from it** (its copy, metadata and emails in both, plus the footer, a `LangSwitch` on the page, or Settings and ⌘K in the app); check both in Playwright before calling it done (`docs/design/README.md`, Motion rules). Resumes keep their own language.
- **Stack:** `backend/` uses Python ≥3.14, FastAPI, SQLAlchemy 2, Alembic, psycopg 3, uv and pytest. `frontend/` uses Next.js 16 App Router, React 19, TS, Tailwind 4 and Geist, with Vitest unit tests (`npm test`) and Playwright end-to-end tests (`npm run e2e`, `frontend/e2e/`), both run in CI. `frontend/resumes/` holds the LaTeX sample sources (Tectonic). Dev ports: Next on `:3000`, API on `:8000`.
- **Workflow:** `main` is protected (PR + 1 approval, merge commits only, no force push).
- **Current state:**
  - Frontend built, in English and pt-BR: landing, `/templates`, auth forms (wired to the API, with forgot and reset password), `/legal`, `/docs` (Markdown docs, starting with connecting an AI app and the MCP tools; `/llms.txt` and `/llms-full.txt` serve them to AI tools), `/home` (where sign-in lands: a chat that turns what you did into resume lines, `POST /chat`, with past chats, `/chats`), the `/resumes` library, the `/resumes/[id]` editor (writes on the real PDF, chat panel, Code mode).
  - Signed-in pages run on the API (`lib/api.ts`, `app/[lang]/resumes/store.ts`); the editor folds its edits back into `ResumeContent` (`app/[lang]/resumes/model.ts`). The editor's chat asks the AI for changes (`POST /resumes/{id}/changes`); the master has none.
  - Two languages: a resume switches between English and Portuguese from the editor's ••• menu, and Settings → Experience shows and corrects the Master Resume's translation.
  - Backend built: `/health`, templates, JWT auth (email, GitHub, Google, LinkedIn), forgot and reset password and email verification (emails through Resend; unconfirmed blocks nothing), `/me`, `/users/{username}`, `/experiences` (AI refine), `/resumes` (AI tailoring, versions), renders, all models, `seed.py`. Alembic migrations (baseline `initial schema`).
  - Deployed: frontend on Vercel (`rayume.com`, with Web Analytics and Speed Insights), API on Render (`api.rayume.com`), Postgres on Supabase, email through Resend (`mail.rayume.com`), LaTeX worker and dispatcher on the VM (worker at `latex.rayume.com` via Cloudflare Tunnel), render PDFs in private R2 (`rayume-renders`, 90-day expiry).
  - Live preview in production: `POST /renders/live` passes the editor's LaTeX to the worker (needs `RENDER_WORKER_URL` and `COMPILE_TOKEN` on Render). The 38 templates Rayume fills (11 set by hand, 27 rewritten Overleaf imports in `frontend/resumes/overleaf/`) set the shared body, so font, size and margins work on each.
  - Font, size and margins are saved with each version (`content.setup`); a version can hold hand-written LaTeX (`content.tex`). Over MCP an assistant switches templates, sets the style, edits the text or the LaTeX itself, and `get_resume_pdf` shows the typeset pages in Claude and ChatGPT (MCP Apps view, `mcp_view.html`).
  - **Next:** preview renders for cards and gallery, a Save for Code mode, extension API calls.

### Database (`docs/database/README.md`, accepted)

- 22 tables: `users`, `experiences`, `job_postings`, `resume_documents`, `resumes`, `resume_renders`, `templates`, `sessions`, `rate_limits`, `refresh_tokens` (old cookies only), `password_reset_tokens`, `api_tokens`, `oauth_clients`, `oauth_codes`, `logs`, `chat_messages`, `chats`, `ai_calls`, `events`, `user_skills`, `job_skills`, `master_texts`. Proposal history is in `docs/database/sketch/`; never edit another member's sketch.
- **Conventions:**
  - `uuid` PKs that never leave the backend; the API uses a 12-char `public_id` instead (templates use `slug`).
  - Every timestamp is `timestamptz`. `created_at` goes on all tables, `updated_at` on mutable ones.
  - Index every FK.
- **Auth:**
  - Access JWT: ~15 min, not stored. Use a fixed algorithm and validate `exp`/`iss`/`aud`, plus `sub` = `public_id` of a user that isn't disabled.
  - Refresh cookie: `<session id>.<secret>`, one `sessions` row per device, only hashes stored. The secret rotates; the previous one still works (a lost answer), an older one ends the session. 30 days since last use, 180 at most. Access tokens carry `sid` and die with their session.
  - Limits on tries (sign-in, codes, FAQ) go through `rate_limits.py`, counted before the check.
  - Passwords are hashed with argon2. "Forgot password" (also how a signed-in user changes or sets one) emails a 15-minute, single-use 6-digit code through Resend (`mail.py`), pasted on the same page; only its HMAC is stored, and 3 new passwords a day.
- **users:** `username` is unique on `lower()` and matches `^[a-z0-9_-]+$` (3–30 chars, reserved names blocked). `DELETE /me` sets `disabled_at` and `erase_after`: signing in within 30 days undoes it, then `cleanup.py` erases everything. No age column. `links` is jsonb.
- **experiences:** `raw_text` holds what the user typed, `data` the AI's structured output. Templates render from `data` only.
- **master_texts:** the Master Resume's words in the language (en or pt-BR) the user didn't write them in: translated once by the AI when needed (`translate.py`), kept, correctable in Settings → Experience. A resume is in one language, the job's by default, and never mixes two.
- **user_skills / job_skills:** what jobs ask for, one row per skill per user whatever the wording, checked against the Master Resume once and again when an experience changes. Names come from postings: never share them between users.
- **resume_documents / resumes:** one row per resume (title, job, `deleted_at`: back for 30 days, filter with `LIVE`), and one per version, with `unique (public_id, version)` and the highest version as current. `content` is a complete, immutable snapshot. Every change inserts a new row.
- **resume_renders:** an async queue (`queued → running → ok | failed`) deduplicated by `content_hash`.
- **Cleanup:** `cleanup.py`, run daily by the dispatcher. A new table that grows gets a rule there.
- **events:** which features people use, never what they write: names and fields only from `events.py`, only for accounts with `preferences.usage_events` true, 25 months. Questions go to the `analytics` views ("Reading it"). A new event or field changes the privacy policy (en and pt-BR) first.
- **logs:** append-only, kept 90 days. Never log secrets, tokens or resume/job content.

### API (`docs/backend/endpoints/`, draft)

- One file per resource: `auth`, `users`, `experiences`, `master-texts`, `job-postings`, `resumes`, `renders`, `templates`, `chat`, `skills`, `events`. `README.md` has the full route table.
- **Conventions:**
  - JSON with snake_case fields and only public ids. Times are ISO 8601 UTC.
  - Bearer token on private routes. The refresh token travels in an HttpOnly cookie with `Path=/auth`.
  - **Someone else's resource returns 404**, never 403. PATCH is partial. No pagination.
  - AI calls are synchronous and go through `ai_call` (`ai_calls.py`): one row each, limits (one at a time, 10 a minute, 200 a day), and no connection or lock held while the model works, so lock and read again after it. When the AI fails, return `502` and save nothing.
- **Errors:** `{"detail": ...}`, using 400, 401, 404, 409, 413, 422, 429 and 502.
- **Known schema gap:** add `resume_renders.template_id` before building the gallery previews.

### Backend rules (`docs/backend/rules.md`, current)

- A route PR is done only when the code, its tests, its endpoint doc and its Postman request agree.
- **Every route has a request** in `postman/collections/Rayume API/<Resource>/<Verb noun>.request.yaml`: the ones you add or change, and any you find missing, even if someone else added them. Never hand-edit the generated `FastAPI` collection or `postman/specs/`.
- CI skips `Test` / `Lint and build` when their folder is untouched; the Render deploy is the `Deploy to Render` job in `backend.yml`, which migrates Supabase first (secret `PRODUCTION_DATABASE_URL`). Migrations must work with the old code still running: add first, drop later.
- Run `uv run pytest -q` before pushing; say which tests need Postgres instead of skipping them.

### Backend architecture (`docs/backend/README.md`, `docs/backend/architecture/`)

- **Layout:** `src/backend/` holds `main.py` (app, CORS, routers), `routers/<resource>.py` (one `APIRouter` each, mirroring the endpoint docs), `config.py` (settings), `db.py` (engine, `Base`, `get_db`), `models.py` (tables), `schemas.py` (Pydantic shapes for jsonb columns and HTTP bodies), auth helpers (`security.py`, `auth_session.py`, `dependencies.py`) and the render pipeline (`dispatcher.py`, `compile_client.py`, `latex.py`, `signing.py`, `storage.py`: R2 when `R2_BUCKET` is set, else local disk). Imports only go downward.
- **Run:**
  ```
  docker compose up -d --wait
  cd backend && uv run fastapi dev src/backend/main.py
  ```
  Tests: `uv run pytest`.
- **Config:** pydantic-settings reads env vars, then `backend/.env`, then defaults. Add every new setting to `.env.example`. `DATABASE_URL` is required. CORS origins come from settings and must never be `*`.
- **Data layer:**
  - Validate jsonb with Pydantic before saving (`ExperienceData`, `ResumeContent`, `Link`).
  - Use `text("lower(username)")` for expression indexes, not `func.lower`.
  - Schema changes go through an Alembic migration (`uv run alembic revision --autogenerate`, then read it) committed with the model change. Never edit a migration that is in `main`.
  - When adding a column, update `docs/database/README.md` in the same PR.
- **Render worker** (worker and dispatcher deployed on the VM; the live preview goes through the API):
  - LaTeX compiles in `latex-worker/`, a sandbox that holds no secrets and has no egress. Each compile runs in a `bwrap` jail with `tectonic --untrusted -C` and prlimits.
  - The editor's live preview (~0.3 s per keystroke) is `POST /renders/live` in the API, which checks the user and their rate and passes the LaTeX to the worker. Its fonts and sizes come from `frontend/resumes/setup.json`, which the worker image caches at build (`latex-worker/warm/variants.py`).
  - The dispatcher (`python -m backend.dispatcher`, DB access) claims queued renders, calls the worker and stores the PDFs (R2 in production) behind signed `/files/{token}` URLs. In production both run on the VM (`backend/deploy/`); the worker is `https://latex.rayume.com`, and the dispatcher reaches it through its socket.
  - Nothing compiles on a laptop: `next dev` uses `POST /renders/live` too, so the dev API needs `RENDER_WORKER_URL` and `COMPILE_TOKEN`.

### Design system (`docs/design/README.md`, accepted)

- **Look (Editorial, `docs/design/SYSTEM.md` wins over README):** calm and editorial: warm paper, ink, Geist Serif titles, Geist Sans text, 1px hairlines, white cards, one ultramarine used only where something happens. Light by default; dark only when chosen in Settings. Build from `components/site` (Container, Section, SectionHead, Button/ButtonLink, Card, Reveal, Stagger, Counter, useStill, keepLast).
- **Tokens:** only these, never raw hex.
  - `paper #F4F0EA`, `ink #161B22`, `mist #E9E3D9`.
  - `accent #4338F5` for fields. White text only; ink on accent fails contrast.
  - `accent-deep #271BF4` for buttons with white text.
  - `accent-text #180BEA` for small accent text.
  - Status only: `error #C2362B` / `error-text #9A1F1A`, `warning #B26A00` / `warning-text #7A4700`, `success #1E7B52` / `success-text #135C3C`; info is the accent. Words use the `-text` shade, never white on `warning`, never colour alone.
- **Type:** Geist Serif (one weight, no italic) for titles (`font-heading`), Geist Sans for everything else. Sentence case, no eyebrows or uppercase labels. Every heading gets a `ch` width and is checked at 390/768/1024/1440 in en and pt-BR for single-word lines (`keepLast`, `\u00a0`).
- **Layout:** `max-w-6xl`, `px-4 sm:px-6`, `py-28 lg:py-36`, left-aligned. Grids start at `grid-cols-1`.
- **Responsive:**
  - `lg` switches compositions. Build a separate phone version instead of squeezing desktop.
  - Never scroll sideways. On phones, the hero must fit on the first screen.
  - Inputs use 16px text on mobile, and touch targets are 44px tall.
- **Glass:** only the floating nav pill and things floating over a product picture. Never on flat paper cards. No gradient blobs, no glows. The landing's background art is dither (`SYSTEM.md`, Dither).
- **Shape:** every interactive element is a pill; containers are `rounded-card`. Elevation is `shadow-card` (hairline) or `shadow-float` (menus, dialogs), never a hand-written shadow. Flat buttons, no decorative glows. Headings use `text-display`, `text-section` or `text-title`.
- **Buttons:** `ButtonLink`/`Button` from `components/site`: primary `bg-accent-deep` for the one main action, secondary white with a hairline, ghost. Labels are 1–3 word verbs, no arrows.
- **Every new page or component** ships with smooth animations and skeletons already in, and is checked responsive (390 px and 1440 px) before it's done.
- **Motion:** one vocabulary (`components/site/motion.tsx`): one big moment per page, 14px reveals on a third to a half of sections, motion that answers the user. Reduced motion renders the same element at its final frame (never swap a motion element for a plain one). Pause loops off screen.
- **Copy:** plain and direct, a little sassy about competitors, never about the user. No exclamation marks.
- **Accessibility:** every pair passes AA. Focus ring is 2px `accent-text`.
- **Build approach:** Tailwind first, server components by default. Reuse the existing class strings; add no new colours, fonts or radii.

### Security (`docs/security/README.md`, draft)

- **LaTeX injection:**
  - Every string reaches a template through one `tex_escape`: `tex.ts` in the frontend and `tex_escape` in the backend. Never concatenate user text into TeX.
  - The API stores http(s) links only; `href` in both escapers allows http(s), mailto and tel, percent-encoded for `\href`.
  - The sandbox is the backstop. Compile logs are never returned.
- **Prompt injection** (job postings are untrusted, and so is model output):
  - Facts (employer, dates, contacts, links) are copied from the DB, not the model. Reject unknown `experience_ids`.
  - Strip new URLs, emails and phone numbers from model text.
  - JSON schema + Pydantic validation with length caps. Wrap untrusted text in delimiters.
  - Rate-limit AI routes and set `max_output_tokens`.
- **Usual web threats:** 404 against IDOR, a strict JWT, cookie-only refresh tokens, `oauth_state` checks, no `dangerouslySetInnerHTML` (except the editor field behind `safe`), byte-checked uploads, no fetching of user URLs (SSRF), signed URLs.
- Review checklists for render-worker PRs and AI-call PRs are at the end of the doc.

### Browser extension (`docs/extension/README.md`, draft)

- `extension/`: Vite, React 19, Tailwind 4, Manifest V3, 600 px popup, in the account's language (`src/i18n.ts`). On a LinkedIn job, or any page with a JSON-LD `JobPosting`: job card → Save for later or Tailor my resume → working animation → preview, Download PDF and a chat for changes. A "Tailor with Rayume" pill on known job sites (`src/page.ts`) and an optional side panel (`panel.html`), both switched in Settings → Extension.
- Reads the job from the open tab (`src/capture.ts`, `activeTab` + `scripting`: LinkedIn's visible text, else the JSON-LD). Its settings live on the site (Settings → Extension, `users.preferences`); the popup's gear only opens that page, then saves, tailors and changes resumes through the API. A service worker (`src/background.ts`) does every call and keeps each job's state in `chrome.storage.local`, so closing the popup loses nothing. It signs in with the site's refresh cookie; the API's 10 s refresh grace window covers racing a site tab. Open items are the `extension` rows in `docs/todo/`.
- Tokens are copied from `frontend/app/globals.css` into `extension/src/styles.css`; change both. Released automatically as a GitHub Release (`extension-v<version>`) when a merge to `main` changes the version in `manifest.json`. **A PR that changes the extension bumps that version.**

### Docs to-do (`docs/todo/README.md`)

- One file per mismatch between code and docs (contradiction, missing column/route/doc, scope drift, security gap), written by `/docs-check`. Resolve an item in the same PR that fixes it, then delete its file and its index row.

### Sessions (`docs/sessions/README.md`)

- One report per working session at `docs/sessions/YYYY-MM-DD-HHMM/README.md`, written from the template there, with a row added to the index. Reports record why decisions were made and what's left to do.
