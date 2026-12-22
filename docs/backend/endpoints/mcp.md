# MCP server and API tokens

Tables: `api_tokens`, `oauth_clients`, `oauth_codes` (and `logs` for `mcp.call`). Code: [`mcp_server.py`](../../../backend/src/backend/mcp_server.py), [`routers/tokens.py`](../../../backend/src/backend/routers/tokens.py), [`routers/oauth.py`](../../../backend/src/backend/routers/oauth.py). Pages: Settings → Connected apps (`/settings/apps`) and the consent page (`/connect`).

People read how to connect and what each tool does in the public docs at `rayume.com/docs` ([`frontend/app/[lang]/docs/content/`](../../../frontend/app/[lang]/docs/content/), English and pt-BR) and connect in Settings → Connected apps; AI tools reading the site find them through `/llms.txt` and `/llms-full.txt`. **A PR that adds, removes or changes a tool updates `docs/content/*/tools.md` (and `mcp.md` there for errors or auth) in both languages.**

Any MCP client (Claude Code, Claude, Codex, Cursor, ChatGPT, Grok, the MCP Inspector) can work with a user's Rayume: read their profile, jobs and resumes, save jobs, mark them applied, and write or change resumes with Rayume's own AI, or with the client's own model (the user's own AI subscription): switch the template, set the font, size and margins, rewrite the text, or rewrite the LaTeX itself, each saved as a new version with no Rayume AI call. `get_resume_pdf` shows the typeset pages right in the chat (see [The resume view](#the-resume-view)). Two ways in, both ending in the same kind of token: a personal API token made on Connected apps (Claude Code, Codex, Cursor, anything that takes a header), or **Connect Rayume**, OAuth for apps that connect by URL (Claude, ChatGPT, Grok). [Proposal](../../proposals/product-review.md#2-an-mcp-server-so-any-ai-can-use-rayume).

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

Each tool calls the route function that does the same thing, so ownership (someone else's id is `not_found`), validation, AI limits and logs are the routes' own. A route's error comes back as a tool error with its code and, for the codes an agent can act on, a short hint (`resume_not_found: call list_resumes for ids`, `rate_limited: wait a minute, then try again`); bad arguments as `invalid_arguments: <field>: <message>`. Every tool publishes an output schema, so its answer also arrives as structured content (a list wrapped as `{"result": [...]}`). Every tool also has a `title` ("Save job", "Mark job as applied"), which Claude shows as the step's label instead of the function name; tools that take a readable argument list it before the id (`rename_resume` the new title, `mark_applied` the day), since the client shows one argument beside the label.

| Tool | Arguments | Same as | Hints |
|------|-----------|---------|-------|
| `get_profile` | - | `GET /me` | read-only |
| `update_profile` | `name`, `profession`, `summary`, `phone`, `address`, `links` (all optional; `""` clears the four text fields, `links` replaces the list, `[]` clears it) | `PATCH /me` | write |
| `list_experiences` | `type`, `include_raw_text` (default false: `raw_text` comes back `null`, halving the reply) | `GET /experiences` | read-only |
| `add_experience` | `type`, `text` | `POST /experiences` with `raw_text` (AI) | write |
| `update_experience` | `experience_id`, `type`, `text`, `data` (all optional; `data` replaces the whole entry) | `PATCH /experiences/{id}` | write |
| `refine_experience` | `experience_id` | `POST /experiences/{id}/refine` (AI) | write |
| `reorder_experiences` | `experience_ids` (every one, once each) | `PUT /experiences/order` | write |
| `import_cv` | `text` (the CV's text, up to 20,000 characters) | `POST /experiences/import` (AI) | write |
| `list_jobs` | - | `GET /job-postings` | read-only |
| `get_job` | `job_id` | `GET /job-postings/{id}` | read-only |
| `save_job` | `title`, `company`, `description`, `url` (optional) | `POST /job-postings` (AI keywords) | write |
| `mark_applied` | `applied_on` (required: the user's own day, since the server runs in UTC and has no time zone; `null` moves the job back to saved), `job_id`, then `resume_id` and `resume_version` (optional) | `PATCH /job-postings/{id}` | write |
| `list_resumes` | - | `GET /resumes` (with each one's `version`, `created_at` of that version and `updated_at`) | read-only |
| `get_resume` | `resume_id` | `GET /resumes/{id}` | read-only |
| `create_resume` | `title`, `job_id` (optional), `template` (default `classic`), `language` (optional) | `POST /resumes` (AI) | write |
| `change_resume` | `resume_id`, `request` | `POST /resumes/{id}/changes` (AI) | write |
| `regenerate_resume` | `resume_id` | `POST /resumes/{id}/regenerate` (AI) | write |
| `translate_resume` | `language`, `resume_id` | `POST /resumes/{id}/translate` (AI) | write |
| `rename_resume` | `title`, `resume_id` | `PATCH /resumes/{id}` | write |
| `duplicate_resume` | `resume_id` | `POST /resumes/{id}/duplicate` | write |
| `list_resume_versions` | `resume_id` | `GET /resumes/{id}/versions` | read-only |
| `get_resume_version` | `resume_id`, `version` | `GET /resumes/{id}/versions/{n}` | read-only |
| `restore_resume_version` | `resume_id`, `version` | `POST /resumes/{id}/versions/{n}/restore` | write |
| `get_resume_pdf` ("Show resume") | `resume_id` | `POST` then `GET /resumes/{id}/renders/pdf`, waiting up to 45 s; shows the [resume view](#the-resume-view) | write, idempotent |
| `compare_with_master` ("Compare with master") | `resume_id` | the resume and the Master Resume (profile and every experience, in order), both compiled now in the resume's template and style with their differences marked (classic when Rayume doesn't write that template), never stored; shows both in the [resume view](#the-resume-view) | write, idempotent |
| `set_template` | `template`, `resume_id` | `POST /resumes/{id}/versions` with `template` (drops hand-written `tex`) | write |
| `set_resume_style` | `resume_id`, `font`, `size`, `margin` (each null for the template's own; the three replace `content.setup`) | `POST /resumes/{id}/versions` with the current content and the new `setup` | write |
| `edit_resume` | `resume_id`, `base_version`, `profile`, `entries` | `POST /resumes/{id}/versions` with that content, the current `setup`, no `tex`; `version_conflict` when `base_version` isn't current | write |
| `get_resume_latex` | `resume_id` | The whole document a version is typeset from: `content.tex`, or the template with its setup and the body written in (`latex.document`); `{version, template, hand_written, tex}`. `400 template_not_supported` for an imported template with no body builder | read-only |
| `edit_resume_latex` | `resume_id`, `base_version`, `tex` | Compiled first by the worker (`422 latex_error: <the compiler's error lines>`, so the agent can fix it; a worker that's down or unset doesn't block), then `POST /resumes/{id}/versions` with `content.tex` | write |
| `list_templates` | `search`, `tags`, `ats`, `limit` (default 25, at most 100), `offset` | `GET /templates`, then sorted and paged | read-only |
| `get_template` | `slug` | `GET /templates/{slug}`, without `tex_source` | read-only |

No tool deletes anything: deleting stays on the site. Write tools are marked `destructiveHint: false`, read tools `readOnlyHint: true`, so clients can skip or ask for confirmation. `get_resume_pdf` is a write because it may queue a render (a `resume_renders` row); asking twice gives the same file.

Behaviour the routes don't have:

- **`list_templates`** answers `{"total", "templates"}` with a slim card per template (`slug`, `name`, `ats`, `layout`, `language`, `popular`, `fills`), the ones Rayume can write in (`fills`) first, then ATS-friendly, then most used, then by name. The gallery's full card (abstract, URLs, author, timestamps) for all 328 templates was about 290,000 characters, more than Claude reads from one tool; 25 slim cards are under 4,000. `get_template` has the full card for one.
- **`create_resume` doesn't duplicate on retry.** A client that times out during the minute-long AI call often retries. The tool first returns an existing resume with the same title and job whose version 1 was made in the last 10 minutes instead of writing another; a retry while the first call still runs gets `rate_limited`, "wait a minute, then try again". Its description also tells agents not to retry and to call `list_resumes` first.
- **`get_resume_pdf` gives its database connection back while it waits** (it commits before each one-second sleep), so a few clients waiting for PDFs can't drain the pool. The AI tools hold theirs through the Gemini call, like the site's own routes, but only one per user: a second AI call while one runs gets `rate_limited` at once instead of waiting.
- `list_jobs` and `list_resumes` aren't paged, like the API. Fine at today's sizes; page them the way `list_templates` does if a reply grows past what a client reads.

### The resume view

`get_resume_pdf` carries an [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) view, so Claude and ChatGPT draw the typeset resume in the chat instead of a bare link: the tool's `_meta.ui.resourceUri` (and ChatGPT's `openai/outputTemplate`) points at `ui://rayume/resume-v5.html`, a `text/html;profile=mcp-app` resource ([`mcp_view.html`](../../../backend/src/backend/mcp_view.html)). Change the URI's version when the view changes: hosts cache it.

- **Data:** the result's `structuredContent` is the card (`resume_id`, `title`, `version`, `template`, the signed `url`, `editor_url` on the site, `fills`, and `setup`, the font, size and margins the Style panel starts from); `_meta["rayume/pdf"]` is the PDF itself, base64, read from storage. Hosts pass `_meta` to the view and never to the model, so the PDF costs no context. The text content never claims the view is showing (the model can't tell whether the host drew it: #187); it is for hosts that don't draw the view (or still hold a tool list from before it): it gives the signed PDF link, which lasts a few minutes, and `editor_url`, which doesn't, so the model can pass them on. A client lists tools when a chat starts, so a deploy that adds tools or the view shows only in new chats.
- **Drawing:** the view talks to the host over postMessage (`ui/initialize`, then `ui/notifications/tool-result`; ChatGPT's `window.openai` too) and draws each page with pdf.js on a canvas, with a skeleton sheet until it lands. It follows the host's theme and language (English or pt-BR) and reports its height (`ui/notifications/size-changed`).
- **Network:** none but pdf.js (`pdfjs-dist@6.5.438`, the frontend's version) from `https://cdn.jsdelivr.net`, the one origin in the resource's `_meta.ui.csp.resourceDomains`; `connectDomains` is empty. In the host's sandbox pdf.js can't start a worker and runs on the page's thread, which is fine for a page or two.
- **Buttons:** Download PDF (`ui/download-file` with the PDF, else the signed link through `ui/open-link`) and Open in Rayume (`ui/open-link` to `editor_url`).
- **Style:** pill radios for the template (the eleven set by hand; one outside them shows as its own chip), font, size and margins ("Template's" is null). Apply calls `set_template` and/or `set_resume_style` through the host (`tools/call`; ChatGPT's `window.openai.callTool`), then `get_resume_pdf`, and redraws: no model turn, no Rayume AI. Each Apply is one or two new versions, so it's a button, never on every click. Then `ui/update-model-context` (ChatGPT: `setWidgetState`) tells the model the new template, style and version. Font, size and margins are disabled on a template Rayume can't fill (`fills: false` on the card).
- **Selected text:** pdf.js's `TextLayer` puts the page's text, invisible and selectable, over the canvas. A selection (up to 600 characters) opens a box with Rewrite, Shorten and a free request; each sends the chat a user message (`ui/message`; ChatGPT's `sendFollowUpMessage`) quoting the text and the resume id, asking the client to write the change itself and save it with `edit_resume`, so the user's own AI writes it.
- **Compare with master:** the result is `{resume: <the card>, master: {template, entries}}`, and `_meta` carries two PDFs typeset now and never stored: the resume (`rayume/pdf`) and the master (`rayume/master_pdf`), each with its differences marked in the PDF itself ([`resume_diff.py`](../../../backend/src/backend/resume_diff.py)), like GitHub's prose diff or latexdiff. The diff is of the data, not the PDFs: entries match by title, organization and start, a resume's bullets pair with their entry's master bullets when at least half alike, and the words of each pair are compared (case, tags and surrounding punctuation ignored). Words the resume added or changed are marked on the resume (success's `-text` shade on a light success tint); the master's words it left out, on the master (error's). Wholly new or left-out bullets and entries are marked whole, skills by name. The marks are `\rayadd`/`\raydel`: a tinted box behind each word, smashed and kerned back, and tinted glue for the space between two marked words, so a run reads as one band and the page keeps its plain line breaks. They travel through `tex_text` as private-use characters (U+E000–E005), stripped from the user's text first, and need only `xcolor`, already in the worker's cache. A resume in hand-written LaTeX, or on a template Rayume doesn't write, shows its stored PDF unmarked (its master in classic); a side the worker can't typeset falls back to the stored PDF (resume) or a note (master). Download gives the signed link, the clean PDF. Below 720 px the two show one at a time, with tabs. Only the resume's side is selectable (for Rewrite, Shorten, Ask). An overlay drawn over pdf.js's text was tried first and dropped: line boxes guessed from text runs look wrong, and a one-word change tinted a whole line.
- **Zoom and the reader:** − and + step through 50–300% (100% is always one of the steps); a trackpad pinch (ctrl+wheel in Chrome and Firefox, `gesturechange` in Safari) or ctrl/⌘ + scroll zooms smoothly around the cursor. The sheets stretch at once and are drawn again sharp 260 ms after the last step. A redraw of the same pages (zoom, resize, the reader) keeps every sheet and swaps in its canvas and text layer once they're fully drawn off the page, so nothing is rebuilt and nothing blinks; only a new PDF builds the board anew and fades its pages in. Away from 100% the well is **locked** (`.well.locked`): it keeps the height it had at 100% and scrolls both ways, like a PDF viewer. So zooming never changes the document's height (the view sends no `size-changed`, and the host never resizes the iframe mid-zoom, which in Claude desktop showed a blank frame: #189), and one trackpad gesture pans diagonally, since both axes belong to one scroller (with the vertical axis on the host, a gesture moved only one). Back at 100% it lets go, and a plain vertical scroll over the pages reaches the host again; the well contains overscroll sideways only (`overscroll-behavior-x`). The reader contains both. A click on a page (not a drag or a selection) opens the reader: `ui/request-display-mode` `fullscreen` (ChatGPT: `requestDisplayMode`), with the pages fixed over the view and the view blurred behind them; Close, Esc or a click beside the pages goes back (`inline`). The view stops reporting its height while reading, so a host without full screen keeps the iframe's size.
- **No forms:** hosts sandbox the view without `allow-forms`, which blocks form submission (the `submit` event never fires), so every action is a button's click (Enter in the ask box too).

Tested by hand in a fake host (a sandboxed iframe answering the protocol) at 390 px and desktop width, light and dark, English and pt-BR, with real PDFs from Tectonic: Apply's three tool calls and the context update, and a selection's message.

### Logs

Every tool call writes one `mcp.call` log: `{"tool", "client" (the token's public_id), "status" ("ok", or the route's status code, or "422")}`. Never arguments, results or the token. The routes it calls write their own logs, `ai_calls` rows and [events](events.md) (`source` `mcp`) as usual; `get_resume_pdf` counts as `resume.downloaded`.

## Tests

`backend/tests/test_oauth.py` (needs Postgres): the discovery documents and the 401 header, the whole flow to a token that opens `/mcp` and shows on Connected apps, a wrong verifier or redirect, a code used twice, an expired code, a code for another app, an unknown app or redirect never redirected, the errors that go back to the app, the redirect rules, approving without a session, the token cap. Postman covers the four OAuth routes (Users folder). The whole flow was also run with the MCP SDK's own OAuth client and the real consent page.

`backend/tests/test_mcp.py` (needs Postgres): tokens shown once and stored hashed, per user, the cap, an API token refused on REST and on `/me/tokens`; `/mcp` without a token, with a JWT, with a revoked one; the tool list, titles, hints and output schemas; tools acting as the token's user and logging without content; someone else's resume and its hint; bad arguments; clearing profile fields and setting links; the DNS-rebinding host; `/mcp` without the slash; the PDF wait; `list_templates` slim, ordered and paged and `get_template` without LaTeX; `list_experiences` without `raw_text`; editing and reordering entries; `create_resume` returning the resume a retry already wrote; `mark_applied` with the user's day, a resume version, and `null` to undo; resume versions, restore, rename and duplicate; the view's resource and the PDF in `_meta`; `set_template`, `set_resume_style` (and a font outside the list refused), `edit_resume` keeping the style and refusing a stale base, and the LaTeX round trip (a compile error comes back, a good document is saved and read back as hand-written). The AI tools (`refine_experience`, `import_cv`, `regenerate_resume`) call the same functions as their routes, whose AI paths are tested in `test_experiences.py` and `test_resumes.py`. Postman covers `/me/tokens` (Users folder); it can't speak MCP, so the tools are tested with pytest and the SDK's own client.
