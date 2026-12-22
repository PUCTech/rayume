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
  "language": "en",
  "keywords": ["Python", "Kubernetes", "mentoring"],
  "logo_url": "https://api.rayume.com/logos/Zq3x9Kp0aB1cD2eF3gH4iJ.webp",
  "fit": { "score": 82, "stack": true, "level": true, "education": true, "seniority": "intern",
           "scored_at": "2026-11-06T18:25:01Z", "met": ["Python", "mentoring"] },
  "applied_on": "2026-11-08",
  "stage": "interviewing",
  "stage_on": "2026-11-20",
  "sent_resume": { "public_id": "V1StGXR8_Z5j", "version": 3, "title": "Backend, Acme" },
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

`language` is what the posting is written in (`en` or `pt-BR`), worked out from its words when it's saved or its description changes, with no AI. Null for any other language, one too short to tell, and jobs saved before it existed. Resumes for the job are written in it.

`applied_on` is the day the user says they applied (`YYYY-MM-DD`), or null while the job is only saved. `sent_resume` is the resume version that went with the application, or null (none picked, or the resume was deleted since: the UI says "Resume deleted").

`stage` is where the job stands: `saved`, `applied`, `interviewing`, `offer`, `rejected` or `withdrawn`. `stage_on` is the day it got there, null while it is saved. Both are in the list too.

`logo_url` is the API's copy of the company's logo, or null (a pasted job, or no usable logo). It's in the list too. See `logo_source` below and `GET /logos/{name}`.

`fit` is how well the user's Master Resume fits the job, or null (never scored, or the model failed). It's in the list too. `score` is 0 to 100; `stack` (has used most of the tools asked for), `level` (the experience level matches) and `education` (meets the requirement, or there is none) are yes or no; `seniority` is the level the job is for (`intern`, `junior`, `mid`, `senior`). One call to a Decisions model (`DECISION_MODEL`, OpenRouter's `/decisions`, `job_fit.py`) answers all of it: it reads the Master Resume (no contacts, no soft skills) and the posting, each in its own delimiter, and returns only numbers and fixed choices, never text, so the posting can move a score but can't write to the page. It's a fit, not an ATS pass or fail. `met` lists the `keywords` the Master Resume backs up, by meaning and across languages ("Bancos de dados" is met by PostgreSQL): one yes/no question per keyword in a second call to the same model, which reads the Master Resume and the keywords, not the posting. It's null when that call failed or never ran (jobs scored before it existed, and `POST /job-postings/fit`); the score stands without it. The site rescores a job when it's opened with no `met`, or when an experience changed after `scored_at`.

`keywords` is AI output, not user-editable: at most 30 strings of at most 40 characters each ([security](../../security/README.md), prompt injection). Keywords that contain an email, phone number or URL are dropped; `description` is stored as sent. Each is the posting's own words for one of the user's [skills](skills.md), so `keywords` and `fit.met` are read from there: a skill found in the resume for one job is met in all of them. `fit.met` is null while one was never checked. A job from before December 2026 has only the words, until `backfill_skills` reads it again.

Every route needs a bearer token (`401` `invalid_token` otherwise). Bodies with unknown fields get `422`.

**AI quota.** Create, and an Update that changes `description`, call the AI and share the user's [AI limits](README.md#ai-calls-and-their-limits): one call at a time, 10 a minute, 200 a day.

### GET /job-postings

- `200` `[JobPosting]`, newest first. List items omit `description` to keep the payload small, and keep `applied_on` and `sent_resume`, so `/jobs` works out its counts on the client.

### POST /job-postings

Used by both the web app and the extension. Runs the AI keyword extraction (synchronous). The model gets the names of the skills the user's other jobs asked for and reuses them; only a skill not checked since the resume last changed is checked, so a job that asks for nothing new costs one Decisions call.

| Body field | Type | Rules |
|------------|------|-------|
| `title` | string | required, 1 to 200 |
| `company` | string | required, 1 to 200 |
| `url` | string \| null | optional HTTP(S) URL of up to 2,083 characters, or null for pasted jobs |
| `description` | string | required, 1 to 20000 |
| `logo_source` | string \| null | optional: where the company's logo is (the extension sends LinkedIn's). Never stored or returned |

- `201` JobPosting, with `fit` scored. Logs `job_posting.created`; `ai_calls` gets `keywords` and `fit` (the score's, which doesn't count toward the quota). A failed score leaves `fit` null and still saves the job.
- **Logo copy.** With a `logo_source` on `https://media.licdn.com` (port 443, no other host), the API fetches it once: no redirects, 5 s timeout, at most 512 KB, a JPEG, PNG or WebP of at most 2048 × 2048. It re-encodes the pixels to a WebP of at most 128 × 128 and sets `logo_url`. Any other host, or any failure, leaves `logo_url` null and still saves the job. LinkedIn's links are signed and expire, and loading them would tell LinkedIn each time /jobs opens, hence the copy ([security](../../security/README.md), SSRF).
- `422`, `429` ([AI limits](README.md#ai-calls-and-their-limits)).
- `502` `{"detail": "keyword_extraction_failed"}`: the model failed (after up to 3 retries on a 5xx), timed out (30 s per attempt) or returned output that doesn't fit the schema. Nothing is saved except the failed call's row.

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
| `applied_on` | string \| null | optional `YYYY-MM-DD`, from the day before the job was saved to tomorrow (a day of slack each way for time zones); null moves the job back to saved and clears `sent_resume`, `stage` and `stage_on` too. A day on a saved job makes it `applied` |
| `stage` | string | optional, one of the six. Any but `saved` needs `applied_on`, stored or in the same body; `saved` does what a null `applied_on` does |
| `stage_on` | string \| null | optional `YYYY-MM-DD`, same range as `applied_on`. Left out when the stage changes, it is today (UTC). For `applied` it is always `applied_on` |
| `sent_resume` | object \| null | optional `{"public_id", "version"}`, one of the user's resumes; `version` is optional and defaults to the current one; null clears it. Needs `applied_on`, stored or in the same body |

- `200` JobPosting. An empty body returns the job unchanged. Sending the same `description` makes no AI call.
- `404` `job_posting_not_found`; `404` `{"detail": "resume_not_found"}`: unknown resume or version, **or someone else's**.
- `422` (including an explicit `null` for `title`, `company` or `description`); `422` `{"detail": "applied_on_out_of_range"}`; `422` `{"detail": "not_applied"}`: `sent_resume`, or a stage past `saved`, on a job that isn't applied; `422` `{"detail": "stage_on_out_of_range"}`. These are checked before the AI call, so they never spend one, and nothing is changed.
- `applied_on`, `stage` and `sent_resume` never trigger keyword extraction. A new `description` rescores `fit` too (a failure keeps the old one).
- `429` ([AI limits](README.md#ai-calls-and-their-limits)) and `502` `keyword_extraction_failed` only when `description` changes. On `502` nothing is changed, not even the other fields in the body.

Existing resumes keep the content they were tailored with; only new generations see the edit.

### POST /job-postings/{public_id}/fit

Scores `fit` again from the current Master Resume (after the user changed it), and checks the job's stale skills. No body.

- `200` JobPosting with the new `fit`. Its `ai_calls` row is a `rescore`, which counts toward the AI quota.
- `404` `job_posting_not_found`; `429` ([AI limits](README.md#ai-calls-and-their-limits)).
- `502` `{"detail": "fit_failed"}`: the model failed; the old `fit` stays.

### POST /job-postings/fit

Scores a job that isn't saved: the extension calls it for the job the user opened on LinkedIn ([extension](../../extension/README.md#the-fit-score)). Same model and Master Resume as `fit` above. **Saves nothing**: no posting, no description; the job's text goes to the model and nowhere else.

```json
{ "title": "Backend Intern", "company": "Acme", "description": "..." }
```

`title` and `company` 1–200 characters, `description` 1–20,000 (the caps of `POST /job-postings`). Any other field is `422`.

- `200` `{"fit": {...}}`, the `fit` object above. One `ai_calls` row, `fit_preview`, never the job's text.
- `400` `{"detail": "no_experiences"}`: the Master Resume is empty.
- `429` `{"detail": "rate_limited"}` with `Retry-After`: its own limits, counted from those rows and apart from the AI quota. **30 a minute** (only with `RATE_LIMITS_ENABLED`, like the quota) and **300 a day**, which always applies: it's a cost cap (about $0.0001 a score, so $0.03 a user a day at worst). No per-user lock, so a preview never waits on or 429s because of a tailoring in flight; two at the same instant can pass a cap by one. `daily_limit` when everyone's day is used up.
- `502` `{"detail": "fit_failed"}`: the model failed, timed out (15 s) or answered off-schema. Logged, nothing else.

### DELETE /job-postings/{public_id}

- `204`, no body. Resumes tailored to it stay, with `job_posting_id` set to null (`on delete set null`). Its stored logo is deleted.
- `404`.

### GET /logos/{name}

A stored company logo, no token needed (like the company's own logo anywhere; the name is random).

- `200` `image/webp` with `Cache-Control: public, max-age=31536000, immutable` and `X-Content-Type-Options: nosniff`.
- `404` `{"detail": "logo_not_found"}`: a name that isn't 22 url-safe characters plus `.webp`, or no such file.
