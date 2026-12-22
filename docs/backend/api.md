# API rules

> Status: **current**. What holds for every route, and the behaviour you can't see from one route's code. Each route's fields and errors are in its code (`backend/src/backend/routers/`, `schemas.py`) and drawn at `http://localhost:8000/docs`; a working request for each is in `postman/`. AI apps: [`mcp.md`](mcp.md).

## Every route

- JSON with `snake_case` fields. Times are ISO 8601 in UTC.
- **Ids:** only `public_id`, `username` and a template's `slug` leave the API, never a `uuid`.
- **Someone else's resource is a `404`**, never a `403`, so ids can't be probed. Every query filters by the token's user.
- `PATCH` is partial: a field left out stays, `null` clears it.
- Lists aren't paginated.
- Errors are `{"detail": "<code>"}`, or FastAPI's list of fields for `422`.

| Status | When |
|---|---|
| 400 | Well formed but not allowed |
| 401 | No valid access token, a failed sign-in, or a bad refresh cookie |
| 404 | Doesn't exist, or isn't yours |
| 409 | Taken (email, username), or changed since you read it |
| 413 | Upload or live preview too large |
| 422 | Fails validation, or LaTeX that doesn't compile (`latex_error`) |
| 429 | A limit, with `Retry-After` |
| 502 | The AI or the compile sandbox failed. Nothing is saved |
| 503 | Something isn't configured (a sign-in provider, the sandbox) |

## AI calls

Every call goes through `ai_call` (`ai_calls.py`), which writes one row: purpose, tokens, cost, result. Never content.

- **Hold no database connection while the model works.** Read, check the limits, commit, call the model, then take the lock and **read again** before writing. What changed meanwhile wins, with a `409`.
- **Limits:** one call at a time per user, 10 a minute, `AI_CALLS_PER_DAY` per user and `AI_CALLS_PER_DAY_TOTAL` for everyone. Failed calls count.
- The fit score, the extension's previews, the skill check and the FAQ have their own limits instead.

## Sign-in

- **Access token:** a JWT of about 15 minutes, kept in memory only. It carries its session (`sid`) and dies with it.
- **Refresh cookie:** `<session id>.<secret>`, `HttpOnly`, `Path=/auth`. Each refresh changes the secret. The previous one still works, because its answer may have been lost; an older one looks stolen and ends the session.
- **One refresh at a time per browser:** `frontend/lib/auth.ts` queues tabs behind a Web Lock. The extension can't share that lock, which is the other reason the previous secret works.
- **The site and the API must be on the same site** (`rayume.com`, `api.rayume.com`), or the `SameSite=Lax` cookie is never sent.
- **LinkedIn gets no PKCE.** Its web flow answers `401 invalid_client` when PKCE fields are added. GitHub and Google keep it; `state` protects all three.
- **A provider's email that already has an account** never signs in to it silently. The user signs in the old way and links the provider.
- An unconfirmed email blocks nothing.
- Deleting an account disables it, and signing in within 30 days brings it back. Then it's erased.

## Resumes

- **Every change is a new version.** Restoring copies an old version to the top. Saving takes the version you started from, and answers `409 version_conflict` if there's a newer one.
- **Tailoring** (`resume_tailor.py`) lets the model choose and order entries and rewrite their lines, and nothing else. `grounded()` drops a line with a number, name or claim its own entry doesn't have. For a job it takes three steps: one call plans (entries, bullets by number, skills, summary), one small call per entry words its bullets without seeing the posting (`rewrite.py`), and a last one checks each rewrite. A failed or refused rewrite keeps the user's line. They share one `ai_calls` row.
- **Language:** the job's, else the Master Resume's. The Master Resume is put in that language first (`translate.py`), and tailoring then works in one language. If the translation loses a number or a tool, the original language is used.
- **A change asked for in words** copies the facts from the database again, so a title or date edited by hand on that resume goes back to the Master Resume's.
- Changing template drops hand-written LaTeX, and keeps the font, size and margins.
- Sections always print in the same order.
