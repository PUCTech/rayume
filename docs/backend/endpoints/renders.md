# Renders (PDF and previews)

Two ways to a PDF. **Stored renders** (below) are queued, compiled by the dispatcher and kept in R2: downloads, and the PDF a saved version keeps. The **live preview** ([`POST /renders/live`](#post-renderslive)) is the editor's page as it's written: the LaTeX goes to the same sandbox and the PDF comes straight back, with nothing stored.

Table: `resume_renders`. LaTeX can't run on the API host, so compilation is asynchronous: the API queues a row, a dispatcher claims it and has the compile sandbox (Tectonic, isolated, no secrets) compile it. How the sandbox works: [`../architecture/render-worker.md`](../architecture/render-worker.md). Render rows have no public id; the API addresses them by **resume + version + kind (+ template)**.

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant A as API
  participant DB as Postgres
  participant D as Dispatcher
  participant W as LaTeX worker
  participant R as R2 (rayume-renders)

  C->>A: POST /resumes/{id}/renders/pdf
  A->>A: content_hash = hash(content + template source)
  A->>DB: row for (resume_id, kind, template_id, content_hash)?
  alt already ok
    A-->>C: 200 {status: ok, url}
  else none or failed
    A->>DB: insert / reset status = queued
    A-->>C: 202 {status: queued}
  end
  loop dispatcher poll
    D->>DB: claim oldest queued FOR UPDATE SKIP LOCKED, set running
    D->>W: POST /compile (bearer token)
    W-->>D: PDF (or error)
    D->>R: put renders/{render id}.pdf
    D->>DB: set ok + file_url (or failed + error)
  end
  loop every 1-2 s until ok / failed
    C->>A: GET /resumes/{id}/renders/pdf
    A-->>C: {status, url?}
  end
  C->>A: GET /files/{token} (url from the render)
  A->>R: get renders/{render id}.pdf
  R-->>A: PDF bytes
  A-->>C: 200 application/pdf
```

The worker never touches Postgres or R2: it only compiles what the dispatcher sends. If the file is older than the retention minus one day, `GET` reads the row as `failed` (see [Expired files](#expired-files)) and a new `POST` queues it again.

```mermaid
stateDiagram-v2
  [*] --> queued: POST
  queued --> running: dispatcher claims
  running --> ok: compiled + stored in R2
  running --> failed: LaTeX error / timeout
  failed --> queued: POST again
  ok --> queued: POST after the file expired
  ok --> [*]
```

## Render object

```json
{
  "kind": "pdf",
  "version": 3,
  "template": "classic-ats",
  "status": "ok",
  "url": "https://api.rayume.com/files/<token>",
  "error": null,
  "queued_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:04Z"
}
```

- `status`: `queued | running | ok | failed`.
- `url` is a fresh short-lived signed URL to `GET /files/{token}`, only when `ok`. `file_url` (the storage key) is never returned.
- `error` is a short, user-safe message when `failed`. The full compile log stays in the DB.

## Params shared by both routes

| Param | In | Type | Rules |
|-------|----|------|-------|
| `public_id` | path | string | resume |
| `kind` | path | string | `pdf` or `preview`, else 404 |
| `version` | query | int | optional, default the current version |
| `template` | query | string | optional slug, **`preview` only**: render this version's content with another template (the live preview gallery). Default the version's own template |

### POST /resumes/{public_id}/renders/{kind}

Queues a compile, or returns the existing one for identical input. No body.

- `202` Render with `status: queued` (new row, or a `failed` row reset to `queued`).
- `200` Render already `queued`, `running` or `ok` for this exact input: nothing new is queued.
- `400` `template` sent with `kind = pdf`.
- `404` resume, version or template.
- `429` `{"detail": "render_queue_full"}`: the user already has `RENDER_QUEUE_LIMIT_PER_USER` renders queued. Applies to new rows and to resetting a `failed` one; only the `200` case above is exempt.

Gallery: the frontend calls `POST .../renders/preview?template=<slug>` once per template, then polls each.

### GET /resumes/{public_id}/renders/{kind}

Same params. Returns the latest render for the input.

- `200` Render.
- `400` `template` sent with `kind = pdf`.
- `404` nothing was queued for this input yet (or unknown resume/version/template, or an unknown `kind`).

## Identity of a render

A render is addressed by **resume version + kind + template + content**. The row stores `resume_id` (the version's row), `kind`, `template_id` (the template it compiles with) and `content_hash`. The hash is the sha256 of the canonical JSON `[content, template source]`, so the same input always finds the same row, and a changed template source or version content starts a new render. `GET` recomputes the hash and looks the row up; nothing is stored in the URL.

## Live preview

### POST /renders/live

The editor's page as it's written, typeset now. The browser builds the whole document (the template with the resume's body written in, and its font, size and margins; or whatever Code mode holds) and the API passes it to the compile sandbox with `COMPILE_TOKEN`. The PDF comes back in the response. Nothing is stored, queued or logged on success. Code: [`routers/live.py`](../../../backend/src/backend/routers/live.py).

```json
{ "template": "classic", "tex": "\\documentclass[10pt,letterpaper]{article}..." }
```

| Field | Rules |
|-------|-------|
| `template` | A template slug: the class and support files (`common.tex`, `.cls`) the sandbox compiles with |
| `tex` | The whole document, 1 to 100,000 characters. Raw LaTeX: it can't be escaped (Code mode), so the sandbox is its only defence ([security](../../security/README.md#1-latex-injection)) |

- `200` `application/pdf`, `Cache-Control: private, no-store`.
- `401` `invalid_token`.
- `404` `template_not_found`: not in `templates`, or not in the sandbox's image.
- `413` `too_large`: the sandbox refused the size.
- `422` `{"detail": "latex_error", "lines": [...]}`: it didn't compile. `lines` holds only the compiler's `error: file.tex:LINE: message` lines (at most 20), never its transcript. A body that fails validation is the usual `422`.
- `429` `rate_limited` (`Retry-After: 1`): more than `LIVE_PREVIEW_PER_SECOND` a second (burst `LIVE_PREVIEW_BURST`) for this user. `preview_busy`: the sandbox's compile slots are full. The editor tries the same page again a second later, unless a newer one was asked for.
- `502` `preview_failed`: the sandbox didn't answer, timed out (`LIVE_PREVIEW_TIMEOUT_SECONDS`) or answered anything else. Logged as `render.live_unavailable` with the template and the reason only: `timeout`, `status <code>`, or `connection: <error class>` (the class only: httpx messages can quote request headers, the compile token among them), also printed to the app log so it shows on Render.
- `503` `preview_unavailable`: the API has no `RENDER_WORKER_URL` or `COMPILE_TOKEN`.

Each user and template gets a warm directory in the sandbox (`session`, a hash that names neither), so repeated compiles reuse the last one's `.aux`. The sandbox also answers repeats from its cache.

The editor uses it off the dev server, and so does onboarding's desk, once per template with the user's own details and again after each answer changes them (`next dev` keeps compiling with the local Tectonic through `/api/render`). When it answers `502` or `503`, the editor falls back to the stored render of the last saved version, which has the font, size and margins saved with it (`content.setup`). The master has no stored render, so there they're turned off.

## Implementation status

Built: the live preview; both stored-render routes; the queue cap; the dispatcher ([architecture: The dispatcher](../architecture/render-worker.md#the-dispatcher)) that compiles queued rows; storage in the private R2 bucket `rayume-renders` (or the local disk when `R2_BUCKET` is empty, [`storage.py`](../../../backend/src/backend/storage.py)); expired files; signed URLs with `GET /files/{token}`. Code: [`routers/renders.py`](../../../backend/src/backend/routers/renders.py), [`routers/files.py`](../../../backend/src/backend/routers/files.py), [`dispatcher.py`](../../../backend/src/backend/dispatcher.py), [`signing.py`](../../../backend/src/backend/signing.py). The bearer check is [`dependencies.py`](../../../backend/src/backend/dependencies.py).

## Signed URLs

`url` is set only when `status = ok`: `API_PUBLIC_URL/files/<token>`, valid for `FILE_URL_TTL_SECONDS` (300 s by default). The token is `<render id>.<expires unix time>.<HMAC-SHA256 hex>`, signed with `FILE_URL_SECRET`. The route:

### GET /files/{token}

No bearer token: the signature is the authorization.

- `200` `application/pdf` with `Cache-Control: private, no-store`.
- `404` `file_not_found` for everything else: a forged, tampered or expired token, a render that isn't `ok`, a missing file. A caller can't tell which.

The token carries the render's id, never its storage key, so a leaked URL shows only its own file, and only until it expires.

## Expired files

Stored PDFs are deleted after `RENDER_RETENTION_DAYS` (90) by the bucket's lifecycle rule on `renders/`, like `logs`. Old versions can be rendered again. The database row stays `ok`, so the API decides from its `updated_at` (when the file was written):

- From `RENDER_RETENTION_DAYS - 1` days on, the render reads as `status: failed`, `url: null`, `error: "The file expired. Render it again."`. One day early, because R2 deletes within a day of the deadline, so no URL outlives its file.
- A `POST` on it resets it to `queued` and returns `202`, exactly like a failed render (it counts against the queue cap). The dispatcher writes the same key again, which restarts the 90 days.
- `GET /files/{token}` answers `404 file_not_found` for a file that's gone, as for any other missing file.

## Who can read a file

- The bucket is private: no `r2.dev` URL, no custom domain, no CORS. Only the API and the dispatcher hold a key, and that key is limited to this bucket.
- A file leaves the bucket only through `GET /files/{token}`, and a token is only handed out in a render response. Render responses need the owner's bearer token: someone else's resume is `404`. So a user only ever gets URLs for their own resumes.
- A URL expires after `FILE_URL_TTL_SECONDS`, and it names the render's id, never the storage key.

## Failures

When a compile fails, `status = failed` and `error` starts with one short message for the user (the first line, which is all the API returns). The worker's lines and the status code follow in the database only. The list of messages is in [the dispatcher's table](../architecture/render-worker.md#the-dispatcher). A failed render is retried by a new `POST`, which resets it to `queued`.

Rules:

- `error` in the response is the **first line** of the stored error, capped at 200 characters. The stored value may hold more (the database doc says so); the API never returns the rest, nor `file_url`.
- The queue cap counts a user's rows with `status = queued`. It is `RENDER_QUEUE_LIMIT_PER_USER` (default 10, see [`configuration.md`](configuration.md)). Identical input never counts, since it doesn't queue anything.
- A `POST` that finds the same input `queued`, `running` or `ok` returns `200` and changes nothing. A `failed` row is reset to `queued` (its `error` cleared) and returns `202`.
- Two identical `POST`s at once: one inserts, the other gets the unique-key conflict and returns the row that won, as `200`.
- Errors are `{"detail": "<code>"}`: `render_kind_not_found`, `template_only_for_preview`, `resume_not_found`, `template_not_found`, `render_not_found`, `render_queue_full`, and `invalid_token` for 401.
