# Session 2026-12-01-1518

> Branch: `feat/github-signup-frontend` (PR [#49](https://github.com/PUCTech/rayume/pull/49)) · Commits: `df6f47b`, `9d31318`, `7b30704`, `7dd085d`, `c6b1248`, `18cd99a`, `7831a43`, `efe351c`, `b6ccddd`, `ff6c48e` · Author: raulkolaric

## Summary

Started as a second look at Thierry's PR [#48](https://github.com/PUCTech/rayume/pull/48) (OAuth, account linking, `/me`), already reviewed with the pr-reviewer agent. All six review comments were addressed; what was missing (Postman requests, the config doc, the nits) was finished here, on top of a merge of #48. The frontend auth was then wired to the API end to end and opened as PR #49. Then came a doc-by-doc review of `docs/` by ten agents, the route table marked with what's built, and eleven new to-dos. Last, the Postman collection was made to pass end to end in the Postman CLI.

## Done

- **#48 double-checked** (no PR comments, as asked). The six earlier comments were all addressed: Pillow in the lock, a 4096 × 4096 pixel cap with a test, the `501` and `account_link_required` documented, `dependencies.py` taken from main. The 503 for an unconfigured provider was documented instead of redirected. What was still missing: Postman requests and `configuration.md`.
- **#48 merged into this branch** (`df6f47b`), then on top of it:
  - **Nits** (`9d31318`): snake_case `detail` codes in [`routers/users.py`](../../../backend/src/backend/routers/users.py) (`user_not_found`, `picture_too_large`, `invalid_picture`, `picture_storage_pending`), upper-case constants, `pyproject.toml` and `main.py` tidied, `responses=` declared on the new users and OAuth routes, [`users.md`](../../backend/endpoints/users.md) and the error table updated.
  - **Postman** (`7b30704`): a `Users/` folder (Get me, Update me, Get user, Upload picture, Delete me) and OAuth sign in, OAuth callback and Link provider under `Auth/`, on a new `oauthProvider` environment variable. The rules' route-vs-catalogue check matches, 18 of 18.
  - **Configuration** (`7b30704`): `GITHUB_REDIRECT_URI`, `GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_REDIRECT_URI` and `FRONTEND_URL` in [`configuration.md`](../../backend/architecture/configuration.md), commented in `.env.example`, grouped in [`config.py`](../../../backend/src/backend/config.py).
- **Frontend auth wired** (`7dd085d`):
  - [`lib/auth.ts`](../../../frontend/lib/auth.ts): login, register, refresh, logout, link; the access token in memory only; one refresh per tab, queued across tabs with a Web Lock.
  - [`(auth)/form.tsx`](../../../frontend/app/(auth)/form.tsx): login and signup post to the API with a message per error (`401`, `409 email_taken` / `username_taken` back on step one, `422`, `429`, network); Google is a real link; `account_link_required` shows a notice and links the provider after the user signs in by email or with the other provider, or at once if already signed in.
  - [`resumes/shared.tsx`](../../../frontend/app/resumes/shared.tsx): the account menu shows the signed-in user; Sign out calls `POST /auth/logout`.
  - [`login/page.tsx`](../../../frontend/app/(auth)/login/page.tsx) reads its query inside `<Suspense>`, which cleared Next's blocking-prerender error.
- **Docs** (`c6b1248`): the client refresh and same-site rules in [`auth.md`](../../backend/endpoints/auth.md); auth marked built in `PROJECT.md`, `CLAUDE.md` and the backend layout. Resolved and deleted two to-dos (auth built status, refresh client rules).
- **Route table** (`18cd99a`): a Built column in [`endpoints/README.md`](../../backend/endpoints/README.md): 17 ✅, `PUT /me/picture` 🟡, the rest blank. Added the missing `POST /auth/{provider}/link` row.
- **Doc review** (`7831a43`): ten Sonnet agents, each owning separate files, checked every doc against the code (PROJECT, database, endpoints, backend architecture and rules, render worker, security, design, resources, to-dos). 19 files corrected, no requirement weakened; `CLAUDE.md` summary updated (layout, render worker built, link schemes).
- **To-dos** (`efe351c`): eleven new items in [`docs/todo/`](../../todo/README.md) from the review (see Open).
- **Postman fixes** (`b6ccddd`, `ff6c48e`), run with the Postman CLI (`brew install --cask postman-cli`; `postman collection run "postman/collections/Rayume API" -e postman/environments/local.environment.yaml` from the repo root):
  - Upload picture had no file. It now sends one of five cat photos from [`postman/files/cats/`](../../../postman/files/cats/CREDITS.md) at random: CC BY photos from Wikimedia Commons, scaled to 640 px, re-encoded as JPEG, PNG and WebP, credited in `CREDITS.md`.
  - The `Users/` folder signs up a throwaway account when there's no token or the token is the demo user's, so it runs on its own and after Delete me.
  - Auth > Logout moved last, so Link provider has a token.
  - [`seed.py`](../../../backend/src/backend/seed.py) `--demo-password` also re-enables the demo user.
  - Full collection: 18 requests, 43 assertions, 0 failures; the Users folder alone after a Delete me: 0 failures. All five cats get `501 picture_storage_pending`.
- **Checks:** `pytest` 171 passed (with rate limits on); `tsc` and eslint clean; a curl run of the Postman sequence matched every request's tests; in Playwright, signup, one refresh per page load, sign out revoking the cookie, wrong and right password, the link notice and the hand-off to GitHub's authorize URL all worked.
- **Outside the repo:** empty `GOOGLE_*` fields added to the local `backend/.env`, ready for the Google client's credentials.

## Decisions

| Decision | Why |
|----------|-----|
| Merge #48 into this branch rather than wait for it | The frontend needs its routes, and the nits were in its code. If #48 merges first, #49 shrinks to the later commits. |
| Document the 503 for an unconfigured provider, as Thierry chose | A valid option from the review; a redirect would hide a setup mistake locally. |
| Keep the `*_REDIRECT_URI` settings instead of deriving them from `API_PUBLIC_URL` | Thierry's design; documenting it was smaller than changing it. Noted as a minor duplication. |
| Access token in a module variable, refresh queued with `navigator.locks` | A parallel refresh reads as token reuse and signs the user out everywhere (the old to-do's rule); memory-only keeps the token out of storage per the security doc. |
| Account linking resumes on the login page, and links at once if already signed in | Signing in with the other provider has to come back somewhere; the backend still requires the emails to match, so linking the wrong account fails safely. |
| Sync the signed-in user into the local `me` store | Makes signing in visible in the account menu without wiring `/me` into Personal information yet (a `shortcut:` comment says so). |
| Checkmarks in the route table only, not on headings | Headings are link anchors (`users.md#put-mepicture`); renaming them breaks links. |
| Ten review agents, each owning separate files, editing directly | No two agents touch one file, so their edits can't collide; code issues and decisions came back as reports, not edits. |
| DELETE /me stays `204` with no body | It's the documented contract and correct HTTP; only the request's description now says so. |
| The Users folder signs up its own account instead of Delete me creating one | A hidden sign-up inside a delete request would surprise; a folder pre-request covers Delete me, Logout and running the folder on its own. |
| Cat photos from Wikimedia Commons, CC BY only | The API returns licence and author, so credits are exact; CC BY needs only attribution (no share-alike). First drawn with Pillow, then swapped for photos on request. |

## Problems found

- `/login` read `searchParams` outside `<Suspense>`, a Next blocking-prerender error that came with `ae6a8f6`. Fixed.
- The route-listing command in `rules.md` failed without `FILE_URL_SECRET`. Fixed in the doc.
- Two rate-limit tests fail locally only because `backend/.env` has `RATE_LIMITS_ENABLED=false`. Not a bug.
- Web Locks' types nest the callback's promise; a cast in `refresh()` works around it.
- **The collection could disable the demo user:** Renders leaves the demo token in `accessToken`, so running Users > Delete me after it disabled the demo account, and every Renders request then failed. It had happened in the local database. Fixed by the Users folder check and the seed change.
- The Postman CLI prints `[errored]` for requests sent from scripts (`pm.sendRequest`) even when they succeed; the requests that depend on them pass.
- With rate limits on, the backend tests fail with `429` after a few local sign-ups: they share the dev database's `logs`, which the limits count. 7 sign-ups from localhost in an hour broke 13 tests; they pass again an hour later.
- From the review, as to-dos: a failed render re-queued skips the queue limit; OAuth sign-ups, refresh and the OAuth start routes have no rate limit; `RENDER_STORAGE_DIR` resolves from the working directory.

## Open

- **#48 and #49:** merge #48, then #49 (or #49 alone, which contains #48).
- **Google sign-in:** fill `GOOGLE_CLIENT_ID/SECRET` in `backend/.env` (redirect URI `http://localhost:8000/auth/google/callback`), restart `fastapi dev`, try it. Not tested: a full GitHub or Google login, the signup `409` paths by hand, the collection in Postman itself.
- **Personal information:** wire it to `GET/PATCH /me`; until then a page load puts the account's values back over local edits. The signed-in pages don't redirect visitors who aren't signed in.
- **Code to-dos:** [`security-render-queue-limit-requeue.md`](../../todo/security-render-queue-limit-requeue.md), [`security-oauth-rate-limits.md`](../../todo/security-oauth-rate-limits.md), [`contradiction-render-storage-dir-relative.md`](../../todo/contradiction-render-storage-dir-relative.md), [`contradiction-cleanup-jobs.md`](../../todo/contradiction-cleanup-jobs.md), [`contradiction-code-nits.md`](../../todo/contradiction-code-nits.md).
- **Team decisions:** [`contradiction-picture-url-provider-avatar.md`](../../todo/contradiction-picture-url-provider-avatar.md), [`missing-endpoint-tailoring-proposals.md`](../../todo/missing-endpoint-tailoring-proposals.md), [`missing-schema-master-editor-fields.md`](../../todo/missing-schema-master-editor-fields.md), [`security-experience-length-caps.md`](../../todo/security-experience-length-caps.md), [`missing-doc-unstated-limits.md`](../../todo/missing-doc-unstated-limits.md), [`missing-doc-design-new-pages.md`](../../todo/missing-doc-design-new-pages.md), plus the older application-tracking scope item.
- **Not committed:** `.postman/resources.yaml` (a blank line) and `postman/documents/Local Docs.md` look like Postman app files; a local test user `ui-check-1201@example.com` is in the dev database.
- **Test isolation:** the auth tests should not read rate-limit rows from the shared dev database (clear the test IPs' `logs` in a fixture, or run tests on their own database).
- From earlier sessions: frontend security headers, the proxy client IP, then `/experiences` and `/resumes`.
