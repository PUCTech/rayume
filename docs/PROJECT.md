# Rayume: Project Context

> AI-oriented brief. Read this first to understand what Rayume is, what we are building, and what is in or out of scope.
> Source of truth for the product pitch: `README.md` (Portuguese). This file restates it for agents, in English.
> Last updated: 2026-12-12.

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

1. **Auth**: login via GitHub, Google, LinkedIn and email, plus forgot-password reset by email (sent through Resend). **JWT is implemented in-house, with no auth library**: the directors require it for learning purposes. Access + refresh tokens with rotation and reuse detection; see [`database/README.md`](database/README.md#auth-in-house-jwt).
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
| [`proposals/competitors.md`](proposals/competitors.md) | proposal | Ten competitors, what they have that we don't, each gap linked to its to-do |
| [`proposals/product-review.md`](proposals/product-review.md) | proposal | Gaps in the signed-in app, an MCP server, icon libraries and UI references, waiting for approval |

Building a backend feature: read the schema, then its endpoint file. Building a page: read the design system first. Touching rendering or AI calls: read the threat model.

## Current stack (as of November 2026)

Monorepo:

| Path | What |
|------|------|
| `backend/` | Python ≥3.14, FastAPI, SQLAlchemy 2, Alembic (migrations), psycopg 3 (PostgreSQL), pydantic-settings, `google-genai` (Gemini as the LLM provider, every call through `ai.py`), Resend for reset emails (a plain `httpx` call in `mail.py`). Managed with `uv`. Tests: pytest. |
| `frontend/` | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 (theme tokens and glass utilities in `app/globals.css`), Geist Sans + Geist Serif (`geist`). `pdfjs-dist` for the PDF viewer and editor; `@base-ui/react`, `react-resizable-panels`, `motion` and `lucide-react` in the editor. Vitest for unit tests (`npm test`) and Playwright for end-to-end tests against the real API with Gemini and the worker faked (`npm run e2e`, [`frontend/e2e/`](../frontend/e2e/README.md)); both run in CI. |
| `frontend/resumes/` | LaTeX sources of the sample resumes shown on the site, built with Tectonic and rendered by `render.py` (`uv`, PyMuPDF) into `frontend/public/resumes/`. All six set the shared content (`body.tex`) through `\resheader`, `\ressection` and `\role`, each in its own style; `setup.json` lists the editor's fonts, sizes and margins. In development, `app/api/render` compiles them on request with the local Tectonic (404 outside `next dev`). |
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
  - The backend deploys from CI: the `Deploy to Render` job in `backend.yml` runs after `Test` on pushes to `main` that touch `backend/`. It migrates Supabase (`alembic upgrade head`, secret `PRODUCTION_DATABASE_URL`) before starting Render's deploy, so a migration must work with the code still running. Render's own auto-deploy stays Off. The frontend deploys through Vercel's git integration (a preview per PR).
- **Weekly report:** at the end of each week, a GitHub issue in **pt-BR** summarizes what reached `main` (merged PRs, key diagrams and designs, next steps). The first one is [#6](https://github.com/PUCTech/rayume/issues/6) (2 to 8 November 2026).

## Current state

- **Decided:** the database schema, the API surface (draft) and the visual design.
- **Built, frontend:**
  - `/`: the landing page (lens hero, prism glass on the nav, band cards and buttons, an "Edit it like a document" section).
  - `/templates` and `/templates/[id]`: the gallery with search, filters and a pdf.js viewer; "Use this template" goes to `/signup?template=…`.
  - `/login`, `/signup` and `/legal/*` (the English documents are written for US users under US state privacy laws; `/pt-br/legal/*` holds Brazilian ones under the LGPD and the consumer code (CDC), each in its folder's `pt-BR.tsx`, with no arbitration clause; both still need a lawyer's review before launch). The auth forms call the API: email sign-in and sign-up, GitHub, Google and LinkedIn, connecting a provider to an existing account, and Sign out in the account menu (client in `lib/auth.ts`). `/login` links to Forgot password (`/forgot-password`), and `/reset-password` reads the token from the URL fragment, as `/verify-email` does for the sign-up's confirmation link; until it's used, `/resumes` shows a "Confirm your email" banner with a resend button. Form errors sit in a callout above the fields; a 422 marks the field it refused, and a 429 says how long to wait (from `Retry-After`). The access token stays in memory. Every signed-in page reads and writes the API through `lib/api.ts` (bearer token, refreshed as needed; signed out, it goes to `/login?redirect_to=`), with one shared list per resource in `app/[lang]/resumes/store.ts`.
  - `/about` (an open letter from the team, signed with their GitHub avatars saved in `public/team/`) and `/contact` (three postcards: general email, GitHub issues, the privacy address), linked from the footer's Company column. Both addresses live in `app/[lang]/legal/info.ts` and are `.example` placeholders until there are real mailboxes.
  - `/resources`: six guides (`/resources/resume-guide`, `github-profile`, `ats-checklist`, `applications`, `interview-prep`, `first-offer`) and a blog (`/resources/blog`, `/resources/blog/[slug]`), written as data in `app/[lang]/resources/articles/` and `posts/` (how to add one: [`docs/resources/README.md`](resources/README.md)) against the contract in `content.ts` and `parts.tsx`. The index opens on a fading preview of the first guide beside a sidebar list of all six. One article page for all of them (contents on the side on `lg` marking the section in view, a reading progress bar, breadcrumbs, sources, keep reading, a call to sign up); checklists tick and remember in localStorage. Linked from the footer.
  - `/onboarding`: right after signup (email, or GitHub/Google from the signup page), a page of its own: one story-shaped card on desktop, the whole screen on phones, with a bar per step across the top that fills as each opens (a done bar goes back to its step) and a close button that leaves for `/resumes`. Four routes, all on the API, CV first since most people arrive with one: `cv` (a PDF read to text in the browser with pdf.js, never uploaded, or pasted text; Continue imports it with `POST /experiences/import`, which also fills the profile's empty fields, while a sheet of the CV's own first lines is scanned and the steps tick by, saying so when the AI is slow; with nothing given, Start from scratch goes on), `review` ("What we found": the imported entries grouped as a resume groups them, with their dates and skills, and the profile's profession, phone and city, read fresh from `GET /me` and saved with `PATCH /me`; with no entries it ends here and goes to `/resumes`), `template` (all six, the picked one lifted with its tick) and `write`, where Gemini writes the first resume (`POST /resumes`) while a white sheet sets the user's own entries line by line in the picked template; when the API answers the sheet swaps to what it wrote, gets its tick, and becomes the new resume's card on `/resumes` (a View Transition; `?new=<id>` gives that card a "New" badge for a few seconds), or drops away where the browser has none. No PDF is typeset during onboarding. Each step is remembered in the tab, so a reload never imports or writes twice. Finishing (the resume written, or the review with nothing imported) sets `users.onboarded_at` through `PATCH /me {"onboarded": true}`; from then on `/onboarding` goes to `/resumes`, as it does for anyone with a resume. Closing it early (✕) doesn't mark it. Motion is in `app/[lang]/onboarding/onboarding.css`, and all of it stops under reduced motion.
  - `/resumes`: the signed-in home, a grid of resumes from `GET /resumes` with the Master Resume (your profile and experiences) first, saved jobs without a resume, Download PDF (the API's render) and Delete. The master's card says how many experiences it's built from and links to `/settings/experience` (its menu also to `/settings/profile`); a tailored resume's card names its job and links to it (`/jobs?job=`), with the day it was sent when it was. With only the master, a card beside it points at the next step: Add experience while there is none, else Save a job (`/jobs`) when no saved job is waiting. Cards show a small page drawn from each resume's own content (`app/[lang]/resumes/sheet.tsx`), not the typeset template (no preview renders yet). A Today block above the grid lists the jobs that need a next step. `/app` redirects here.
  - `/resumes/new` (`?job=<id>` to tailor): `POST /resumes` writes the resume with the AI while a list of steps ticks by, then the editor opens on it; a failure (`no_experiences`, 429, 502) saves nothing and says why. There's no per-bullet review before it's written: see [`todo/missing-endpoint-tailoring-proposals.md`](todo/missing-endpoint-tailoring-proposals.md).
  - `/resumes/[id]`: the editor. You write on the real LaTeX PDF (one caret across the page, bold/italic/underline in bullets, Alt+↑/↓ moves a bullet within its entry, save while typing and on leaving, Esc keeps what was typed, undo), the resume renamed in place from its title with the save status beside it (`Saving…`, then `Saved`, its icon turning while the PDF is typeset), with a toolbar (font, size, margins that say their size, symbols, and Ask Rayume, ⌘J, which quotes the bullet the caret is in into the chat), a collapsible content form on the left (links labelled Email, Phone or Link by their text; links, jobs, projects, schools, certifications and skill lines put on and taken off, a section's heading leaving the PDF with its last entry and coming back with the next; a job's dates picked as month pills; in its bullets Enter splits or adds one, Backspace in an empty one removes it, Alt+↑/↓ moves it) and a collapsible Rayume chat on the right, folded from the bar's Rayume button. Below `lg` each panel opens over the whole width, one at a time. The page is shown at its real size (100% is the sheet's 816 CSS px), fitted to the width on opening, never above 100%, with a blank sheet in its place until it's drawn; after that it keeps its size whatever the panels do, scrolling sideways inside its box when wider, and refits to a window resize until you zoom yourself (the zoom's middle button fits it again). It opens a resume's current version (`GET /resumes/{id}`) or the Master Resume (`GET /me` + `/experiences`). `app/[lang]/resumes/model.ts` writes the LaTeX body from that content (the same lines as the backend's `build_body`), the editor lays its edits over it, and every change is folded back into content and saved: a new version (`POST /resumes/{id}/versions`, `409` when another tab saved first) or, on the master, `PATCH /me` and `POST`/`PATCH`/`DELETE`/`PUT order` on `/experiences`. The PDF is re-typeset on each keystroke: through `/api/render` (the local Tectonic) in development, through the API's `POST /renders/live` (the compile sandbox) elsewhere. When the sandbox can't be reached it falls back to the API's render of the last saved version, fetched after each save, with font, size and margins off (the master then has no PDF). Font, size and margins work on all six templates, which all set the shared body in their own style. A resume older than the master offers Rewrite from master (`regenerate`). The font, size and margins aren't saved ([`todo/missing-schema-resume-setup.md`](todo/missing-schema-resume-setup.md)); the chat is still scripted.
  - `/jobs`: the user's own saved and applied jobs, on `/job-postings` (saving one waits for the AI's keywords; opening one loads its description). The last three months on top, worked out from the list (applications sent in the display face, this week and resumes tailored, and a square a day over 13 weeks with each week's applications under its column; `app/[lang]/jobs/charts.tsx`), then three lanes by stage, side by side from `lg` and stacked on phones: To tailor (saved, no resume), Ready to send (a tailored resume) and Applied. Each card has its date, three requirements and the lane's next step (Tailor a resume, Mark as applied, or the resume sent), and cards drag between lanes (to Applied marks it applied, to Ready to send starts tailoring, out of Applied moves it back). Up next, beside the activity, lists the three jobs waiting longest with their step. Mark as applied is one click (today, the tailored resume) with Undo; Change details on an applied job corrects the day or the resume. Save a job and Edit in a dialog with the API's fields, and a job opening in a large dialog (`?job=`) with its requirements and description beside the resume as a page. `/resumes`, `/jobs`, `/settings/experience` and `/settings/profile` share one sidebar (`AppShell` in `app/[lang]/resumes/shared.tsx`): Resumes and Jobs, then Experience and Personal information under Your profile, and the account at the bottom (photo or initials, opening Help and legal and Sign out). Each page's search and main action sit in its own header row (`PageHeader`). A Board/List toggle shows the jobs as the three lanes or as one dense row each (remembered on the device); each lane's heading is a stage pill with its count; the three-month activity appears once something has been applied to. Mark as applied writes `applied_on` and `sent_resume` (any resume but the master, or none). Companies the site has a logo for (`public/logos/`) show it, others their initial.
  - `/settings/experience`: your experience on the API (`/experiences`): one section per type, a new entry's fields filled in by hand (no AI call), fields that save themselves, move up and down, Rewrite with Rayume (`/refine`, once the entry has a description in your own words) and remove. Signed out, it sends you to sign in. The master resume's editor writes the same experiences (and `/me`), so the two always agree.
  - `/settings/profile`: Personal information, the fields `PATCH /me` takes with its limits and reserved usernames, saved with `PATCH /me` (`username_taken` shown on its field). The email shows but can't change (the API can't verify one yet); its Language select switches the whole interface (Languages, below). Under it, Your data and account: Download your data (profile, experience, jobs and every resume as one JSON file) and Delete account (`DELETE /me` after typing the username; it disables the account, and erasing the data is still a request by email).
  - The browser extension (`extension/`), working against the API: on a LinkedIn job it reads the job from the tab, saves it (`POST /job-postings`) or tailors a resume to it with Gemini (`POST /resumes`), shows the real PDF, downloads it, and changes it through a chat (`POST /resumes/{id}/changes`). It signs in with the site's session, and a service worker keeps the work going when the popup closes. Not on the Chrome Web Store yet: see [`extension/README.md`](extension/README.md).
  - **Languages** (English and pt-BR, the whole frontend): every page lives under `app/[lang]/`, and `proxy.ts` maps addresses onto it. Public pages (landing, templates, resources, legal, about, contact, sign-in and sign-up) have an address per language, `/x` in English and `/pt-br/x` in Portuguese, with hreflang links in a `Link` header; `/en/x` and `/pt-BR/x` redirect to them. The signed-in app keeps its addresses and renders in the `locale` cookie's language, else the browser's. The cookie is a choice: the switch in the footer and the app's sidebar, the banner that offers Portuguese on an English page when the browser asks for it or the IP is Brazilian (Vercel's `x-vercel-ip-country`, read, never stored, never a redirect), or the account. Signed in, `user.language` wins: `lib/auth.ts` syncs the cookie on every sign-in and refresh and moves the page to the account's language; Settings and the switches save to the account (`PATCH /me`). A new account takes the language of the page it was made on (sign-up sends `language`, and so does the providers' sign-in, `GET /auth/{provider}?language=`), so nobody has to look for the setting; a stale cookie never changes an account. The reset and confirmation emails, and the pages their links open, are in the account's language. Copy sits next to each component in `copy({ en, "pt-BR" })` (`lib/i18n.ts`), typed so a missing translation fails the type check; server components read the language with `getLang()` (`next/root-params`), client ones with `useLang()`. Resumes keep their own language (section names, months, what the AI writes): the interface's never changes a resume. The guides and posts have a Portuguese file each (`resources/*/pt-BR/`), and the legal documents a Brazilian version. **Every new page ships in English and pt-BR, and you can reach both from it.** All its copy in `copy({ en, "pt-BR" })`, its metadata in both (`shareIn`), any email it sends in both, and a way to switch on the page itself: the footer, the app's sidebar, or `LangSwitch` where it has neither (the auth and reset pages). Before it's done, drive it in Playwright at `/x` and `/pt-br/x` (or with the switch) and check every state reads in Portuguese, errors and empty states included.
  - Dark mode behind the developer flag `NEXT_PUBLIC_FLAG_DARK_MODE` (off by default; follows the system, no toggle): see [the design doc](design/README.md#dark-mode-flagged).
  - The editor's Rayume chat opens with the resume's real conversation from `GET /chat` (the changes asked for from the extension and their replies); what's typed in the editor is still answered by a script (`app/[lang]/app/workspace.tsx`).
- **Built, backend:** `GET /health`, `GET /templates`, `GET /templates/{slug}`; in-house JWT auth (email, GitHub, Google, LinkedIn, refresh rotation with reuse detection), forgot and reset password (`POST /auth/password/forgot` and `/auth/password/reset`; reset emails through Resend in `mail.py`), email verification (`POST /auth/email/verify` and `/auth/email/resend`, a link emailed on sign-up; unconfirmed blocks nothing); `GET/PATCH/DELETE /me` and `GET /users/{username}`; `/experiences` (CRUD, `PUT /experiences/order`, Gemini structuring `raw_text` on create and `/refine`, and `/import` turning a whole CV into entries); `/resumes` (Gemini writes version 1 from the Master Resume, tailored when given a job posting, plus rename, delete, versions, restore and regenerate); renders (`POST` and `GET /resumes/{id}/renders/{kind}`, queued and compiled by the dispatcher through the LaTeX worker, for all six templates) and signed file URLs (`GET /files/{token}`); the editor's live preview (`POST /renders/live`, the LaTeX passed straight to the worker); `GET /chat`, every chat's messages (`chat_messages`, written by `/changes` for now); the MCP server at `/mcp` for AI apps, with personal API tokens (`/me/tokens`, Settings → Connected apps) and Connect Rayume, in-house OAuth for apps that connect by URL (`/oauth/*`, consent page `/connect`; [`mcp.md`](backend/endpoints/mcp.md)); SQLAlchemy models for the whole schema; templates seeded by `seed.py`. Alembic migrations (the baseline `initial schema` creates the first 8 tables; later ones add `chat_messages`, `password_reset_tokens`, `api_tokens`, `oauth_clients` and `oauth_codes`).
- **Deployed** (every outside service, with where its settings and secrets live: [`services/`](services/README.md))**:** frontend on Vercel (`rayume.com`); the API `rayume` (Oregon) on Render (`https://api.rayume.com`, Docker, Virginia); Postgres on Supabase; email through Resend (`mail.rayume.com`); the LaTeX worker on the VM `openbot-vm`, exposed at `https://latex.rayume.com` through the VM's Cloudflare Tunnel to the worker's socket (no port opened, the container has no network); the render dispatcher on the same VM (`backend/deploy/`), reaching the worker through that socket; render PDFs in the private Cloudflare R2 bucket `rayume-renders`, deleted after 90 days (an expired render reads as failed and is queued again on POST). Reset emails go out through Resend from the verified domain `mail.rayume.com` (São Paulo region), sent as `Rayume <no-reply@mail.rayume.com>`; the API reads `RESEND_API_KEY` and `EMAIL_FROM`.
- **Email addresses:** Cloudflare Email Routing (on for `rayume.com` and `mail.rayume.com`) forwards each to the team inbox `rayume.app@gmail.com`: `no-reply@mail.rayume.com` (sender of reset emails; its Google account gives Gmail the avatar), `dmarc@rayume.com` (DMARC reports, `p=none`), `privacy@rayume.com` and `hello@rayume.com` (on the legal, Contact and About pages, from `frontend/app/[lang]/legal/info.ts`). An address added to the site needs its own routing rule.
- **To switch on:** the live preview needs `RENDER_WORKER_URL=https://latex.rayume.com` and the worker's `COMPILE_TOKEN` on `rayume`, the worker image rebuilt on the VM (the new templates and the editor's fonts), and the templates re-seeded on Supabase (`seed.py` updates their `tex_source`). `/api/render` stays dev-only.
- **Next:** saving font, size and margins with each version ([to-do](todo/missing-schema-resume-setup.md)), and preview renders for the cards and the gallery.

