# Renders (PDF and previews)

Table: `resume_renders`. LaTeX can't run on the API host, so compilation is asynchronous: the API queues a row, a dispatcher claims it and has the compile sandbox (Tectonic, isolated, no secrets) compile it. How the sandbox works: [`../architecture/render-worker.md`](../architecture/render-worker.md). Render rows have no public id; the API addresses them by **resume + version + kind (+ template)**.

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant A as API
  participant DB as Postgres
  participant W as LaTeX worker
  participant S as Object storage

  C->>A: POST /resumes/{id}/renders/pdf
  A->>A: content_hash = hash(content + template source)
  A->>DB: row for (resume_id, kind, content_hash)?
  alt already ok
    A-->>C: 200 {status: ok, url}
  else none or failed
    A->>DB: insert / reset status = queued
    A-->>C: 202 {status: queued}
  end
  loop worker poll
    W->>DB: claim oldest queued FOR UPDATE SKIP LOCKED, set running
    W->>W: POST /compile to the sandbox
    W->>S: upload file
    W->>DB: set ok + file_url (or failed + error)
  end
  loop every 1-2 s until ok / failed
    C->>A: GET /resumes/{id}/renders/pdf
    A-->>C: {status, url?}
  end
```

```mermaid
stateDiagram-v2
  [*] --> queued: POST
  queued --> running: worker claims
  running --> ok: compiled + uploaded
  running --> failed: LaTeX error / timeout
  failed --> queued: POST again
  ok --> [*]
```

## Render object

```json
{
  "kind": "pdf",
  "version": 3,
  "template": "classic-ats",
  "status": "ok",
  "url": "https://storage.../signed?expires=...",
  "error": null,
  "queued_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:04Z"
}
```

- `status`: `queued | running | ok | failed`.
- `url` is a fresh short-lived signed URL, only when `ok`. `file_url` (the storage path) is never returned.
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
- `429` too many queued renders for this user.

Gallery: the frontend calls `POST .../renders/preview?template=<slug>` once per template, then polls each.

### GET /resumes/{public_id}/renders/{kind}

Same params. Returns the latest render for the input.

- `200` Render.
- `400` `template` sent with `kind = pdf`.
- `404` nothing was queued for this input yet (or unknown resume/version/template, or an unknown `kind`).

## Identity of a render

A render is addressed by **resume version + kind + template + content**. The row stores `resume_id` (the version's row), `kind`, `template_id` (the template it compiles with) and `content_hash`. The hash is the sha256 of the canonical JSON `[content, template source]`, so the same input always finds the same row, and a changed template source or version content starts a new render. `GET` recomputes the hash and looks the row up; nothing is stored in the URL.

## Implementation status

Built in `feat/renders-api`: both routes, the queue cap, the response shape and the error codes below. **Not built yet:** the dispatcher that compiles queued rows (next PR), so rows stay `queued` until then, and signed `url`s, so `url` is always `null`. The code is [`routers/renders.py`](../../../backend/src/backend/routers/renders.py). Auth is [`dependencies.py`](../../../backend/src/backend/dependencies.py).

Rules as built:

- `error` in the response is the **first line** of the stored error, capped at 200 characters. The stored value may hold more (the database doc says so); the API never returns the rest, nor `file_url`.
- The queue cap counts a user's rows with `status = queued`. It is `RENDER_QUEUE_LIMIT_PER_USER` (default 10, see [`configuration.md`](configuration.md)). Identical input never counts, since it doesn't queue anything.
- A `POST` that finds the same input `queued`, `running` or `ok` returns `200` and changes nothing. A `failed` row is reset to `queued` (its `error` cleared) and returns `202`.
- Two identical `POST`s at once: one inserts, the other gets the unique-key conflict and returns the row that won, as `200`.
- Errors are `{"detail": "<code>"}`: `render_kind_not_found`, `template_only_for_preview`, `resume_not_found`, `template_not_found`, `render_not_found`, `render_queue_full`, and `invalid_token` for 401.
