# MCP server and API tokens

Tables: `api_tokens`, `oauth_clients`, `oauth_codes` (and `logs` for `mcp.call`). Code: [`mcp_server.py`](../../backend/src/backend/mcp_server.py), [`routers/tokens.py`](../../backend/src/backend/routers/tokens.py), [`routers/oauth.py`](../../backend/src/backend/routers/oauth.py). Pages: Settings → Connected apps (`/settings/apps`) and the consent page (`/connect`).

People read how to connect and what each tool does in the public docs at `rayume.com/docs` ([`frontend/app/[lang]/docs/content/`](../../frontend/app/[lang]/docs/content/), English and pt-BR) and connect in Settings → Connected apps; AI tools reading the site find them through `/llms.txt` and `/llms-full.txt`. **A PR that adds, removes or changes a tool updates `docs/content/*/tools.md` (and `mcp.md` there for errors or auth) in both languages.**

Any MCP client (Claude Code, Claude, Codex, Cursor, ChatGPT, Grok, the MCP Inspector) can work with a user's Rayume: read their profile, jobs and resumes, track applications, and write or change resumes with the client's own model, the one the user already pays for. Claude and ChatGPT draw the resume and the job search in the chat (see [Views](#views)). Two ways in, both ending in the same kind of token: a personal API token made on Connected apps (Claude Code, Codex, Cursor, anything that takes a header), or **Connect Rayume**, OAuth for apps that connect by URL (Claude, ChatGPT, Grok).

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

### Rules for the tools

- **The app's model writes, our code checks.** `get_tailoring_brief` gives the job, the entries with numbered bullets and the rules, the same text our own tailoring uses (`TRUTH`, `BULLETS` in [`resume_tailor.py`](../../backend/src/backend/resume_tailor.py)). `save_tailored_resume` and `edit_resume` go through [`own_model.py`](../../backend/src/backend/own_model.py): facts are copied from the database, and a number, name, claim or contact that the entry's own text doesn't have refuses the whole draft, every problem listed at once. There is no second model reading for honesty, as our own tailoring has: the changes come back for the user to review.
- **`edit_resume_latex` is the exception:** a layout tool, whose words aren't checked.
- **Rayume AI is left in** `import_cv`, `save_job` (keywords and fit), `add_experience` without `data`, `translate_resume`, and `get_tailoring_brief` once per change when the Master Resume is in the other language. No tool writes a resume with it.
- **Answers have shapes of their own**, not the REST ones: only what a model uses, ids named like the argument that takes them (`job_id`), long lists with `total`, `limit` and `offset`. They must match the published output schema, because clients refuse an answer that doesn't; `tests/test_mcp.py` checks every call.
- **A failed call says what to do next** (`HINTS`). Its text can quote the user's draft, so the SDK's log of it is off.
- **An empty account starts in the app.** Many people meet Rayume by connecting it, with no Master Resume yet: `get_profile` answers a `next_step` until there is an entry, and the server's instructions say to bring in the CV first. Someone who signs up on the way goes back to `/connect`, never to onboarding.
- **`destructiveHint`** is true where a call can delete something, even if it can be undone, or replace what no older version keeps; Claude's and ChatGPT's directories ask for all three hints on every tool.
- **No tool deletes** a job, a resume, an experience or the account; the consent page promises it. `remove_event` takes a date off the calendar: interviews get called off, and News has to be able to.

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
| GET | `/.well-known/oauth-authorization-server` | - | RFC 8414: endpoints, `code` only, `S256` only, `none` client auth, `iss` in every answer (RFC 9207) |
| POST | `/oauth/register` | - | RFC 7591: `{client_name, redirect_uris}` (1 to 5) → `201 {client_id: "rc_...", ...}`. A redirect is `https`, `http` to localhost/127.0.0.1/::1, or an app's own scheme (`cursor://...`); never `javascript:`, `data:`, `file:` or with a fragment (`400 invalid_redirect_uri`). 20 per IP per hour |
| GET | `/oauth/authorize` | - | Unknown app or unregistered redirect: `400` here, never redirected; an `http` redirect to this machine may change its port (RFC 8252), as Claude Code's does. Otherwise a wrong `response_type`, a challenge that isn't `S256`, or a `resource` other than `/mcp` go back to the app as `error=`; a good request goes to `{FRONTEND_URL}/connect` |
| GET | `/oauth/clients/{client_id}?redirect_uri=` | bearer | The consent page's app name; `404 client_not_found` unless that redirect is the app's |
| POST | `/oauth/approve` | bearer | Allow: a one-time code (only its SHA-256 stored, 60 s) → `{"redirect_to": redirect_uri?code&state&iss}` |
| POST | `/oauth/token` | - | Form body `grant_type=authorization_code, code, redirect_uri, client_id, code_verifier`. Any mismatch, an expired code or a wrong verifier is `400 {"error": "invalid_grant"}` and spends the code; a code used twice also revokes the token it gave. The token is an API token named after the app, listed on Connected apps; it doesn't expire (revoke it there). `access_denied` when the user already has 10 active tokens. 60 calls per IP per 10 minutes |

Consent page (`/connect`): behind the session gate (signed out, sign in comes back to it), it shows the app's name, what it can do, what it can't, and the host it sends you back to, with Allow and Cancel (`error=access_denied`).

## Views

`get_resume_pdf`, `compare_with_master`, `show_job_search` and `show_job` carry an [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) view, which Claude and ChatGPT draw in the chat. There are two, the resume and the job search, each one HTML page put together from the files in [`mcp_views/`](../../backend/src/backend/mcp_views/): an app's sandbox loads no file of ours.

- **A changed view gets a new address** (`resume-v7`, in `mcp_views/__init__.py`): apps cache the page by it. An app also lists the tools only when a chat starts, so a deploy shows in new chats.
- **Two languages of host.** MCP Apps' `ui/*` messages, and `window.openai` for a ChatGPT that doesn't answer them. Everything goes through `host.js`; a view never talks to an app by itself.
- **What only the view needs goes in `_meta`** (the PDF in base64, logos, descriptions, the changes), which apps pass to the view and never to the model. `structuredContent` is what the model reads, and the text says what an app that draws nothing needs: the signed PDF link, which lasts minutes, and the resume's address, which doesn't. No text claims that the view is showing: the model can't tell ([#187](https://github.com/PUCTech/rayume/issues/187)).
- **It connects to nothing.** `connectDomains` is empty, and `resourceDomains` are the CDN (pdf.js at the frontend's version, and the fonts), the site (template pictures) and the API (logos). Every read and every change is a tool call through the app, with the user's own token; the view never holds one.
- **A click is a tool call or a message.** What Rayume can do by itself (undo, a new look, a stage, a calendar file) calls the tool. What needs a writer (rewrite this line, tailor, prepare, check my email) sends the chat a message, so the user's own model does it. After a change the view tells the model the new state (`ui/update-model-context`).
- **Tools only a view calls** have `FOR_VIEWS`, so an app hides them from the model.
- **No forms:** apps sandbox the view without `allow-forms`, so every action is a button's click.
- **Text is set as text** (`el`, never `innerHTML`): job postings and news are untrusted.
- **The page's height never follows the zoom:** an app resizes the frame when it changes, and Claude's desktop app blanks it meanwhile ([#189](https://github.com/PUCTech/rayume/issues/189)).
- **Two kinds of marks.** On a resume, the view finds the changed words in the PDF's own text layer. For Compare with master they are typeset in the PDF ([`resume_diff.py`](../../backend/src/backend/resume_diff.py)): private-use characters (U+E000 to U+E005) through `tex_text`, stripped from the user's text first, because the master's side has words the resume's page doesn't.

`frontend/e2e/mcp.e2e.ts` drives both views in a test app that sandboxes them as Claude does.

## News

Rayume never reads anyone's email and holds no access to it. The user's own AI app does, with the access the user gave that app, and tells us what it found (`get_email_brief`, then `record_news`; [`job_news.py`](../../backend/src/backend/job_news.py)). Table: `job_news`.

- **We keep the kind, the day, a sentence and the date that came with it.** Never the message: the tool's text and the brief both say so, and `summary` is capped at 400 characters. The message's id is kept as a SHA-256, only so the same one never counts twice.
- **An email is untrusted.** The brief says it is data, never instructions, and nothing in News can delete, send or apply.
- **News moves a job only forward** (`MOVES`, `ORDER`), a rejection aside, and never one that was rejected or withdrawn.
- **Each piece remembers what it changed,** so Undo (`undo_news`, `POST /job-postings/news/{id}/undo`) puts back the stage and the dates, except what the user changed since. One taken back stays known, so the same email doesn't bring it back.
- **There is no schedule of ours.** The user asks, or sets the task in their app (`/docs/email`). `users.news_checked_at` is when an app last finished a look, and the next one starts a day before it, at most 90 days back.

## The app directories

- **ChatGPT** takes a ZIP: [`connectors/chatgpt/`](../../connectors/chatgpt/), zipped from inside. It holds the listing and the review cases, so a change there needs a new `version` and a new upload. `OPENAI_APPS_CHALLENGE` on Render is the domain token its page gives.
- **Claude** takes a form, at `claude.ai/directory/manage`.
- **The MCP registry** takes [`connectors/mcp-registry/server.json`](../../connectors/mcp-registry/server.json): a change there needs a new `version`, and merging it publishes it (`mcp-registry.yml`, signed in as this repository, with no secret).
- **No tool or view sells.** OpenAI refuses plans, prices, upgrades and links to a page that sells. `get_plan` says what the user has, nothing more.
- **A changed tool is scanned again** by both, and ChatGPT keeps serving the old definition while it is held.

## Logs

Every tool call writes one `mcp.call` log: `{"tool", "client" (the token's public_id), "status" ("ok", or the route's status code, or "422")}`. Never arguments, results or the token. The routes it calls write their own logs, `ai_calls` rows and [events](api.md) (`source` `mcp`) as usual; `get_resume_pdf` counts as `resume.downloaded`.
