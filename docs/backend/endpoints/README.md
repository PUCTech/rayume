# API Endpoints

> Status: **draft**. Derived from the accepted schema in [`../../database/README.md`](../../database/README.md).
> FastAPI backend. Product context: [`../../PROJECT.md`](../../PROJECT.md).

One file per resource:

| File | Covers |
|------|--------|
| [`auth.md`](auth.md) | Register, login, refresh, logout, GitHub/Google OAuth |
| [`users.md`](users.md) | The signed-in user (`/me`), public profiles |
| [`experiences.md`](experiences.md) | Master Resume entries, AI refinement, ordering |
| [`master-texts.md`](master-texts.md) | The Master Resume's words in English and Portuguese |
| [`job-postings.md`](job-postings.md) | Captured jobs, keyword extraction |
| [`resumes.md`](resumes.md) | Generated resumes, versions, restore, regenerate, changes in words |
| [`renders.md`](renders.md) | PDF export and previews (async LaTeX), and the editor's live preview |
| [`templates.md`](templates.md) | Template gallery |
| [`chat.md`](chat.md) | A resume's chat (`GET /chat`), the home page's (`POST /chat`): a resume line from what the user says they did, and its past chats (`/chats`) |
| [`skills.md`](skills.md) | What the user's jobs ask for, and what the resume doesn't show |
| [`events.md`](events.md) | Which features people use: what only the browser sees, and the user's own copy |
| [`faq.md`](faq.md) | The landing FAQ's "ask a question" box (`POST /faq/ask`), public |
| [`mcp.md`](mcp.md) | API tokens (`/me/tokens`), Connect Rayume (OAuth) and the MCP server for AI apps (`/mcp`) |

`GET /health` (already built) returns `200 {"ok": true}` and needs no auth. `GET /` redirects (`307`) to the Swagger docs at `/docs`, so `https://api.rayume.com` opens them; it's left out of the OpenAPI spec.

Built so far: `GET /health`, `GET /templates`, `GET /templates/{slug}`, `GET /templates/{slug}/pdf`, the bearer check, every route in [`auth.md`](auth.md) (email, GitHub and Google, account linking), `GET/PATCH/DELETE /me`, `GET /users/{username}`, every route in [`experiences.md`](experiences.md), [`job-postings.md`](job-postings.md), [`resumes.md`](resumes.md) and [`chat.md`](chat.md), `PUT` and `DELETE /me/picture` with `GET /pictures/{name}`, `GET /logos/{name}`, `POST` and `GET /resumes/{public_id}/renders/{kind}`, `POST /renders/live`, `POST /faq/ask`, `GET /files/{token}`, and the render dispatcher (its own process; see [`renders.md`](renders.md)). `python -m backend.seed` gives the demo user an experience, a resume and three jobs for Postman.

## Route map

```mermaid
flowchart LR
  client([Web app / extension])

  subgraph public[No token]
    health["/health"]
    auth["/auth/*"]
    templates["/templates"]
    files["/files/{token}"]
    profile["/users/{username}"]
  end

  subgraph private[Bearer token]
    me["/me"]
    exp["/experiences"]
    jobs["/job-postings"]
    res["/resumes"]
    ver["/resumes/{id}/versions"]
    rend["/resumes/{id}/renders/{kind}"]
    live["/renders/live"]
  end

  client --> public
  client --> private
  jobs -. tailors .-> res
  exp -. snapshot into .-> res
  templates -. renders .-> res
  res --> ver
  res --> rend
  rend -. queue .-> disp[[Dispatcher]]
  disp -. compile .-> worker[[LaTeX worker]]
  live -. compile now .-> worker
```

## All routes

| Built | Method | Path | Auth | Summary |
|:-:|--------|------|------|---------|
| ✅ | GET | `/` | - | Redirects to the Swagger docs (`/docs`) |
| ✅ | GET | `/health` | - | Liveness check |
| ✅ | POST | `/auth/register` | - | Email signup |
| ✅ | POST | `/auth/login` | - | Email login |
| ✅ | POST | `/auth/refresh` | cookie | Rotate refresh token, new access token |
| ✅ | POST | `/auth/logout` | cookie | End this session |
| ✅ | POST | `/auth/password/forgot` | - | Email a 6-digit reset code (404 `no_account` when there's no account) |
| ✅ | POST | `/auth/password/verify` | - | Trade the code for a one-time reset token |
| ✅ | POST | `/auth/password/reset` | - | New password with that token (forgot and set end here, 3 a day with changes); signs out everywhere, signs in |
| ✅ | POST | `/auth/password/change` | Bearer | New password with the current one (Settings); signs out everywhere else, 3 a day with resets |
| ✅ | GET | `/auth/sessions` | bearer + cookie | How many other devices are signed in |
| ✅ | DELETE | `/auth/sessions/others` | bearer + cookie | Sign out every other device |
| ✅ | GET | `/auth/{provider}` | - | Start GitHub/Google OAuth |
| ✅ | POST | `/auth/{provider}/link` | bearer | Connect GitHub/Google to the signed-in account |
| ✅ | GET | `/auth/{provider}/callback` | - | Finish OAuth |
| ✅ | GET | `/me` | bearer | Own profile |
| ✅ | PATCH | `/me` | bearer | Edit own profile |
| ✅ | PUT | `/me/picture` | bearer | Upload profile picture (stored as a clean 512 px WebP) |
| ✅ | DELETE | `/me/picture` | bearer | Remove the profile picture |
| ✅ | GET | `/pictures/{name}` | - | A stored profile picture |
| ✅ | GET | `/logos/{name}` | - | A stored company logo ([job-postings](job-postings.md#get-logosname)) |
| ✅ | DELETE | `/me` | bearer | Close own account; erased after 30 days |
| ✅ | GET | `/users/{username}` | - | Public profile |
| ✅ | GET | `/me/tokens` | bearer | List API tokens |
| ✅ | POST | `/me/tokens` | bearer | Create an API token (shown once) |
| ✅ | DELETE | `/me/tokens/{public_id}` | bearer | Revoke an API token |
| ✅ | POST | `/mcp` | API token | The MCP server (streamable HTTP, JSON-RPC): tools over the routes below |
| ✅ | POST | `/oauth/register` | - | An AI app registers for Connect Rayume |
| ✅ | GET | `/oauth/authorize` | - | Start Connect Rayume (to the consent page) |
| ✅ | GET | `/oauth/clients/{client_id}` | bearer | The app the consent page names |
| ✅ | POST | `/oauth/approve` | bearer | Allow an app: a one-time code |
| ✅ | POST | `/oauth/token` | - | Swap the code (PKCE) for an API token |
| ✅ | GET | `/experiences` | bearer | List Master Resume entries |
| ✅ | POST | `/experiences` | bearer | Create entry (from fields, or AI structures `raw_text`) |
| ✅ | POST | `/experiences/import` | bearer | AI turns a whole CV's text into entries and fills the empty profile |
| ✅ | GET | `/experiences/{public_id}` | bearer | One entry |
| ✅ | PATCH | `/experiences/{public_id}` | bearer | Edit entry |
| ✅ | POST | `/experiences/{public_id}/refine` | bearer | Re-run AI on `raw_text` |
| ✅ | DELETE | `/experiences/{public_id}` | bearer | Delete entry |
| ✅ | PUT | `/experiences/order` | bearer | Reorder entries |
| ✅ | GET | `/master-texts/{language}` | bearer | The Master's words in one language |
| ✅ | POST | `/master-texts/{language}` | bearer | Translate what is missing (AI) |
| ✅ | PUT | `/master-texts/{language}/profile` | bearer | Correct the profile's translation |
| ✅ | PUT | `/master-texts/{language}/experiences/{public_id}` | bearer | Correct an entry's translation |
| ✅ | GET | `/job-postings` | bearer | List saved jobs |
| ✅ | POST | `/job-postings` | bearer | Save job (AI extracts keywords, scores the fit) |
| ✅ | GET | `/job-postings/{public_id}` | bearer | One job |
| ✅ | PATCH | `/job-postings/{public_id}` | bearer | Edit job, mark it applied, move it to a stage |
| ✅ | POST | `/job-postings/{public_id}/fit` | bearer | Score the Master's fit again |
| ✅ | POST | `/job-postings/fit` | bearer | Score a job's fit without saving it (the extension) |
| ✅ | DELETE | `/job-postings/{public_id}` | bearer | Delete job |
| ✅ | GET | `/skills` | bearer | What my jobs ask for, each skill once |
| ✅ | POST | `/skills/check` | bearer | Check the resume for the stale ones (AI) |
| ✅ | PATCH | `/skills/{public_id}` | bearer | "Not yet": stop asking about one |
| ✅ | GET | `/resumes` | bearer | List resumes (current versions) |
| ✅ | POST | `/resumes` | bearer | Generate a resume (AI) |
| ✅ | GET | `/resumes/{public_id}` | bearer | Current version |
| ✅ | PATCH | `/resumes/{public_id}` | bearer | Rename |
| ✅ | DELETE | `/resumes/{public_id}` | bearer | Delete a resume; it can come back for 30 days |
| ✅ | GET | `/resumes/deleted` | bearer | Resumes deleted in the last 30 days |
| ✅ | POST | `/resumes/{public_id}/undelete` | bearer | Bring a deleted resume back |
| ✅ | POST | `/resumes/{public_id}/duplicate` | bearer | Copy the current version as a new resume (no AI) |
| ✅ | GET | `/resumes/{public_id}/versions` | bearer | Version history |
| ✅ | POST | `/resumes/{public_id}/versions` | bearer | Save an edit or template switch |
| ✅ | GET | `/resumes/{public_id}/versions/{n}` | bearer | One old version |
| ✅ | POST | `/resumes/{public_id}/versions/{n}/restore` | bearer | Copy an old version on top |
| ✅ | POST | `/resumes/{public_id}/regenerate` | bearer | New AI version from the current Master Resume |
| ✅ | POST | `/resumes/{public_id}/changes` | bearer | New AI version from a change asked for in words |
| ✅ | POST | `/resumes/{public_id}/translate` | bearer | The current version in its other language (AI) |
| ✅ | POST | `/resumes/{public_id}/renders/{kind}` | bearer | Queue a PDF or preview |
| ✅ | GET | `/resumes/{public_id}/renders/{kind}` | bearer | Render status and signed URL |
| ✅ | POST | `/renders/live` | bearer | The editor's live preview: LaTeX in, PDF out, nothing stored |
| ✅ | GET | `/files/{token}` | signed token | The PDF behind a signed render URL (404 for anything wrong with the token) |
| ✅ | GET | `/templates` | - | Gallery list and search |
| ✅ | GET | `/templates/{slug}` | - | One template |
| ✅ | GET | `/templates/{slug}/pdf` | - | An imported template's sample PDF |
| ✅ | POST | `/events` | bearer | Report a line added or undone, or a PDF downloaded |
| ✅ | GET | `/events` | bearer | Everything recorded about how I use Rayume |
| ✅ | POST | `/faq/ask` | - | Answer a visitor's question about Rayume (AI, per-IP limit) |

✅ built, blank not built yet.

Not exposed: `logs`, `ai_calls`, `refresh_tokens` and `resume_renders` rows are never addressed by id (see the schema's "Public IDs").

## Conventions

- **JSON** in and out (`Content-Type: application/json`), except `PUT /me/picture` (multipart). Field names are `snake_case`, same as the columns.
- **IDs**: only `public_id` (12-char nanoid), `username` and template `slug` appear in paths and payloads. Internal `uuid`s never leave the backend. Foreign keys in payloads are public ids too (`job_posting_id` means the posting's `public_id`, `template` means the slug).
- **Timestamps**: ISO 8601 with offset, UTC (`2026-11-06T18:25:00Z`).
- **Auth**: `Authorization: Bearer <access_token>` on every "bearer" route. The refresh token travels only in an `HttpOnly` cookie (see [`auth.md`](auth.md)).
- **Ownership**: every query filters by the user from the token. Someone else's resource returns **404**, not 403, so ids can't be probed.
- **PATCH** is partial: omitted fields are left unchanged; sending `null` clears a nullable field.
- **Lists** are not paginated. A user's experiences, jobs and resumes are small. shortcut: no pagination, add `?limit`/`?cursor` when a list gets past a few hundred rows.
- **AI calls** (refine, keyword extraction, generate, regenerate, changes) are synchronous: the request waits for the model and returns the result.

## AI calls and their limits

Every call to a model is one [`ai_calls`](../../database/README.md#ai_calls) row, written by `ai_call` in [`ai_calls.py`](../../../backend/src/backend/ai_calls.py): what it was for, tokens, cost, how it ended. Never content.

**No database while the model works.** The route reads what it needs, `ai_call` checks the limits, saves the row as `running` and commits, which gives the pooled connection back. After the answer the route takes the user's lock, **reads again** and writes. What changed in between wins: an experience edited during its refine is `409 experience_changed`, a resume with a newer version is `409 version_conflict`, a deleted row is its usual `404`.

`429`, before the model is called:

| `detail` | When | `Retry-After` |
|---|---|---|
| `rate_limited` | Another AI call of this user is still running, on any route. One left behind by a crash stops counting after 2 minutes | 60 |
| `rate_limited` | 10 calls in the last minute (only with `RATE_LIMITS_ENABLED`) | 60 |
| `daily_limit` | `AI_CALLS_PER_DAY` (200) for the user in 24 hours, or `AI_CALLS_PER_DAY_TOTAL` (5,000) for everyone. Always on: they cap what we spend | 3600 |

Failed calls count. Four kinds don't take the user's turn or count toward their limits: the fit scored with a saved job, the extension's fit previews ([their own limits](job-postings.md#post-job-postingsfit)), the home page's skill check ([its own](skills.md#post-skillscheck)), and the FAQ ([per IP](faq.md)), which doesn't count toward everyone's day either.

## Errors

FastAPI's default shape: `{"detail": "<message>"}`, or a list of field errors for 422.

| Status | When |
|--------|------|
| 400 | Request is well-formed but not allowed (e.g. reordering with ids that don't match the user's list; `template_only_for_preview`) |
| 401 | Missing, expired or invalid access token; failed login; invalid refresh token |
| 404 | Resource doesn't exist or isn't yours |
| 409 | Unique conflict (email, username) or concurrent version save after retries |
| 413 | Upload too large, or a live preview the compile sandbox calls too large |
| 422 | Body or query fails validation; a live preview that doesn't compile (`latex_error`, with the compiler's lines) |
| 429 | Rate limit hit (auth, AI and live preview routes), the day's AI calls used up (`daily_limit`), too many queued renders (`render_queue_full`), or the compile sandbox's slots full (`preview_busy`) |
| 502 | The LLM provider failed or returned output that doesn't fit the schema (past a length cap is cut, not refused: `ai.fit`), or the compile sandbox didn't answer a live preview (`preview_failed`) |
| 503 | OAuth sign-in or account linking is missing the selected provider’s client ID or secret, or the live preview has no compile sandbox configured (`preview_unavailable`) |
