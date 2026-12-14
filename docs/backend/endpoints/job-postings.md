# Job postings

Table: `job_postings`. Jobs captured by the browser extension or pasted in the app (job tailoring).

> **Seeded:** `python -m backend.seed` gives the demo user three made-up jobs, `demojob00001` to `demojob00003`, with hand-written keywords. Postman's `Job postings/` folder starts on `demojob00001`.

## JobPosting object

```json
{
  "public_id": "Pq8sN2xTb4Ze",
  "title": "Senior Backend Engineer",
  "company": "Acme",
  "url": "https://jobs.acme.com/123",
  "description": "We are looking for...",
  "keywords": ["Python", "Kubernetes", "mentoring"],
  "applied_on": "2026-11-08",
  "sent_resume": { "public_id": "V1StGXR8_Z5j", "version": 3, "title": "Backend, Acme" },
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

`applied_on` is the day the user says they applied (`YYYY-MM-DD`), or null while the job is only saved. `sent_resume` is the resume version that went with the application, or null (none picked, or the resume was deleted since: the UI says "Resume deleted").

`keywords` is AI output, not user-editable: at most 30 strings of at most 40 characters each ([security](../../security/README.md), prompt injection). Keywords that contain an email, phone number or URL are dropped; `description` is stored as sent.

Every route needs a bearer token (`401` `invalid_token` otherwise). Bodies with unknown fields get `422`.

**AI quota.** Create, and an Update that changes `description`, call Gemini. Each call, successful or not, writes an `ai.call` log row, and both routes share 10 calls per user per minute: past that, `429` `{"detail": "rate_limited"}` with `Retry-After: 60`, before the model is called. Only with `RATE_LIMITS_ENABLED=true`.

### GET /job-postings

- `200` `[JobPosting]`, newest first. List items omit `description` to keep the payload small, and keep `applied_on` and `sent_resume`, so `/jobs` works out its counts on the client.

### POST /job-postings

Used by both the web app and the extension. Runs the AI keyword extraction (synchronous).

| Body field | Type | Rules |
|------------|------|-------|
| `title` | string | required, 1 to 200 |
| `company` | string | required, 1 to 200 |
| `url` | string \| null | optional HTTP(S) URL of up to 2,083 characters, or null for pasted jobs |
| `description` | string | required, 1 to 20000 |

- `201` JobPosting. Logs `job_posting.created` and `ai.call`.
- `422`, `429` `rate_limited`.
- `502` `{"detail": "keyword_extraction_failed"}`: the model failed (after up to 3 retries on a 5xx), timed out (30 s per attempt) or returned output that doesn't fit the schema. Nothing is saved except the failed `ai.call` log row.

Saving the same `url` twice creates two rows (no unique constraint in the schema).

### GET /job-postings/{public_id}

- `200` JobPosting with `description`.
- `404` `{"detail": "job_posting_not_found"}`: unknown id **or someone else's job**. Same for PATCH and DELETE.

### PATCH /job-postings/{public_id}

| Body field | Type | Rules |
|------------|------|-------|
| `title` | string | optional, 1 to 200, not null |
| `company` | string | optional, 1 to 200, not null |
| `url` | string \| null | optional HTTP(S) URL of up to 2,083 characters, or null to clear it |
| `description` | string | optional, 1 to 20000, not null; when it differs from the stored one, `keywords` are re-extracted |
| `notes` | string \| null | optional, up to 5000 characters: the user's own notes (who they talked to, interview days); never sent to the AI. Returned on `GET /job-postings/{id}` and every write, not in the list |
| `applied_on` | string \| null | optional `YYYY-MM-DD`, from the day before the job was saved to tomorrow (a day of slack each way for time zones); null moves the job back to saved and clears `sent_resume` too |
| `sent_resume` | object \| null | optional `{"public_id", "version"}`, one of the user's resumes; `version` is optional and defaults to the current one; null clears it. Needs `applied_on`, stored or in the same body |

- `200` JobPosting. An empty body returns the job unchanged. Sending the same `description` makes no AI call.
- `404` `job_posting_not_found`; `404` `{"detail": "resume_not_found"}`: unknown resume or version, **or someone else's**.
- `422` (including an explicit `null` for `title`, `company` or `description`); `422` `{"detail": "applied_on_out_of_range"}`; `422` `{"detail": "not_applied"}`: `sent_resume` on a job that isn't applied. These are checked before the AI call, so they never spend one, and nothing is changed.
- `applied_on` and `sent_resume` never trigger keyword extraction.
- `429` `rate_limited` and `502` `keyword_extraction_failed` only when `description` changes. On `502` nothing is changed, not even the other fields in the body.

Existing resumes keep the content they were tailored with; only new generations see the edit.

### DELETE /job-postings/{public_id}

- `204`, no body. Resumes tailored to it stay, with `job_posting_id` set to null (`on delete set null`).
- `404`.
