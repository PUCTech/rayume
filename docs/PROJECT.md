# Rayume: Project Context

> AI-oriented brief. Read this first to understand what Rayume is, what we are building, and what is in or out of scope.
> Source of truth for the product pitch: `README.md` (Portuguese). This file restates it for agents, in English.
> Last updated: 2026-12-01.

## What we are

- A university project (PUCTech) built by a 3-person team: Raul Kolaric, Lorenzo Cunha, Thierry Nadjarian.
- Delivery window: **~2 months** for the MVP. Favor shipping a focused, working MVP over breadth.
- Target audience: **English-speaking tech students and early-career developers (Gen Z) looking for their first or next tech job**. User-facing copy is written in **English first**, with a **pt-BR translation**. Code, identifiers, commits and these docs are in English.

## The problem

Tech students and professionals struggle to present their experience, projects and skills in clear, professional resumes. Soft skills (communication, collaboration, leadership) get lost when a resume only lists technical knowledge.

Existing options force a trade-off:
- **Canva / Word / Google Docs / Notion**: easy, but poor ATS parsing (Canva, Notion) or generic layouts, and all writing is manual.
- **Overleaf (LaTeX)**: great typography, but requires coding and doesn't help with content.
- **Generic LLMs (ChatGPT)**: produce unstandardized text that still has to be formatted from scratch.

## The objective

**Rayume generates professional, ATS-friendly LaTeX resumes for tech people, using AI to write and tailor the content. The user never touches LaTeX.**

Differentiators:
1. LaTeX typographic quality with zero code.
2. AI specialized in tech careers that surfaces **both hard and soft skills** from real projects.
3. **Live preview gallery**: every template is rendered with the user's own data at the same time, so comparing layouts takes no rework.

## MVP features (in scope)

1. **Auth**: login via GitHub, Google and email. **JWT is implemented in-house, with no auth library**: the directors require it for learning purposes. Access + refresh tokens with rotation and reuse detection; see [`database/README.md`](database/README.md#auth-in-house-jwt).
2. **Master Resume** (Currículo Mestre): one central profile with experiences, education and projects. AI helps write entries and extract hard/soft skills.
3. **Job tailoring** (web + browser extension): capture a job description and generate a version of the resume tailored to it from the Master Resume. The saved jobs form a notebook at `/jobs`: the user marks the ones they applied to, the day, and the resume they sent. It never lists jobs they didn't save, fetches a posting's link, scores a resume or applies.
4. **LaTeX template gallery**: search plus live preview rendered with the user's real data.
5. **PDF export**: LaTeX compiled transparently in the background into a clean, ATS-ready PDF.

Platforms: responsive web app plus a companion browser extension.

## How AI is used

LLM calls go through the API with **structured outputs (JSON schemas)**, never free-form text that gets parsed by hand. There are three uses:

1. **Refine and extract**: rewrite a raw experience or project with a focus on impact and results, and tag hard and soft skills.
2. **Tailor**: match job requirements and keywords against the Master Resume, pick the most relevant projects, and adjust the summary and terminology.
3. **Map to templates**: condense user data into a standardized JSON shape per template, respecting each template's sections and space limits, so the engine can fill and compile any LaTeX layout without breaking it.

## Out of scope (do not build)

Rayume is **candidate-only**. It is not a job board, a professional social network, or a recruiting tool for companies.

Future ideas, **not MVP**:
- Internal ATS / resume scoring against a job
- SaaS plans and pricing
- Job scraper and alerts
- Auto-apply to jobs
- Predictive success classifier

If a task drifts toward any of these, flag it instead of implementing it.

## Docs map

| Doc | Status | What it answers |
|-----|--------|-----------------|
| This file | current | What Rayume is, scope, stack |
| [`database/README.md`](database/README.md) | accepted | Tables, auth rules, versioning, renders, logs |
| [`backend/README.md`](backend/README.md) | draft | How the backend is built and run; links to every API route |
| [`backend/endpoints/README.md`](backend/endpoints/README.md) | draft | Every API route, parameters, errors |
| [`design/README.md`](design/README.md) | accepted | Colours, type, glass, components; the style for every page |
| [`security/README.md`](security/README.md) | draft | Threat model: LaTeX injection, prompt injection, review checklists |
| [`todo/README.md`](todo/README.md) | current | Where code and docs disagree, or a feature needs a column/route the docs lack |
| [`sessions/README.md`](sessions/README.md) | current | What each working session achieved, decided and left open |

Building a backend feature: read the schema, then its endpoint file. Building a page: read the design system first. Touching rendering or AI calls: read the threat model.

## Current stack (as of November 2026)

Monorepo:

| Path | What |
|------|------|
| `backend/` | Python ≥3.14, FastAPI, SQLAlchemy 2, Alembic (migrations), psycopg 3 (PostgreSQL), pydantic-settings, `google-genai` (Gemini, the fallback LLM) and OpenCode's OpenAI-compatible API over `httpx` (DeepSeek Flash, tried first when `OPENCODE_API_KEY` is set), both behind `ai.py`. Managed with `uv`. Tests: pytest. |
| `frontend/` | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 (theme tokens and glass utilities in `app/globals.css`), Geist Sans + Geist Serif (`geist`). `pdfjs-dist` for the PDF viewer and editor; `@base-ui/react`, `react-resizable-panels`, `motion` and `lucide-react` in the editor. Vitest for unit tests (`npm test`, run in CI). |
| `frontend/resumes/` | LaTeX sources of the sample resumes shown on the site, built with Tectonic and rendered by `render.py` (`uv`, PyMuPDF) into `frontend/public/resumes/`. In development, `app/api/render` compiles them on request with the local Tectonic (404 outside `next dev`). |
| `latex-worker/` | The sandboxed LaTeX compile server (image, `fly.toml`, VM deploy files). Holds no secrets and is reached with a compile token; see [`backend/architecture/render-worker.md`](backend/architecture/render-worker.md). |
| `backend/deploy/` | Compose file and env examples that run the render dispatcher on the VM beside the LaTeX worker. |
| `postman/` | API collection plus local environment. |
| `docs/` | Agent-facing docs (see the docs map above). |

Local dev: Next on `:3000`, FastAPI on `:8000` (CORS is already configured for this).

## How we work

- **`main` is protected** (a requirement from the directors) by the `main-ruleset` repository ruleset:
  - every change goes through a **pull request with 1 approval**; approvals are dismissed when new commits are pushed, and review conversations must be resolved;
  - **force pushes and deleting `main` are blocked**;
  - only merge commits are allowed.
  - A direct push to `main` is rejected ("Changes must be made through a pull request"). Branch first, then open a PR.
  - Organization admins can still bypass the approval inside a PR.
- **CI** (GitHub Actions, `.github/workflows/`) runs on every PR and every push to `main`:
  - **Backend / Test**: `uv sync --locked`, create the tables in a Postgres 18 service, `uv run pytest`;
  - **LaTeX worker** (only when `latex-worker/` changes): builds the worker image and runs its tests;
  - **Frontend / Lint and build**: `npm ci`, `npm run lint` (only errors fail it), `npm run build` (also type-checks).
  - **Extension / Build** (only when `extension/` changes, not required): `npm ci`, `npm run build`. A tag `extension-v<version>` publishes the zip as a GitHub Release ([`extension/README.md`](extension/README.md#ci-and-release)).
  - Each folder's job is skipped when its folder is untouched (a `changes` job). They are required checks, and a skipped job reports success.
  - The backend deploys from CI: the `Deploy to Render` job in `backend.yml` runs after `Test` on pushes to `main` that touch `backend/`. Render's own auto-deploy stays Off. The frontend deploys through Vercel's git integration (a preview per PR).
- **Weekly report:** at the end of each week, a GitHub issue in **pt-BR** summarizes what reached `main` (merged PRs, key diagrams and designs, next steps). The first one is [#6](https://github.com/PUCTech/rayume/issues/6) (2 to 8 November 2026).

## Current state

- **Decided:** the database schema, the API surface (draft) and the visual design.
- **Built, frontend:**
  - `/`: the landing page (lens hero, prism glass on the nav, band cards and buttons, an "Edit it like a document" section).
  - `/templates` and `/templates/[id]`: the gallery with search, filters and a pdf.js viewer; "Use this template" goes to `/signup?template=…`.
  - `/login`, `/signup` and `/legal/*`. The auth forms call the API: email sign-in and sign-up, GitHub and Google, connecting a provider to an existing account, and Sign out in the account menu (client in `lib/auth.ts`). The access token stays in memory; the signed-in pages still read and write localStorage.
  - `/resources`: six guides (`/resources/resume-guide`, `github-profile`, `ats-checklist`, `applications`, `interview-prep`, `first-offer`) and a blog (`/resources/blog`, `/resources/blog/[slug]`), written as data in `app/resources/articles/` and `posts/` (how to add one: [`docs/resources/README.md`](resources/README.md)) against the contract in `content.ts` and `parts.tsx`. The index opens on a fading preview of the first guide beside a sidebar list of all six. One article page for all of them (contents on the side on `lg` marking the section in view, a reading progress bar, breadcrumbs, sources, keep reading, a call to sign up); checklists tick and remember in localStorage. Linked from the footer.
  - `/onboarding`: right after signup (email, or GitHub/Google from the signup page), a page of its own: one story-shaped card on desktop, the whole screen on phones, with a bar per step across the top that fills as each opens (a done bar goes back to its step) and a close button that leaves for `/resumes`. Four routes, all on the API: `about` (profession, phone, city, `PATCH /me`; skippable), `cv` (a PDF read to text in the browser with pdf.js, never uploaded, or pasted text; skippable), `template` (Classic or Modern, the two the backend typesets; the other four show as coming soon) and `refine`, which imports the CV (`POST /experiences/import`), has Gemini write a resume from the experience (`POST /resumes`), typesets it (renders) and shows the PDF with Download. Each step is remembered in the tab, so Try again or a reload never imports twice. The resume it makes doesn't show in `/resumes` yet, which is still the localStorage demo.
  - `/resumes`: the signed-in home, a grid of resumes with the Master Resume first, new and tailored resumes, saved jobs. `/app` redirects here.
  - `/resumes/[id]`: the editor. You write on the real LaTeX PDF (one caret across the page, bold/italic/underline in bullets, Alt+↑/↓ moves a bullet within its entry, save while typing and on leaving, Esc keeps what was typed, undo), the resume renamed in place from its title with the save status beside it (`Saving…`, then `Saved`, its icon turning while the PDF is typeset), with a toolbar (font, size, margins that say their size, symbols, and Ask Rayume, ⌘J, which quotes the bullet the caret is in into the chat), a collapsible content form on the left (links labelled Email, Phone or Link by their text; links, jobs, projects, schools, certifications and skill lines put on and taken off, a section's heading leaving the PDF with its last entry and coming back with the next; a job's dates picked as month pills; in its bullets Enter splits or adds one, Backspace in an empty one removes it, Alt+↑/↓ moves it) and a collapsible Rayume chat on the right, folded from the bar's Rayume button. Below `lg` each panel opens over the whole width, one at a time. The page is shown at its real size (100% is the sheet's 816 CSS px), fitted to the width on opening, never above 100%, with a blank sheet in its place until it's drawn; after that it keeps its size whatever the panels do, scrolling sideways inside its box when wider, and refits to a window resize until you zoom yourself (the zoom's middle button fits it again). Changes are written into the LaTeX and re-typeset through the dev-only `/api/render`.
  - `/jobs`: the user's own saved and applied jobs, a localStorage demo seeded from the demo postings. Four counts worked out from the list (Saved, Applied, This week, Tailored), a GitHub-style grid of activity by day over six months and applications per week over eight, Saved and Applied tabs in the URL, a row per job with its date and whether a resume was tailored or sent, Mark as applied in a popover (the day, and which resume was sent) with Undo, Save a job and Edit in a dialog with the API's fields, and a job opening in a large dialog (`?job=`) with its requirements and description beside the resume as a page. `/resumes` and `/jobs` share one app bar, whose initials open the account menu (Personal information, Experience, Help and legal, Sign out). The API can now hold the applied day and the sent resume (`applied_on`, `sent_resume` on [`job-postings`](backend/endpoints/job-postings.md)); the page isn't wired to it yet. The demo jobs are real companies' names on invented postings; Lucas and his employers stay fictional.
  - `/resumes/[id]/tailor`: tailoring a new resume to a job, from every Tailor entry point (`/jobs` rows and the job dialog, `/resumes`' New resume menu and saved jobs). A loading screen ticks through Rayume's steps (Edit it myself skips to the editor), then Rayume's chat opens with its proposals, beside Resume and Job tabs (the resume typeset again after each accepted change, dev only; the job's requirements and description): each a bullet's before and after, to replace or skip, plus Accept all; accepted ones go into the resume's document, so the editor opens on exactly those. Scripted in `app/workspace.tsx` (`tailoring`): it only rewrites existing bullets by id, takes no facts from the posting and leaves the job's missing skills unclaimed; a job with no keywords gets no proposals. `?fail=1` shows the failure state. Coming back shows the chat, not the loading. A demo of `POST /resumes` with `job_posting_id`, which as written returns a finished resume with no review step: see [`todo/missing-endpoint-tailoring-proposals.md`](todo/missing-endpoint-tailoring-proposals.md).
  - `/settings/experience`: your experience on the API (`/experiences`): one section per type, a new entry's fields filled in by hand (no AI call), fields that save themselves, move up and down, Rewrite with Rayume (`/refine`, once the entry has a description in your own words) and remove. Signed out, it sends you to sign in. The master resume's editor still keeps its own copy in localStorage, so the two differ until `/resumes` is wired.
  - `/settings/profile`: Personal information, the fields `PATCH /me` takes with its limits and reserved usernames, a localStorage demo. The email shows but can't change (the API can't verify one yet); the language is stored, though there's no pt-BR copy yet.
  - The browser extension (`extension/`), working against the API: on a LinkedIn job it reads the job from the tab, saves it (`POST /job-postings`) or tailors a resume to it with Gemini (`POST /resumes`), shows the real PDF, downloads it, and changes it through a chat (`POST /resumes/{id}/changes`). It signs in with the site's session, and a service worker keeps the work going when the popup closes. Not on the Chrome Web Store yet: see [`extension/README.md`](extension/README.md).
  - Dark mode behind the developer flag `NEXT_PUBLIC_FLAG_DARK_MODE` (off by default; follows the system, no toggle): see [the design doc](design/README.md#dark-mode-flagged).
  - Everything else signed-in is a demo: resumes and edits live in localStorage and the chat is scripted, until the API has the routes.
- **Built, backend:** `GET /health`, `GET /templates`, `GET /templates/{slug}`; in-house JWT auth (email, GitHub, Google, refresh rotation with reuse detection); `GET/PATCH/DELETE /me` and `GET /users/{username}`; `/experiences` (CRUD, `PUT /experiences/order`, Gemini structuring `raw_text` on create and `/refine`, and `/import` turning a whole CV into entries); `/resumes` (Gemini writes version 1 from the Master Resume, tailored when given a job posting, plus rename, delete, versions, restore and regenerate); renders (`POST` and `GET /resumes/{id}/renders/{kind}`, queued and compiled by the dispatcher through the LaTeX worker) and signed file URLs (`GET /files/{token}`); SQLAlchemy models for the whole schema; templates seeded by `seed.py`. Alembic migrations (the baseline `initial schema` creates all 8 tables).
- **Deployed:** frontend on Vercel (`rayume.com`); the API `rayume-api` on Render (`https://api.rayume.com`, Docker, Virginia); Postgres on Supabase; the LaTeX worker on the VM `openbot-vm`, exposed at `https://latex.rayume.com` through the VM's Cloudflare Tunnel to the worker's socket (no port opened, the container has no network); the render dispatcher on the same VM (`backend/deploy/`), reaching the worker through that socket; render PDFs in the private Cloudflare R2 bucket `rayume-renders`, deleted after 90 days (an expired render reads as failed and is queued again on POST).
- **Not built:** `/api/render` forwarding to the worker for the live preview. Today `/api/render` is dev-only.
- **Next:** wire Personal information to `GET/PATCH /me`, then move `/resumes`, the editor and its entries onto `/resumes` and `/experiences`, so the frontend can drop localStorage.

The frontend's use of the `/resumes` routes is still to be built.
