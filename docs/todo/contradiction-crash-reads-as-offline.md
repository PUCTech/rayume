# A server error reaches the site as "couldn't reach Rayume"

> Kind: `contradiction`. Found: 2026-12-13 in a Claude Code session on `feat/footer-status` (`2313b0b`), when local signup hit a 500 (the API ran a branch's migration-dependent code against the shared dev database, which didn't have the column yet).
> Blocks: nothing; until it's fixed, every unhandled API error tells people to check their connection.

## What the code does

- `backend/src/backend/main.py:30`: `CORSMiddleware` is added with `app.add_middleware`, so it sits inside Starlette's `ServerErrorMiddleware`. An unhandled exception becomes a `500` with `text/plain` body `Internal Server Error` and **no `Access-Control-Allow-Origin`**. Seen with `POST /auth/register`: `500`, `content-type: text/plain`, no CORS headers.
- The browser hides a cross-origin response without CORS headers, so `fetch` rejects as if the network failed. `frontend/lib/auth.ts:48` turns that into `new ApiError(0)`, and status 0 is worded as offline: `frontend/lib/api.ts:92` ("Can't reach Rayume. Check your connection.") and `frontend/app/[lang]/onboarding/shell.tsx:21` ("We couldn't reach Rayume. Check your connection and try again.").
- Net effect: a bug on our side tells the person their internet is down, and the site can't tell a crash from an outage.

## What the docs say

[`docs/backend/endpoints/README.md#errors`](../backend/endpoints/README.md#errors): every error is `{"detail": "<message>"}` with a listed status. A crash returns neither the shape nor any status the browser can read.

## Proposed change

Make crash responses readable by the site, in the API:

1. An outermost ASGI wrapper (or a middleware added after `CORSMiddleware`, so it runs inside it) that catches unhandled exceptions, logs them, and returns `500` `{"detail": "internal_error"}`. Because it runs inside `CORSMiddleware`, the response gets the CORS headers like any other.
2. Document `500` `internal_error` in the errors table.
3. Frontend: word a `500` as ours ("Something went wrong on our side. Try again in a moment."), and keep status 0 for real network failures. `say()` in `lib/api.ts` and `explain()` in `app/[lang]/onboarding/shell.tsx` both need it.
4. A test: a route that raises returns `500` JSON with `access-control-allow-origin` for an allowed origin.
