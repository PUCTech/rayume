# Handoff: dashboard overhaul, MCP server, account gaps (branch `feat/product-review`)

Written 2026-12-14. Read `CLAUDE.md` first (project rules, doc map). This file covers only the work on this branch.

## 1. Objective and current state

**What the user asked for (in order):**
1. Audit the signed-in dashboard (resumes, jobs, settings) for gaps vs a typical product; research icon libraries; find UI inspiration (20+ products' signed-in UI); build an MCP server so any AI can use Rayume.
2. Then: "completely overhaul" the dashboard using **20 unicorns'** client interfaces, and **close the gaps**.
3. Standing rule (now in docs + memory): every page/component ships **with smooth animations and skeletons**, and is **checked responsive** (390 px and 1440 px) before it's done.

**State:** all of the above is built, tested and pushed on `feat/product-review` (last `e21140c`). **PR #143 is open** (https://github.com/PUCTech/rayume/pull/143) and every CI check passed (backend tests, e2e, lint and build, CodeQL, Vercel preview). It needs 1 approval to merge. Earlier PRs #136 (Speed Insights) and #137 (signed-out flash, skeletons, photo) are already merged to `main`.

## 2. Architecture decisions (and why)

- **MCP server lives inside the API** (`backend/src/backend/mcp_server.py`, mounted at `/mcp`), official Python SDK `mcp` 2.3 (`MCPServer`, streamable HTTP, `stateless_http=True`, `json_response=True`). Stateless so any Render instance answers. **Tools call the existing route functions** (`routers/*.py`) so ownership (404 on others' data), validation, AI limits and logs are reused, not duplicated. Route `HTTPException` → `ToolError`. Each call logs `mcp.call` (tool, client, status; never content). No delete tools.
- **Auth for MCP is ours, not the SDK's** (directors require in-house auth): `TokenAuth` ASGI middleware accepts only `rym_` API tokens (SHA-256 stored, table `api_tokens`), sets the SDK's `AuthenticatedUser` so `get_access_token()` works in tools. Session JWTs are refused on `/mcp`; API tokens are refused on REST and on `/me/tokens`.
- **SDK lifespan gotcha:** a session manager can `run()` only once → `mcp_server.running()` builds a **fresh app per API start** behind a pass-through `asgi`; `ExactPath` middleware serves `/mcp` as `/mcp/` without a 307 (some clients don't follow redirects on POST).
- **Tests need** `TestClient(app, client=("127.0.0.1", 50000))` (logs.ip is `inet`) and `with TestClient(...)` (runs lifespan); MCP tools open sessions via `mcp_server._session`, which tests monkeypatch to the test session.
- **OAuth ("Connect Rayume")** in `routers/oauth.py`: RFC 9728 + 8414 metadata, **dynamic client registration** (public clients, no secret), PKCE **S256 only**, consent page at frontend `/connect`, codes hashed + 60 s + single use (reuse revokes the issued token), token endpoint mints a normal `rym_` API token (no expiry; revocable in Connected apps). **Client ID Metadata Documents deliberately NOT supported**: they'd make the API fetch client-supplied URLs (SSRF; security doc forbids it). Redirect rules: https, loopback http, or an app's own scheme; never `javascript:`/`data:`/`file:` or fragments. Unknown client/redirect → 400 on the API, never redirected.
- **Resume cards show the resume's own content** (`frontend/app/resumes/sheet.tsx`): a typographic sketch in container units (`cqw`), not the typeset template (that needs a preview render per card). One `GET /resumes/{id}` per card when scrolled into view (documented shortcut).
- **Icons: Phosphor** via `frontend/components/icons.ts` only (re-exports; swap = one file). `optimizePackageImports` set in `next.config.ts`. Weights: regular UI, fill = current/toggled, duotone = empty states. Public pages + unused `components/assistant-ui` still import Lucide (fine).
- **Colour outside tokens** (approved by user): company monogram tiles (`app/resumes/company.tsx`, mixes of accent/ink), stage pills (ink / accent / success tints).
- **Shell** (`app/resumes/shared.tsx` `AppShell`): page on a raised white panel; sidebar = account (top), Search ⌘K + New resume, sections with counts, Settings group, extension card, Help (shortcuts, extension, contact, terms). Mounts `CommandMenu` (`app/command.tsx`), `Toaster` (`app/toast.tsx`), shortcuts dialog. `Logo` moved to `company.tsx` to avoid a circular import with `command.tsx`.
- **Session gate** (`app/gate.tsx`) with per-page skeleton fallbacks; soft `router.replace` to `/login` (no reload, Back skips the page).
- **Profile pictures**: re-encoded server-side to ≤512 px WebP (EXIF/metadata dropped), stored `pictures/<22 url-safe>.webp` in R2/disk (outside the `renders/` 90-day expiry rule), served publicly by `GET /pictures/{name}` with immutable cache; old upload deleted.
- **Theme toggle** only shows while dark mode is behind `NEXT_PUBLIC_FLAG_DARK_MODE`; stored in `localStorage` `rayume:theme`, read by the root layout's inline script before paint.

## 3. Files (all committed on the branch)

Backend (`backend/src/backend/`):
- `mcp_server.py` (new), `routers/tokens.py` (new, `issue_token` shared with OAuth), `routers/oauth.py` (new), `main.py` (lifespan, mount, routers), `models.py` (`ApiToken`, `OAuthClient`, `OAuthCode`, `JobPosting.notes`), `schemas.py` (token, password-change, sessions, notes), `routers/auth.py` (`POST /auth/password/change`, `GET /auth/sessions`, `DELETE /auth/sessions/others`), `routers/resumes.py` (`POST /resumes/{id}/duplicate`), `routers/users.py` (picture store/serve/remove), `storage.py` (`pictures/` keys, `delete`, content types).
- Migrations: `..._api_tokens.py`, `..._oauth_clients_and_codes.py`, `..._job_notes.py` (all additive).
- Tests: `test_mcp.py`, `test_oauth.py`, `test_account.py`, `test_picture.py` (rewritten), `test_job_postings.py` (notes in expectations).

Frontend (`frontend/`):
- New: `app/toast.tsx`, `app/command.tsx`, `app/not-found.tsx`, `app/error.tsx`, `app/gate.tsx`, `app/skeletons.tsx`, `app/resumes/sheet.tsx`, `app/resumes/company.tsx`, `app/settings/apps/*` (Connected apps), `app/settings/account/*` (password, sign-in methods, devices, appearance, data export, delete), `app/connect/*` (OAuth consent), `components/icons.ts`, `app/(home)/` (landing moved into a group + `loading.tsx`), `loading.tsx` per route group.
- Changed: `app/resumes/shared.tsx` (shell), `app/resumes/home.tsx` (greeting, Today, grid/list, version history slide-over, duplicate, toasts), `app/resumes/store.ts` (versions, restore, duplicate, setMe, notes), `app/jobs/jobs.tsx` (stage pills, Board/List, notes, `?save=1`), `app/settings/profile/profile.tsx` (photo upload), `lib/auth.ts` (`changePassword`, `uploadPicture`, User fields), `lib/api.ts` (notes), `app/layout.tsx` (theme script), editor/new/onboarding imports → Phosphor, `e2e/stack.ts` (`COLUMNS=1000`), `e2e/helpers.ts` (strip ANSI from reset link).
- Postman: Users (tokens, OAuth flow, pictures), Auth (password change, sessions), Resumes (duplicate).

Docs: `docs/proposals/product-review.md` (audit, MCP design, icons, references; gaps struck through when done), `docs/backend/endpoints/mcp.md` (new), `auth.md`, `resumes.md`, `job-postings.md`, `users.md`, `README.md` route table, `docs/database/README.md` (13 tables), `docs/security/README.md` (MCP + OAuth section), `docs/design/README.md` (shell, icons, tiles, home, jobs, account, 404, **20-unicorn table with sourced valuations**, motion/skeleton/responsive rule), `docs/PROJECT.md`, `CLAUDE.md`.

Uncommitted and **not ours**: `frontend/AGENTS.md` (modified), `.claude/settings.json`, `.claude/skills/`, `.impeccable/`. Leave them alone.

## 4. Completed

- Gap audit (22 items) → 19 closed: real resume previews, /u/ promise removed, 404/error pages, version history + restore, toasts, profile photo, password change/set, delete account, connected sign-in methods, signed-in devices + sign out others, data export, ⌘K, in-app help + shortcuts, extension card, phone home, empty activity hidden, duplicate resume, job notes, theme toggle (flagged).
- MCP step 1 (tokens) + step 2 (OAuth). Verified live: the SDK's own OAuth client registered → consent page → token → listed 14 tools → read resumes.
- Dashboard overhaul (shell, home, jobs, settings, skeletons, motion) checked at 390/1440 px, no sideways scroll, no page errors.
- Icon research → Phosphor adopted. 20 unicorn references (18 help/docs screenshots + Notion help video still + Mercury product page), valuations sourced.
- Checks at last run: backend `489 passed`; frontend unit `36 passed`, e2e `23 passed`, lint 0 errors, build OK.

## 5. Outstanding (prioritized)

1. **Get PR #143 approved and merged**: review requested from Lo-cunha and ThieNadjarian on 2026-12-14; merge commits only. After merge, check the `Deploy to Render` job ran the migrations and `https://api.rayume.com/health` is up.
2. **Deploy prerequisites:** production must run the 3 new migrations (CI's `Deploy to Render` migrates Supabase first). No new env vars. R2: pictures use the `pictures/` prefix; the render-worker doc says the lifecycle rule is scoped to `renders/` (not re-checked in the Cloudflare dashboard).
3. **Test the MCP connector in Claude.ai and ChatGPT** after deploy (`https://api.rayume.com/mcp`). Not testable locally.
4. **Gap 13: pt-BR copy** (every string; its own project). **Gap 18: usage limits** — only a 10/minute AI burst cap exists; nothing daily to show unless a daily quota is added.
5. `get_resume_pdf`: covered by tests (waits, returns the link, errors when failed or still running), not yet run against a real worker: on 2026-12-14 this laptop's outbound HTTPS was reset at the TLS handshake (every host; production monitors were up), and the dev stack has no dispatcher of its own (the one running is the e2e stack's, left behind by `e2e/stack.ts`, on the e2e database). Account deletion **was** tested end to end on a throwaway account (2026-12-14).
6. Editor/onboarding got icons only, not a layout redesign. `/jobs` "Up next" duplicates the To tailor lane. Dark mode is still flag-only.
7. Optional: write the session report (`docs/sessions/YYYY-MM-DD-HHMM/README.md` + index row) if the user asks (`/session-end`).

## 6. Known issues, blockers, failed approaches

- **`"use cache"` on the auth banner photo hung prefetches in production builds** (auth e2e timed out). Replaced with a per-deploy pick from `VERCEL_GIT_COMMIT_SHA`. Don't reintroduce `"use cache"` there.
- **Root `app/loading.tsx` would cover every top-level route** → landing moved to `app/(home)/` with its own `loading.tsx`.
- **`loading.tsx` rarely shows** with Cache Components + partial prefetching (static shells arrive complete). To see one, set cookie `next-instant-navigation-testing=1` in dev and client-navigate.
- **Reset-link e2e** broke when rich wrapped/colored the log line: fixed via `COLUMNS=1000` + ANSI stripping. The editor e2e test is occasionally flaky (passes on rerun).
- `code-review` skill is blocked by the user's permission settings; review was done manually.
- UI references: no logged-in access to third-party products; screens come from vendors' help/docs. Mixpanel/Contentful valuations couldn't be verified (excluded). Airtable/Ramp/Brex/Rippling only had product-page shots (excluded from the 20).
- Lint rule `react-hooks/set-state-in-effect`: use lazy `useState` initializers (e.g. jobs `?save=1`, layout toggles) instead of setState in effects.

## 7. Commands, environment, constraints

- Dev servers are already running and must **not be stopped** (Next :3000, FastAPI :8000 via `uv run fastapi dev src/backend/main.py`). Postgres in Docker (`docker compose up -d --wait`).
- Backend: `cd backend && uv run pytest -q`; migrations `uv run alembic revision --autogenerate -m "..."` then read it, `uv run alembic upgrade head`. Never edit a migration on `main`.
- Frontend: `cd frontend && npx tsc --noEmit && npm run lint && npm test && npm run e2e && npx next build`.
- Demo login (local only): `demo@example.com` / `demo-pass-1234` (set via `uv run python -m backend.seed --demo-password demo-pass-1234`). It has many test sessions/tokens/OAuth clients from this work.
- Drive UI changes in Playwright (MCP `browser_run_code_unsafe`); screenshots go to the session scratchpad, never the repo.
- Rules: Tailwind tokens only (exceptions above), English copy, docs updated in the same change, every route needs a Postman request, commits end with the `Co-Authored-By` (+ `Claude-Session`) lines, stay on the current branch, commit previous work before starting new.

## 8. Context that would otherwise be lost

- User preferences: blunt, wants things done not proposed once approved; dislikes filler copy; wants Playwright verification; wants animations + skeletons + responsive by default; Portuguese for PR review comments (pr-reviewer agent).
- The proposal's approval checklist was effectively approved ("ok go for it"), including Phosphor and colour outside tokens.
- MCP client setup shown in Connected apps: `claude mcp add --transport http rayume <API>/mcp --header "Authorization: Bearer rym_..."`; Claude.ai/ChatGPT add `<API>/mcp` as a connector and go through `/connect`.
- Contact sheets of the references (not in repo): scratchpad `twenty/twenty-unicorns.jpg`, `refs-final/`, `unicorns/`, `unicorns2/` under `/private/tmp/claude-501/-Users-rkolaric-dev-rayume/96dd769d-36de-44c5-acfc-dd77e1b726cd/scratchpad/` (may be cleared on reboot).
