# MCP server and API tokens

Tables: `api_tokens`, `oauth_clients`, `oauth_codes` (and `logs` for `mcp.call`). Code: [`mcp_server.py`](../../backend/src/backend/mcp_server.py), [`routers/tokens.py`](../../backend/src/backend/routers/tokens.py), [`routers/oauth.py`](../../backend/src/backend/routers/oauth.py). Pages: Settings → Connected apps (`/settings/apps`) and the consent page (`/connect`).

People read how to connect and what each tool does in the public docs at `rayume.com/docs` ([`frontend/app/[lang]/docs/content/`](../../frontend/app/[lang]/docs/content/), English and pt-BR) and connect in Settings → Connected apps; AI tools reading the site find them through `/llms.txt` and `/llms-full.txt`. **A PR that adds, removes or changes a tool updates `docs/content/*/tools.md` (and `mcp.md` there for errors or auth) in both languages.**

Any MCP client (Claude Code, Claude, Codex, Cursor, ChatGPT, Grok, the MCP Inspector) can work with a user's Rayume: read their profile, jobs and resumes, track applications, and write or change resumes with the client's own model, the one the user already pays for. `get_resume_pdf` shows the typeset pages right in the chat (see [The resume view](#the-resume-view)). Two ways in, both ending in the same kind of token: a personal API token made on Connected apps (Claude Code, Codex, Cursor, anything that takes a header), or **Connect Rayume**, OAuth for apps that connect by URL (Claude, ChatGPT, Grok).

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
- **`destructiveHint`** is true where no older version keeps what is replaced; Claude's and ChatGPT's directories ask for all three hints on every tool.
- **No tool deletes** a job, a resume, an experience or an event; the consent page promises it.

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

Consent page (`/connect`): behind the session gate (signed out, sign in comes back to it), it shows the app's name, what it can do, that it can't delete anything, and the host it sends you back to, with Allow and Cancel (`error=access_denied`).

### The resume view

`get_resume_pdf` carries an [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) view, so Claude and ChatGPT draw the typeset resume in the chat instead of a bare link: the tool's `_meta.ui.resourceUri` (and ChatGPT's `openai/outputTemplate`) points at `ui://rayume/resume-v6.html`, a `text/html;profile=mcp-app` resource ([`mcp_view.html`](../../backend/src/backend/mcp_view.html)). Change the URI's version when the view changes: hosts cache it.

- **Data:** the result's `structuredContent` is the card (`resume_id`, `title`, `version`, `template`, the signed `url`, `editor_url` on the site, `fills`, `pages`, `current`, false for an older version, shown without Style and the ask box, and `setup`, the font, size and margins the Style panel starts from); `_meta["rayume/pdf"]` is the PDF itself, base64, read from storage. Hosts pass `_meta` to the view and never to the model, so the PDF costs no context. The text content never claims the view is showing (the model can't tell whether the host drew it: #187); it is for hosts that don't draw the view (or still hold a tool list from before it): it gives the signed PDF link, which lasts a few minutes, and `editor_url`, which doesn't, so the model can pass them on. A client lists tools when a chat starts, so a deploy that adds tools or the view shows only in new chats.
- **Drawing:** the view talks to the host over postMessage (`ui/initialize`, then `ui/notifications/tool-result`; ChatGPT's `window.openai` too) and draws each page with pdf.js on a canvas, with a skeleton sheet until it lands. It follows the host's theme and language (English or pt-BR) and reports its height (`ui/notifications/size-changed`).
- **Network:** none but pdf.js (`pdfjs-dist@6.5.438`, the frontend's version) from `https://cdn.jsdelivr.net`, the one origin in the resource's `_meta.ui.csp.resourceDomains`; `connectDomains` is empty. In the host's sandbox pdf.js can't start a worker and runs on the page's thread, which is fine for a page or two.
- **Buttons:** Download PDF (`ui/download-file` with the PDF, else the signed link through `ui/open-link`) and Open in Rayume (`ui/open-link` to `editor_url`).
- **Style:** pill radios for the template (the eleven set by hand; one outside them shows as its own chip), font, size and margins ("Template's" is null). Apply calls `set_template` and/or `set_resume_style` through the host (`tools/call`; ChatGPT's `window.openai.callTool`), then `get_resume_pdf`, and redraws: no model turn, no Rayume AI. Each Apply is one or two new versions, so it's a button, never on every click. Then `ui/update-model-context` (ChatGPT: `setWidgetState`) tells the model the new template, style and version. Font, size and margins are disabled on a template Rayume can't fill (`fills: false` on the card).
- **Selected text:** pdf.js's `TextLayer` puts the page's text, invisible and selectable, over the canvas. A selection (up to 600 characters) opens a box with Rewrite, Shorten and a free request; each sends the chat a user message (`ui/message`; ChatGPT's `sendFollowUpMessage`) quoting the text and the resume id, asking the client to write the change itself and save it with `edit_resume`, so the user's own AI writes it.
- **Compare with master:** the result is `{resume: <the card>, master: {template, entries}}`, and `_meta` carries two PDFs typeset now and never stored: the resume (`rayume/pdf`) and the master (`rayume/master_pdf`), each with its differences marked in the PDF itself ([`resume_diff.py`](../../backend/src/backend/resume_diff.py)), like GitHub's prose diff or latexdiff. The diff is of the data, not the PDFs: entries match by title, organization and start, a resume's bullets pair with their entry's master bullets when at least half alike, and the words of each pair are compared (case, tags and surrounding punctuation ignored). Words the resume added or changed are marked on the resume (success's `-text` shade on a light success tint); the master's words it left out, on the master (error's). Wholly new or left-out bullets and entries are marked whole, skills by name. The marks are `\rayadd`/`\raydel`: a tinted box behind each word, smashed and kerned back, and tinted glue for the space between two marked words, so a run reads as one band and the page keeps its plain line breaks. They travel through `tex_text` as private-use characters (U+E000–E005), stripped from the user's text first, and need only `xcolor`, already in the worker's cache. A resume in hand-written LaTeX, or on a template Rayume doesn't write, shows its stored PDF unmarked (its master in classic); a side the worker can't typeset falls back to the stored PDF (resume) or a note (master). Download gives the signed link, the clean PDF. Below 720 px the two show one at a time, with tabs. Only the resume's side is selectable (for Rewrite, Shorten, Ask). An overlay drawn over pdf.js's text was tried first and dropped: line boxes guessed from text runs look wrong, and a one-word change tinted a whole line.
- **Zoom and the reader:** − and + step through 50–300% (100% is always one of the steps); a trackpad pinch (ctrl+wheel in Chrome and Firefox, `gesturechange` in Safari) or ctrl/⌘ + scroll zooms smoothly around the cursor. The sheets stretch at once and are drawn again sharp 260 ms after the last step. A redraw of the same pages (zoom, resize, the reader) keeps every sheet and swaps in its canvas and text layer once they're fully drawn off the page, so nothing is rebuilt and nothing blinks; only a new PDF builds the board anew and fades its pages in. Away from 100% the well is **locked** (`.well.locked`): it keeps the height it had at 100% and scrolls both ways, like a PDF viewer. So zooming never changes the document's height (the view sends no `size-changed`, and the host never resizes the iframe mid-zoom, which in Claude desktop showed a blank frame: #189), and one trackpad gesture pans diagonally, since both axes belong to one scroller (with the vertical axis on the host, a gesture moved only one). Back at 100% it lets go, and a plain vertical scroll over the pages reaches the host again; the well contains overscroll sideways only (`overscroll-behavior-x`). The reader contains both. A click on a page (not a drag or a selection) opens the reader: `ui/request-display-mode` `fullscreen` (ChatGPT: `requestDisplayMode`), with the pages fixed over the view and the view blurred behind them; Close, Esc or a click beside the pages goes back (`inline`). The view stops reporting its height while reading, so a host without full screen keeps the iframe's size.
- **No forms:** hosts sandbox the view without `allow-forms`, which blocks form submission (the `submit` event never fires), so every action is a button's click (Enter in the ask box too).

Tested by hand in a fake host (a sandboxed iframe answering the protocol) at 390 px and desktop width, light and dark, English and pt-BR, with real PDFs from Tectonic: Apply's three tool calls and the context update, and a selection's message.

### Logs

Every tool call writes one `mcp.call` log: `{"tool", "client" (the token's public_id), "status" ("ok", or the route's status code, or "422")}`. Never arguments, results or the token. The routes it calls write their own logs, `ai_calls` rows and [events](api.md) (`source` `mcp`) as usual; `get_resume_pdf` counts as `resume.downloaded`.
