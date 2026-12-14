# MCP server and API tokens

Tables: `api_tokens`, `oauth_clients`, `oauth_codes` (and `logs` for `mcp.call`). Code: [`mcp_server.py`](../../../backend/src/backend/mcp_server.py), [`routers/tokens.py`](../../../backend/src/backend/routers/tokens.py), [`routers/oauth.py`](../../../backend/src/backend/routers/oauth.py). Pages: Settings → Connected apps (`/settings/apps`) and the consent page (`/connect`).

Any MCP client (Claude Code, Claude, Cursor, ChatGPT, the MCP Inspector) can work with a user's Rayume: read their profile, jobs and resumes, save jobs, mark them applied, and write or change resumes with Rayume's own AI. Two ways in, both ending in the same kind of token: a personal API token made on Connected apps (Claude Code, Cursor, anything that takes a header), or **Connect Rayume**, OAuth for apps that connect by URL (Claude, ChatGPT). [Proposal](../../proposals/product-review.md#2-an-mcp-server-so-any-ai-can-use-rayume).

## API tokens

Managed only with a signed-in session (the access JWT). An API token can't create, list or revoke tokens, and isn't accepted on any REST route.

| Method | Path | Body | Answers |
|--------|------|------|---------|
| GET | `/me/tokens` | - | `200` your tokens, newest first, revoked ones included, never their value |
| POST | `/me/tokens` | `{"name": "Claude"}` (1 to 60 chars) | `201` the token object plus `"token": "rym_..."`, the only time it's shown; `409 too_many_tokens` past 10 active |
| DELETE | `/me/tokens/{public_id}` | - | `204`; it stops working at once; again is a no-op; `404 token_not_found` for someone else's |

```json
{
  "public_id": "2YxH_aRhOHSa",
  "name": "Claude",
  "created_at": "2026-12-14T05:10:00Z",
  "last_used_at": "2026-12-14T05:12:31Z",
  "revoked_at": null
}
```

Only the SHA-256 of a token is stored. `last_used_at` is updated at most once a minute. Creating and revoking write `api_token.created` and `api_token.revoked` logs.

## The MCP server

- **Address:** `{API}/mcp` (`https://api.rayume.com/mcp`), with or without the trailing slash (no redirect).
- **Transport:** streamable HTTP, stateless (any API instance answers any request), JSON responses. Protocol from the official Python SDK (`mcp`, its `MCPServer`).
- **Auth:** `Authorization: Bearer rym_...` on every request; anything else is `401 {"detail": "invalid_token"}` with `WWW-Authenticate: Bearer resource_metadata="{API}/.well-known/oauth-protected-resource/mcp"`, which is where an app starts Connect Rayume. A session JWT is refused here too. A revoked token or a disabled user stops at once.
- **Host check:** DNS-rebinding protection allows only the API's own host (from `API_PUBLIC_URL`), localhost and the test client; a browser `Origin` must be one of `CORS_ORIGINS`.

Connect from Claude Code:

```
claude mcp add --transport http rayume https://api.rayume.com/mcp --header "Authorization: Bearer rym_..."
```

or any client with an `mcp.json`: `{"mcpServers": {"rayume": {"url": "https://api.rayume.com/mcp", "headers": {"Authorization": "Bearer rym_..."}}}}`.

## Connect Rayume (OAuth)

In-house OAuth 2.1 for public clients (no secrets), as the MCP spec asks, minus anything that would make the API fetch a URL a client gives (so no client ID metadata documents; apps register themselves instead).

```mermaid
sequenceDiagram
  participant App as AI app
  participant API as api.rayume.com
  participant Site as rayume.com/connect
  App->>API: POST /mcp (no token)
  API-->>App: 401, resource_metadata=...
  App->>API: GET /.well-known/oauth-protected-resource/mcp, /.well-known/oauth-authorization-server
  App->>API: POST /oauth/register {client_name, redirect_uris}
  App->>API: GET /oauth/authorize?client_id&redirect_uri&code_challenge (S256)&state&resource
  API-->>Site: 302 /connect?... (sign in first if needed)
  Site->>API: POST /oauth/approve (session JWT)
  Site-->>App: redirect_uri?code&state&iss
  App->>API: POST /oauth/token (code, code_verifier)
  API-->>App: {"access_token": "rym_...", "token_type": "Bearer"}
```

| Method | Path | Auth | What it does |
|--------|------|------|--------------|
| GET | `/.well-known/oauth-protected-resource` (and `/mcp`) | - | RFC 9728: `/mcp` is protected by this API's own authorization server |
| GET | `/.well-known/oauth-authorization-server` | - | RFC 8414: endpoints, `code` only, `S256` only, `none` client auth |
| POST | `/oauth/register` | - | RFC 7591: `{client_name, redirect_uris}` (1 to 5) → `201 {client_id: "rc_...", ...}`. A redirect is `https`, `http` to localhost/127.0.0.1/::1, or an app's own scheme (`cursor://...`); never `javascript:`, `data:`, `file:` or with a fragment (`400 invalid_redirect_uri`). 20 per IP per hour |
| GET | `/oauth/authorize` | - | Unknown app or unregistered redirect: `400` here, never redirected. Otherwise a wrong `response_type`, a challenge that isn't `S256`, or a `resource` other than `/mcp` go back to the app as `error=`; a good request goes to `{FRONTEND_URL}/connect` |
| GET | `/oauth/clients/{client_id}?redirect_uri=` | bearer | The consent page's app name; `404 client_not_found` unless that redirect is the app's |
| POST | `/oauth/approve` | bearer | Allow: a one-time code (only its SHA-256 stored, 60 s) → `{"redirect_to": redirect_uri?code&state&iss}` |
| POST | `/oauth/token` | - | Form body `grant_type=authorization_code, code, redirect_uri, client_id, code_verifier`. Any mismatch, an expired code or a wrong verifier is `400 {"error": "invalid_grant"}` and spends the code; a code used twice also revokes the token it gave. The token is an API token named after the app, listed on Connected apps; it doesn't expire (revoke it there). `access_denied` when the user already has 10 active tokens. 60 calls per IP per 10 minutes |

Consent page (`/connect`): behind the session gate (signed out, sign in comes back to it), it shows the app's name, what it can do, that it can't delete anything, and the host it sends you back to, with Allow and Cancel (`error=access_denied`).

### Tools

Each tool calls the route function that does the same thing, so ownership (someone else's id is `not_found`), validation, AI limits and logs are the routes' own. A route's error comes back as a tool error with its code (`resume_not_found`, `rate_limited`, `tailor_failed`...); bad arguments as `invalid_arguments: <field>: <message>`.

| Tool | Arguments | Same as | Hints |
|------|-----------|---------|-------|
| `get_profile` | - | `GET /me` | read-only |
| `update_profile` | `name`, `profession`, `summary`, `phone`, `address` (all optional) | `PATCH /me` | write |
| `list_experiences` | `type` (optional) | `GET /experiences` | read-only |
| `add_experience` | `type`, `text` | `POST /experiences` with `raw_text` (AI) | write |
| `list_jobs` | - | `GET /job-postings` | read-only |
| `get_job` | `job_id` | `GET /job-postings/{id}` | read-only |
| `save_job` | `title`, `company`, `description`, `url` (optional) | `POST /job-postings` (AI keywords) | write |
| `mark_applied` | `job_id`, `applied_on` (default today), `resume_id` (optional) | `PATCH /job-postings/{id}` | write |
| `list_resumes` | - | `GET /resumes` | read-only |
| `get_resume` | `resume_id` | `GET /resumes/{id}` | read-only |
| `create_resume` | `title`, `job_id` (optional), `template` (default `classic`) | `POST /resumes` (AI) | write |
| `change_resume` | `resume_id`, `request` | `POST /resumes/{id}/changes` (AI) | write |
| `get_resume_pdf` | `resume_id` | `POST` then `GET /resumes/{id}/renders/pdf`, waiting up to 45 s | read-only |
| `list_templates` | `search` (optional) | `GET /templates` | read-only |

No tool deletes anything: deleting stays on the site. Write tools are marked `destructiveHint: false`, read tools `readOnlyHint: true`, so clients can skip or ask for confirmation.

### Logs

Every tool call writes one `mcp.call` log: `{"tool", "client" (the token's public_id), "status" ("ok", or the route's status code, or "422")}`. Never arguments, results or the token. The routes it calls write their own logs (`ai.call` and so on) as usual.

## Tests

`backend/tests/test_oauth.py` (needs Postgres): the discovery documents and the 401 header, the whole flow to a token that opens `/mcp` and shows on Connected apps, a wrong verifier or redirect, a code used twice, an expired code, a code for another app, an unknown app or redirect never redirected, the errors that go back to the app, the redirect rules, approving without a session, the token cap. Postman covers the four OAuth routes (Users folder). The whole flow was also run with the MCP SDK's own OAuth client and the real consent page.

`backend/tests/test_mcp.py` (needs Postgres): tokens shown once and stored hashed, per user, the cap, an API token refused on REST and on `/me/tokens`; `/mcp` without a token, with a JWT, with a revoked one; the tool list and hints; tools acting as the token's user and logging without content; someone else's resume; bad arguments; the DNS-rebinding host; `/mcp` without the slash. Postman covers `/me/tokens` (Users folder); it can't speak MCP, so the tools are tested with pytest and the SDK's own client.
