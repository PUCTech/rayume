# Database Schema (final)

> Status: **accepted**. Merged from the proposals in [`sketch/`](sketch/) (Raul, Thierry, Lorenzo).
> PostgreSQL via SQLAlchemy 2 + psycopg 3. Product context: [`../PROJECT.md`](../PROJECT.md).
> The original instructions for the proposal round are archived in [`sketch/README.md`](sketch/README.md).

## Sources

| Part | Taken from |
|------|------------|
| Base tables (`users`, `experiences`, `resumes`, `templates`) | Raul |
| `updated_at` columns, `refresh_tokens.family_id`, JWT validation rules, complete resume snapshots | Thierry |
| `job_postings` and `resume_renders` tables | Lorenzo, with `timestamptz` timestamps added |
| `public_id`, `users.disabled_at`, resume versioning, `logs` | New team requirements |

## Conventions

- `snake_case` plural table names, English identifiers.
- Primary keys are `uuid` and **never leave the backend**. Rows the API addresses directly have a `public_id` (see below).
- **Every timestamp is `timestamptz`.** No `timestamp` without time zone, no `date` for audit columns.
- `created_at timestamptz not null default now()` on every table. `updated_at timestamptz not null default now()` on every mutable table, set by the backend on each update (SQLAlchemy `onupdate=func.now()`).

## Diagram

```mermaid
erDiagram
  USERS ||--o{ EXPERIENCES : has
  USERS ||--o{ MASTER_TEXTS : "words per language"
  EXPERIENCES ||--o{ MASTER_TEXTS : "in the other language"
  USERS ||--o{ JOB_POSTINGS : saves
  USERS ||--o{ RESUMES : owns
  USERS ||--o{ SESSIONS : "is signed in on"
  USERS ||--o{ REFRESH_TOKENS : "had, before sessions"
  USERS ||--o{ PASSWORD_RESET_TOKENS : resets
  USERS ||--o{ API_TOKENS : "connects apps with"
  OAUTH_CLIENTS ||--o{ OAUTH_CODES : "asks for"
  USERS ||--o{ OAUTH_CODES : approves
  API_TOKENS |o--o{ OAUTH_CODES : "issued from"
  USERS |o--o{ LOGS : triggers
  USERS ||--o{ RESUME_DOCUMENTS : owns
  RESUME_DOCUMENTS ||--|{ RESUMES : "has versions"
  JOB_POSTINGS |o--o{ RESUME_DOCUMENTS : tailors
  JOB_POSTINGS |o--o{ RESUMES : tailors
  RESUMES |o--o{ JOB_POSTINGS : "sent with"
  TEMPLATES ||--o{ RESUMES : renders
  RESUMES ||--o{ RESUME_RENDERS : compiles
  TEMPLATES ||--o{ RESUME_RENDERS : "rendered with"
  USERS ||--o{ CHAT_MESSAGES : chats
  USERS ||--o{ CHATS : keeps
  USERS |o--o{ AI_CALLS : "asked for"
  USERS |o--o{ EVENTS : did
  AI_CALLS |o--o{ EVENTS : suggested
  AI_CALLS |o--o{ RESUMES : wrote
  RESUMES |o--o{ CHAT_MESSAGES : "about"
  USERS ||--o{ USER_SKILLS : "is asked for"
  JOB_POSTINGS ||--o{ JOB_SKILLS : asks
  USER_SKILLS ||--o{ JOB_SKILLS : is

  USERS {
    uuid id PK
    text public_id UK
    text username UK
    text email UK
    text password_hash
    text github_id UK
    text google_id UK
    text linkedin_id UK
    text name
    text profession
    text summary
    text phone
    text address
    text career_stage
    text target_role
    text picture_url
    text language
    text resume_language
    jsonb links
    jsonb preferences
    timestamptz onboarded_at
    timestamptz email_verified_at
    timestamptz disabled_at
    timestamptz erase_after
    timestamptz created_at
    timestamptz updated_at
  }

  EXPERIENCES {
    uuid id PK
    text public_id UK
    uuid user_id FK
    experience_type type
    text raw_text
    jsonb data
    int position
    timestamptz deleted_at
    timestamptz created_at
    timestamptz updated_at
  }

  JOB_POSTINGS {
    uuid id PK
    text public_id UK
    uuid user_id FK
    text title
    text company
    text url
    text description
    jsonb keywords
    date applied_on
    text stage
    date stage_on
    uuid sent_resume_id FK
    timestamptz created_at
    timestamptz updated_at
  }

  USER_SKILLS {
    uuid id PK
    text public_id UK
    uuid user_id FK
    text key "unique with user_id"
    text kind "tool, practice, field, language, trait"
    jsonb names
    text status "shown, missing, unknown"
    timestamptz checked_at
    timestamptz hidden_at
    timestamptz created_at
    timestamptz updated_at
  }

  JOB_SKILLS {
    uuid job_posting_id PK
    uuid user_skill_id PK
    text label
    int position
  }

  RESUME_DOCUMENTS {
    uuid id PK
    text public_id UK
    uuid user_id FK
    uuid job_posting_id FK
    text title
    timestamptz deleted_at
    timestamptz created_at
    timestamptz updated_at
  }

  RESUMES {
    uuid id PK
    uuid document_id FK
    text public_id
    int version
    uuid user_id FK
    uuid template_id FK
    uuid job_posting_id FK
    text title
    jsonb content
    text origin
    uuid ai_call_id FK
    timestamptz created_at
    timestamptz updated_at
  }

  RESUME_RENDERS {
    uuid id PK
    uuid resume_id FK
    uuid template_id FK
    render_kind kind
    render_status status
    text content_hash
    text file_url
    text error
    timestamptz created_at
    timestamptz updated_at
  }

  TEMPLATES {
    uuid id PK
    text slug UK
    text name
    text tex_source
    text preview_url
    text pdf_url
    text[] tags
    timestamptz created_at
    timestamptz updated_at
  }

  SESSIONS {
    uuid id PK
    text public_id UK
    uuid user_id FK
    text secret_hash
    text previous_hash
    timestamptz rotated_at
    timestamptz last_seen_at
    timestamptz expires_at
    timestamptz ended_at
    text end_reason
    text client
    text user_agent
    varchar2 country
    timestamptz created_at
  }

  RATE_LIMITS {
    text key PK
    timestamptz window_start
    int count
  }

  REFRESH_TOKENS {
    uuid id PK
    uuid user_id FK
    uuid family_id
    text token_hash UK
    timestamptz expires_at
    timestamptz revoked_at
    text user_agent
    varchar2 country
    boolean extension
    timestamptz created_at
  }

  PASSWORD_RESET_TOKENS {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
  }

  AI_CALLS {
    uuid id PK
    uuid user_id FK "null for a visitor"
    text purpose
    text model
    text prompt_version
    int input_tokens
    int output_tokens
    numeric cost_usd
    boolean contacts_removed
    text status "running, ok, failed"
    text error
    timestamptz started_at
    timestamptz finished_at
    uuid entity_id
  }

  MASTER_TEXTS {
    uuid id PK
    uuid user_id FK
    uuid experience_id FK "null for the profile"
    text language "en, pt-BR"
    jsonb data
    text source_hash
    timestamptz edited_at
    timestamptz created_at
    timestamptz updated_at
  }

  EVENTS {
    uuid id PK
    uuid user_id FK
    uuid session_id
    text source "web, extension, mcp"
    text name
    text entity_type
    uuid entity_id
    uuid ai_call_id FK
    jsonb props
    timestamptz created_at
  }

  LOGS {
    uuid id PK
    uuid user_id FK
    log_level level
    text event
    text entity_type
    uuid entity_id
    jsonb data
    inet ip
    timestamptz created_at
  }
```

Enums:
- `experience_type`: `professional | education | project | certification | volunteering`
- `render_kind`: `pdf | preview`
- `render_status`: `queued | running | ok | failed`
- `log_level`: `info | warning | error`
- `chat_role`: `user | assistant`

Result: 22 tables. That is above the "about 2 to 5" guideline from the proposal round; the extra tables come from in-scope features (job tailoring, async LaTeX compilation, the chat) and the logging requirement. `chat_messages` came after the schema was accepted (December 2026), for the extension's chat, `chats` for the home page's, `password_reset_tokens` for "Forgot password", `api_tokens`, `oauth_clients` and `oauth_codes` for the MCP server, and `sessions`, `rate_limits`, `ai_calls`, `events`, `user_skills`, `job_skills`, `resume_documents` and `master_texts` for [schema v2](../proposals/schema-v2.md).

## Public IDs

`users`, `experiences`, `job_postings` and `resumes` have a `public_id text not null`: a short random id (e.g. a 12-character nanoid) generated by the backend. It is what appears in URLs and API payloads (`/resumes/V1StGXR8_Z5j`). The `uuid` PK stays internal and is used for foreign keys and joins.

- It is `unique` on `users`, `experiences` and `job_postings`. On `resumes` it is shared by all versions of one resume, so the unique key there is `(public_id, version)` (see `resumes`).
- `users` also have a `username` for readable profile URLs (`/u/raulkolaric`). `public_id` stays the stable id (JWT `sub`, API payloads), because a username can change.
- `templates` don't need one: `slug` already is their stable public identifier.
- `resume_renders`, `sessions`, `rate_limits`, `refresh_tokens`, `password_reset_tokens`, `ai_calls`, `events` and `logs` are never addressed directly by the API.

## Auth: in-house JWT

The directors asked us to implement JWT auth ourselves (for learning), so there is no auth library and no third-party auth tables. This section follows Thierry's proposal.

### Access token
- Short-lived JWT (about 15 min), signed by the backend and **never stored** in the DB.
- On every protected request the backend must:
  - verify the signature with a trusted key and an **explicitly allowed algorithm** (never accept `alg` from the token header blindly, never `none`);
  - require and validate `exp`, `iss` (our issuer) and `aud` (this API); validate `nbf` when present;
  - require `sub` (the user's `public_id`) to match an existing user **with `disabled_at IS NULL`**;
  - check that this user may access the requested resource (every query filters by the user from the token).
- Use a maintained JWT library for the cryptography (e.g. PyJWT); we implement the flow, not the crypto.
- The payload is readable by anyone, so it never contains passwords or secrets.

### Sessions (the refresh cookie)
- One row in `sessions` per signed-in device, updated in place. The cookie is `<public_id>.<secret>`; only the secret's SHA-256 **hash** is stored.
- **Rotation**: every refresh replaces the secret, with the row locked, and moves the old hash to `previous_hash`.
- **The previous secret still works**, because it means the last answer never arrived. Within 10 s (`REFRESH_REUSE_GRACE_SECONDS`) it gets an access token and no cookie: another client sharing the cookie (site tab and extension) was a moment faster, and the browser has the new one. Later it gets a new cookie.
- **Reuse detection**: any other secret means two people hold this session, so it ends for both (`end_reason` `reuse`). Other devices are unaffected.
- **Deadline**: 30 days since the last use (`REFRESH_TOKEN_TTL_DAYS`), 180 since sign-in at most (`SESSION_MAX_DAYS`).
- **Access tokens name their session** (`sid`), and every request checks it hasn't ended. So signing out, here or from another device, works at once, not when the token expires.
- **Cookies from before `sessions`** (2026-12, no dot in them) are looked up in `refresh_tokens`; the first use turns their family into a session with the same id. Nobody was signed out by the change.

### Logins
- **Email/password**: hashed with argon2 into `users.password_hash`. Never store plain passwords.
- **GitHub/Google/LinkedIn**: the backend runs the OAuth flow, matches the provider's user id to `github_id` / `google_id` / `linkedin_id`, then issues our own tokens.

## Tables

### users
The Master Resume owner. One row per person.
- `email` is unique. `password_hash` is null for OAuth-only users.
- **`username`** (`text not null`) gives clean URLs (`/u/raulkolaric`).
  - Unique **case-insensitively**: `unique index on lower(username)`, and the backend stores it lowercased.
  - Validated in the backend: 3 to 30 characters, `^[a-z0-9_-]+$`, not in a reserved list (`RESERVED_USERNAMES` in `schemas.py`: the frontend's top-level routes, `docs` among them, plus names like `admin` and `rayume`) so it can't collide with app routes or pass as official.
  - Email signups choose it; OAuth signups get a suggestion (GitHub login, or the email's local part) with a number added on collision, which the user can change later.
  - Changing it breaks old profile links; we don't keep redirects for the MVP. A disabled user keeps their username, like their email, until the account is erased.
- `github_id` / `google_id` / `linkedin_id`: the provider's user id (LinkedIn's OpenID `sub`), unique and nullable. Columns instead of an `accounts` table, since there are three fixed providers.
- `phone` is **text** (keeps the leading `+` and zeros). `summary` is the "about me" text, not an experience.
- `language` is the UI preference: `en` | `pt-BR`. `resume_language` (nullable) is the Master Resume's: a BCP 47 tag of the language its entries are written in (`es`, `pt-BR`, `de`...), set by the first CV import (`POST /experiences/import` fills it when empty) and changeable with `PATCH /me`; null means the UI's. An English CV in a pt-BR account prints English headings, not Portuguese ones over English text (migration `2f70bd2012d7`).
- `links` is a JSON array: `[{ "label": "GitHub", "url": "https://..." }]`.
- **`preferences`** (`jsonb`, null): what the user picked in Settings, validated by `Preferences` in `schemas.py`: `template` (a `templates.slug`, default `classic`) `tailor_action` (`ask` | `tailor` | `save`, default `ask`: the extension's main button), `page_button` (default true: the extension's pill on job sites), `side_panel` (default false: open the extension in the side panel) and `past_jobs_until` (default null). The last one is how someone starts a new job search: jobs saved up to it, and the resumes tailored to them, move to "past" on the site. It's the newest job's own `created_at`, not a clock reading, so it can't catch a job saved a second later; nothing is deleted or changed on the jobs, and null brings them all back. `usage_events` (default null) says whether [events](#events) are recorded: `true` for new accounts, `false` once turned off, null for an account from before the privacy policy covered it, which isn't recorded until it answers. Null or a missing key means the default, so adding a setting needs no migration, only a field in `Preferences`. It lives on the account, not in the browser, so the site and the extension read the same values (migration `25c391557657`).
- **`career_stage`** (`student` | `graduating` | `junior` | `experienced`, `CHECK`ed) and **`target_role`** (up to 100 characters), both null until answered: who Rayume works for. Never on a resume, never sent to the AI.
- `picture_url` holds whichever picture comes first: the provider's avatar URL from a GitHub or Google sign-up (linking another provider later doesn't replace it), or an upload, which points to object storage and replaces any earlier value. Files never go in the DB. Renders only ever use an upload: the worker has no network, so it never fetches a provider URL.
- No `age` column, on purpose (risk of age discrimination).
- **`onboarded_at`** (`timestamptz`, null): when the user finished onboarding, set once by `PATCH /me {"onboarded": true}` and never cleared; the API returns it as the bool `onboarded`. A timestamp rather than a bool, like `disabled_at`, so we know when. Accounts from before the column were filled from their first resume (migration `d869d0c55d44`); closing onboarding early leaves it null, so `/onboarding` stays open to them.
- **`email_verified_at`** (`timestamptz`, null): when the user proved they own `email` (the link [`POST /auth/register`](../backend/endpoints/auth.md#email-verification) sends, a provider's verified email, or a password reset). Null means unconfirmed, which blocks nothing. Accounts from before the column were set to their `created_at` (migration `b4d1e28b668b`).
- **`disabled_at` (soft delete)**: null means active. Disabling a user sets it to `now()` and ends all their sessions in the same transaction. Their rows stay in place (nothing is cascaded or deleted), JWT validation rejects them, and reactivating means setting it back to null. A timestamp instead of a boolean, so we also know *when* it happened.
  - `email`, `github_id`, `google_id` and `linkedin_id` stay unique while disabled, so a disabled user can't sign up again with the same email; signing in brings the account back instead.
- **`erase_after`**: set by `DELETE /me`, 30 days on. Until then any sign-in clears it and `disabled_at` (`auth_session.start_session`); after it, sign-in is refused and the [cleanup](#cleanup) deletes the account with its files. Null on a disabled account means it's kept: one closed by hand, or deleted before this column, when we told people the data stays.

### experiences
Every entry of the Master Resume: jobs, education, projects, certifications, volunteering.
- `raw_text` is what the user typed, kept as is.
- `data` is the **structured entry**: the fields the user filled in, or the AI's output from `raw_text`, validated by a Pydantic schema in the backend (title, organization, start/end, location, bullets, hard_skills, soft_skills). Templates render from `data`, never from `raw_text`.
- `position` sets the order within a user's list.
- **`deleted_at` (soft delete)**: null means live. `DELETE /experiences/{public_id}` sets it to `now()`; the row stays, and every route filters it out (lists, reorders and new positions count only live entries, and the deleted one answers 404). Like `users.disabled_at`, a timestamp so we know when. Nothing purges these rows yet, and no route restores one.
- Experiences are always the live, editable state. Their history lives in the resume snapshots (`resumes.content`), not here.

### master_texts
The Master Resume's words in the language the user didn't write them in ([the routes](../backend/endpoints/master-texts.md)). One row per entry and language, plus one for the profile (`experience_id` null): `unique nulls not distinct (user_id, experience_id, language)`.
- `experiences.data` and `users.profession`/`summary` stay the original. Which language they're in is worked out from the text (`languages.py`), not stored: editing one could make a stored tag wrong.
- `data` holds words only: title, location, bullets and skills (`EntryWords`), or profession and summary (`ProfileWords`). Employers, dates and links have one value, on the original.
- `source_hash` is the original's words when it was translated. Once they change, an AI translation is made again the next time it's needed; one the user corrected (`edited_at`) is kept and shown as `stale`.

### job_postings
A job captured by the browser extension or pasted in the app (feature 3, job tailoring). From Lorenzo's proposal, with `created_at` / `updated_at` added.
- `title`, `company` and `url` are what the extension captures; `url` is nullable for pasted jobs.
- `language text null` (`en` or `pt-BR`, `CHECK`ed): what the description is written in, by its words (`languages.py`), or null when it's neither or too short to tell. Resumes for the job are written in it.
- `description` is the raw job text. What it asks for is in [`job_skills`](#user_skills); `keywords` (jsonb array of strings) and `fit.met` repeat it for code from before those tables. **Drop both a release after `backfill_skills` has run.**
- One posting can be used by several resumes. Replaces Raul's `resumes.job_description` column.
- `applied_on date null`: the day the user says they applied (the UI picks a day and never shows a time, so it's a `date`, not a timestamp). Null means saved, not applied.
- `stage` (`saved` | `applied` | `interviewing` | `offer` | `rejected` | `withdrawn`, `CHECK`ed, default `saved`) and `stage_on date null`: where the job stands and since when. Any stage but `saved` has an `applied_on`; the API keeps the two in step (jobs already applied to became `applied` in migration `3caa28280839`). How it got there is in the `job.stage_changed` events.
- `notes text null`: the user's own notes on the job (up to 5000 characters, checked by the API), never sent to the AI.
- `logo_url text null`: the API's own copy of the company's logo (`{API}/logos/<name>`, stored as `logos/<22 random chars>.webp`), made once when the job is saved from LinkedIn. Null for pasted jobs or when the copy failed; the UI then shows the company's initial. Deleting the job deletes the file.
- `fit jsonb null`: how well the user's Master Resume fits the job, from a Decisions model (`job_fit.py`, validated as `JobFit`): `{score 0-100, stack, level, education (booleans), seniority (intern, junior, mid, senior), scored_at, met}`, `met` being the `keywords` the Master Resume backs up (null: not checked). Set when the job is saved and when its `description` changes, and by `POST /job-postings/{id}/fit`; null when never scored or the model failed. Holds no text from the model.
- `sent_resume_id uuid null references resumes(id) on delete set null`: the exact resume version sent with the application. Deleting the resume keeps the application. A check (`ck_job_postings_sent_needs_applied`) keeps it null while `applied_on` is null.

### user_skills
One thing this person's jobs ask for, once, whatever the wording or language: "Computer Science" and "Ciência da Computação" are one row. Code: `skills.py`, `job_keywords.py`.
- Per user on purpose. The names come from postings, which are untrusted: one person's posting must not write on another's screen.
- `key` is a stable English name (`computer-science`, `c++`), `unique (user_id, key)`. The model is given the user's keys to reuse, and the code also matches by either name. `names` is `{"en", "pt-BR"}`.
- `kind`: the chat asks about `tool` and `practice` only, never "What have you done with Innovation?".
- `status` and `checked_at`: whether the Master Resume shows it, and when that was asked. Older than the newest `experiences.updated_at`, it's stale and gets checked again.
- `hidden_at`: "Not yet".
- A skill stays when its last job goes, so "Not yet" and the check aren't lost.

### job_skills
What a job asks for: one row per skill, with the posting's own words (`label`) and their order. `(job_posting_id, user_skill_id)` is the primary key; both `on delete cascade`, and `user_skill_id` is indexed.
- Jobs saved before these tables get theirs from `python -m backend.backfill_skills`, run by hand once after the deploy (one AI call a job; safe to run again). Until then the API falls back to `keywords`.

### resume_documents
A resume itself, whatever its version: one row per `public_id`, with its owner, title, the job it's tailored to and `deleted_at`.
- **`deleted_at` (soft delete)**: null means live. `DELETE /resumes/{public_id}` sets it, `POST /resumes/{public_id}/undelete` clears it, and after 30 days the [cleanup](#cleanup) deletes the row, its versions, their renders and PDFs, and its chat. Every route filters deleted ones out through one condition, `models.LIVE`.
- `public_id` is unique here, so two people's versions can't share one (`unique (public_id, version)` on `resumes` allowed it).
- **Versions still carry `public_id`, `user_id`, `title` and `job_posting_id`**, written the same, because the code from before this table reads them while a deploy is under way. A later release drops them.
- **A trigger, `resumes_document`,** gives a version that names no document its own (by `public_id` and `user_id`, creating it for a first version). That code inserts this way, and so do we; someone else's `public_id` finds none and the insert fails.

### resumes
One **version** of a resume; old versions are kept. `document_id` is the [resume](#resume_documents) it belongs to, `on delete cascade`.
- **Versioning**: all versions of one resume share the same `public_id`. `version` is an `int` starting at 1, with `unique (public_id, version)`. The **current** version is the highest number (`ORDER BY version DESC LIMIT 1`).
  - `/resumes/{public_id}` returns the current version; `/resumes/{public_id}/versions/{n}` returns an old one; the user's resume list is the latest row per `public_id`.
  - Why an int and not an `is_main boolean`: the int also gives the order of the history, and adding a version is a single insert. A boolean needs two rows updated together and a partial unique index to guarantee exactly one main version.
- Each change (AI regeneration, user edit, template switch) inserts a new row with `version = current + 1`, copying `title` and `job_posting_id`. Restoring an old version copies it into a new row, so history is never rewritten.
  - Two concurrent saves can compute the same `version`; the unique key makes one fail and the backend retries.
- `content` is a **complete, independent snapshot** (Thierry): name, contact details and the tailored entries as they were when the version was made. Rendering it never pulls newer data from `users` or `experiences`, so editing the Master Resume never changes a saved version.
- `content` also holds `language` (a BCP 47 tag, null on older versions: English), so the PDF's headings and dates match the text. And the version's look: `setup` (font, type size and margins, from a fixed list, or null for the template's own) and `tex` (the whole document written by hand, typeset instead of the template; dropped by an AI rewrite or a template switch). See [resumes.md](../backend/endpoints/resumes.md#resume-object). No column: they're part of the snapshot.
- `content` and `template_id` are never updated after insert. `title` is the one exception: renaming updates it on the document and on every version, which is what `updated_at` tracks.
- `template_id` is per version, so the old version still renders as it was after a template switch. Rendering an existing `content` with another template doesn't need a new AI call.
- `job_posting_id` is the job it's tailored to; null for a generic resume. `on delete set null`, so deleting a posting doesn't delete resumes.
- `origin` is what made the version: `ai`, `user` (an edit), `mcp` (an AI app's edit), `restore` or `duplicate`; null for versions from before the column. `ai_call_id` is the call that wrote it, `on delete set null`.
- No `pdf_url`: compiled files live in `resume_renders`.

### resume_renders
One row per LaTeX compilation of a resume version (the PDF export or a gallery preview). From Lorenzo's proposal, with `timestamptz` timestamps added. Replaces Raul's `resumes.pdf_url`.
- Compilation is **asynchronous**: LaTeX can't run on a serverless host, so a separate dispatcher does it. The API inserts a row with `status = queued`; the dispatcher claims it (`FOR UPDATE SKIP LOCKED`), has the compile sandbox (Tectonic) compile it, uploads the file and sets `ok` or `failed`. A `running` row not updated for `render_stale_seconds` goes back to `queued` (the dispatcher died mid-compile), and a worker `429` also re-queues it. The API re-queues a `failed` row when the same input is requested again, and answers `429 render_queue_full` when the user has too many `queued` rows. See [`../backend/architecture/render-worker.md`](../backend/architecture/render-worker.md).
- `kind = preview` rows feed the live preview gallery (page 1 as an image); `kind = pdf` rows are the exports.
- `template_id` is the template this render compiles with: the version's own template for a PDF, the requested one for a gallery preview. It is in the key so each preview template is its own row, and `GET` can find it without recomputing anything else.
- `content_hash` (sha256 of the canonical JSON `[content, template source]`) avoids recompiling identical input. Key: `unique (resume_id, kind, template_id, content_hash)`.
- **Schema change (renders API):** `template_id` and the key were added after `create_all` first ran. The `initial schema` migration already has them. A database created by the old `create_all` before that needs this once, on an empty `resume_renders` (the API only reads and writes it from that PR on), and then `alembic stamp head`:

  ```sql
  ALTER TABLE resume_renders ADD COLUMN template_id uuid NOT NULL REFERENCES templates(id) ON DELETE CASCADE;
  CREATE INDEX ix_resume_renders_template_id ON resume_renders (template_id);
  ALTER TABLE resume_renders DROP CONSTRAINT resume_renders_resume_id_kind_content_hash_key;
  ALTER TABLE resume_renders ADD CONSTRAINT resume_renders_resume_id_kind_template_id_content_hash_key UNIQUE (resume_id, kind, template_id, content_hash);
  ```
- `file_url` is the storage key `renders/<render uuid>.pdf` in the private R2 bucket `rayume-renders` (a path on the local disk in dev, when `R2_BUCKET` is empty); null until `ok`. The API never returns it: files are served through short-lived signed `/files/{token}` URLs.
- The bucket's lifecycle rule deletes `renders/` after 90 days (`RENDER_RETENTION_DAYS`). The row stays; from day 89 the API reads an `ok` row as `failed` ("The file expired. Render it again."), and a new `POST` re-queues it.
- `error` holds the failure message and the compile log when `status = failed`.
- `created_at` is when it was queued; `updated_at` changes with each status change, so `updated_at - created_at` on an `ok` row is the compile time.

### templates
The LaTeX template gallery, written by the team (not uploaded by users).
- `slug` is the stable public identifier. `tags` power the gallery search.
- `tex_source` holds the LaTeX source; `preview_url` points to the preview image and `pdf_url` (nullable) to the sample PDF the gallery opens: the six team templates' `/resumes/<slug>.pdf`, an Overleaf import's `/overleaf/<slug>/<id>.pdf`, which the frontend proxies to Overleaf. A template can show a preview and PDF without being usable: only the six in the frontend's `data.ts` typeset someone's resume.
- Gallery metadata, served by `GET /templates` so the API is the single source of truth (moved here from the frontend's hardcoded `data.ts`): `author`, `license`, `abstract` and `source` (who made it and the credit), and `layout`, `color`, `density`, `language`, `ats`, `popular` (what it's like and how it ranks). All nullable except `ats` (default false) and `popular` (default 0); a template imported but not yet curated leaves them null.
- Templates aren't versioned: fixing a template affects every resume that uses it. If that becomes a problem, add a `template_versions` table later.

### sessions
One row per signed-in device. See [Sessions](#sessions-the-refresh-cookie); code in `auth_session.py`, the only module that touches the cookie.
- `end_reason`: `logout`, `other_device` (Settings → Sign out everywhere else), `password` (a new one), `reuse` (a stolen cookie), `account` (deleted). `CHECK`ed, and set exactly when `ended_at` is.
- Device list ([`GET /auth/sessions`](../backend/endpoints/auth.md#sessions)): `user_agent` (capped at 512 chars), `country` (ISO alpha-2 from Cloudflare's `CF-IPCountry`; the IP is never stored here) and `client`, `web` or `extension` once the browser extension has used it. All three follow the last refresh.
- `last_seen_at` moves on each refresh, about every 15 minutes while a tab is open.
- An ended session stays until its deadline, then the [cleanup](#cleanup) deletes it.

### rate_limits
Tries counted per key, like `login:ip:203.0.113.7` or `code:user:<id>` (`rate_limits.py`). One row per key: the window starts at the first try and starts over once it has passed.
- A try is counted in one `insert ... on conflict do update` **before** what it guards is checked, so guesses sent at the same moment are all counted. For limits on failures, a right one hands its try back.
- Emails are hashed in the key; IPs aren't, and the [cleanup](#cleanup) deletes them after 2 days.

### refresh_tokens
What sign-ins used before `sessions`: one row per token issued, one `family_id` per device. Nothing writes here since step 2 of schema v2; it only recognises cookies from then, and the [cleanup](#cleanup) empties it as they expire. **Drop it 30 days after that deploy.**

### password_reset_tokens
One row per "Forgot password" email ([`POST /auth/password/forgot`](../backend/endpoints/auth.md#password-reset)).
- Only the SHA-256 of the token is stored (`token_hash`, unique); the raw token is only in the email's link.
- A row starts as an emailed code: `token_hash` is the code's HMAC and `expires_at` is 15 minutes after `created_at`. `POST /auth/password/verify` turns it into a token: `token_hash` becomes the token's SHA-256 and `expires_at` 10 minutes from then (rows from before codes hold a link token's SHA-256 and 30 minutes). A reset sets `used_at` on this row and on every other unused row of the user.
- `user_id` FK, `on delete cascade`, indexed. No `updated_at`: the only change is setting `used_at`.
- Expired and used rows go in the [cleanup](#cleanup), a day after they expire.

### api_tokens
Personal tokens that let an AI app use the MCP server ([`mcp.md`](../backend/endpoints/mcp.md)), managed at `/me/tokens` and on Settings → Connected apps.
- `public_id` (12-char nanoid) is how the API and the page address a token. `name` is the user's label for the app (1 to 60 chars).
- Only the SHA-256 of the token is stored (`token_hash`, unique); the raw token (`rym_` + 43 url-safe chars) is shown once, in the create response.
- `last_used_at` is written at most once a minute per token; `revoked_at` ends it at once and the row stays, so the list can say when.
- `user_id` FK, `on delete cascade`, indexed. No `updated_at`: only `last_used_at` and `revoked_at` change. At most 10 active per user.

### oauth_clients
Apps registered for Connect Rayume ([`mcp.md`](../backend/endpoints/mcp.md#connect-rayume-oauth)), by themselves (`POST /oauth/register`). Public clients: no secret.
- `client_id` is `rc_` + 24 url-safe chars, unique; `name` is what the consent page and Connected apps show; `redirect_uris` is jsonb, 1 to 5 checked URIs.
- No `user_id`: an app is registered once and used by anyone who allows it. No `updated_at`: never changed.

### oauth_codes
One row per Allow on the consent page.
- Only the SHA-256 of the code is stored (`code_hash`, unique). `expires_at` is 60 s after `created_at`; `used_at` is set on the first swap, good or bad.
- `redirect_uri` and `code_challenge` (PKCE S256) are checked on the swap. `token_id` is the API token the swap gave, so a second use can revoke it (`on delete set null`).
- `client_id` FK to `oauth_clients` and `user_id` FK to `users`, both `on delete cascade`; every FK indexed. Used and expired rows go in the [cleanup](#cleanup), a day after they expire.

### chat_messages
A resume's chat, one row per message, never updated (no `updated_at`). Read with [`GET /chat`](../backend/endpoints/chat.md).
- `user_id` FK, `on delete cascade`. Indexed by `(user_id, created_at)`, which leads with it, so no separate index.
- `resume_id` FK to the **version row** the message was about, `on delete cascade` and indexed; nullable, for a message about no resume (none today). A resume's chat is every message on any of its versions (`join resumes on public_id`), so it survives new versions and goes when the resume is deleted.
- `role` is `chat_role` (`user | assistant`); `text` is the message, capped by the route that writes it (500 for a change request).
- Not in `logs` on purpose: messages are resume content, which logs never hold.

### chats
The home page's conversations, one row each, replaced whole on every save ([`PUT /chats/{id}`](../backend/endpoints/chat.md#put-chatspublic_id)).
- `user_id` FK, `on delete cascade`. `unique (user_id, public_id)` leads with it, so no separate index. `public_id` is unique per user, not globally, because the page picks it.
- `messages` jsonb: what the page shows, with the lines and jobs in it and what became of them (validated by `HomeMessage`, 400,000 characters at most). A row per message would need an update for every edit, add and undo, and a delete for every retry.
- `title`: the short name the AI gave it (`POST /chat`), or the first thing the user said; 80 characters.

### ai_calls
One row per call to a model: what each feature costs, how long it takes and how often it fails. The AI limits count it ([the limits](../backend/endpoints/README.md#ai-calls-and-their-limits)).
- `user_id` FK, `on delete set null`: the cost stays when the account goes. Null for the landing FAQ.
- `purpose`: `tailor`, `change`, `refine`, `import`, `keywords`, `rescore`, `chat`, `fit` (scored with a saved job), `fit_preview` (the extension), `skills` (the home page's check, and the backfill), `translate`, `faq`. `Purpose` in `ai_calls.py` is the list.
- `status` is `running` until the answer, then `ok` or `failed` (a `CHECK`). `running` and older than 2 minutes means its process died.
- `error` is the kind of failure (`ReadTimeout`, `HTTPStatusError 429`), never its text. On an `ok` `fit`, `met: ...` means the score came and the keywords didn't.
- `cost_usd` is what OpenRouter says it charged. `prompt_version` is a hash of the instructions, so it changes whenever they do.
- `entity_id` is what it wrote (a resume version, an experience, a job, by `purpose`). No FK: it outlives the row.
- **Never content:** not the prompt, the posting, the resume or the answer.
- No `created_at`: `started_at` is that. Indexed by `(user_id, started_at)` and `(started_at)`.

### events
What people do in Rayume, for product analysis. One row per action, never updated. The list of names and the fields each may carry is `EVENTS` in [`events.py`](../../backend/src/backend/events.py); anything else raises, and no field takes a sentence, so nobody's words can end up here.

| Name | `props` |
|------|---------|
| `account.created` | `method` (`email`, `github`, `google`, `linkedin`), `language`, `came_from` (a host) |
| `account.deleted`, `onboarding.finished` | |
| `visit` | at most once a day from each `source` |
| `experience.added` | `how` (`form`, `ai`, `import`), `count` |
| `suggestion.shown`, `suggestion.undone` | `suggestion` |
| `suggestion.added` | `suggestion`, `edited` |
| `job.saved` | |
| `job.stage_changed` | `from`, `to` |
| `resume.created` | `how` (`ai`, `duplicate`), `tailored`, `template` |
| `resume.downloaded` | |

- Only for accounts whose `preferences.usage_events` is `true`. Turning it off deletes the user's rows.
- Written in the action's own transaction: an action that fails leaves no event.
- `source` is the client: `web`, `extension` or `mcp`. `session_id` is the session, without an FK: it outlives it.
- `entity_type` + `entity_id` say what it was done to (a job, a resume version). No FK, as in `logs`.
- `ai_call_id` ties a suggestion to the call that wrote it, so the lines people keep can be counted per prompt. `on delete set null`, indexed.
- `user_id` FK, `on delete set null`.
- Read through the [views](#reading-it), not raw.

### logs
An append-only record of what happened in the app: security events and user actions. AI calls have [their own table](#ai_calls) (before December 2026 they were `ai.call` and `ai.decision` rows here). Rows are never updated, so there is no `updated_at`.
- `user_id` is who did it; null for anonymous events (e.g. a failed login for an unknown email). `on delete set null`, so logs survive a hard delete of the user.
- `level` is `info | warning | error`.
- `event` is a dotted name defined in one backend module, e.g.:
  - written today, auth: `auth.login` (also written on signup), `auth.login_failed`, `auth.logout`, `auth.refresh_reuse_detected`, `auth.password_reset_requested` (with `ip`), `auth.password_reset`, `auth.email_verification_sent`, `auth.email_verified`, `user.disabled`;
  - written today, rendering (by the dispatcher, `entity_type = resume_render`, `data` holds ids and status codes): `render.ok`, `render.failed`, `render.timeout`, `render.unavailable`, `render.error`, `render.store_failed`, `render.layout_error`, `render.too_long`, `render.unsupported_template`;
  - written today, content: `resume.version_created`, `job_posting.created`, `experience.updated`, `experience.imported`, `experience.deleted`;
  - planned, not written yet: `user.reactivated`.
- `entity_type` + `entity_id` point to the row the event is about (e.g. `resume` + its `id`). No FK, since it can point to any table and must outlive deleted rows.
- `data` holds event-specific details as JSON.
- `ip` is the client IP (`inet`), for security events: the visitor's, read from `CLIENT_IP_HEADER` behind the hosting proxy (see [configuration](../backend/architecture/configuration.md)), never the proxy's.
- **Never log** passwords, tokens (raw or hashed), JWTs, or resume / job content. Log ids and metadata only; logs are read far more widely than user data.
- Kept 90 days ([cleanup](#cleanup)). No limit reads this table ([rate_limits](#rate_limits)). Debug output and stack traces still go to application logging, not here.

## Cleanup

`python -m backend.cleanup` ([`cleanup.py`](../../backend/src/backend/cleanup.py)); the dispatcher runs it when it starts and once a day. Every rule goes by age alone, so running it twice, or late, is harmless. The [privacy policy](../../frontend/app/[lang]/legal/info.ts) promises these numbers: change both together.

| Rows | Go |
|------|----|
| `logs` | after 90 days |
| `sessions`, `refresh_tokens` | at `expires_at`, ended ones too |
| `password_reset_tokens`, `oauth_codes` | a day after they expire (the hourly email cap still counts them) |
| `rate_limits` | 2 days after the window started |
| `events` | after 25 months (two years to compare, and a month to do it in), or when the user turns usage off |
| `resume_documents` | 30 days after they're deleted, with their versions, renders, PDFs and chat |
| `users` | at `erase_after`, 30 days after `DELETE /me`, with everything they own, their picture, logos and PDFs. `logs`, `ai_calls` and `events` stay, with no `user_id` |
| `ai_calls` | stay, but lose `user_id` and `entity_id` after 90 days: what a call cost is kept, whose it was isn't |

## Reading it

Questions about people go to the views in the `analytics` schema, not to the tables. They hold no names, emails or text, and only people whose `usage_events` is `true`. Supabase's own API serves `public` only, so they aren't reachable from it.

| View | Answers |
|------|---------|
| `people` | One row per person: when and how they came, their stage, when they first added an experience, made a resume and got a PDF |
| `activation` | By week joined: how many got that far, and the median minutes it took |
| `retention` | By week joined: how many came back in week 1, 2, 4 and 8 |
| `ai_quality` | By purpose, model and prompt: failures, seconds, and lines shown, added, edited first, undone |
| `ai_cost` | By month, purpose, model and person: calls, tokens, dollars |
| `outcomes` | Tailored or not: how many applications got an interview, an offer, a no |
| `demand` | Skills saved jobs ask for, by `key`, and how many people lack them. A skill fewer than 10 people were asked for stays out |

`target_role` is in no view: it's free text.

Read them with a login that can do nothing else. Make it once, by hand, in Supabase's SQL editor; the password goes in the team's password manager, never in a migration:

```sql
CREATE ROLE analyst LOGIN PASSWORD '<a new one>';
GRANT USAGE ON SCHEMA analytics TO analyst;
GRANT SELECT ON ALL TABLES IN SCHEMA analytics TO analyst;
ALTER ROLE analyst SET default_transaction_read_only = on;
ALTER ROLE analyst SET statement_timeout = '30s';
```

A view added later needs the second `GRANT` again.

## Indexes and constraints

Beyond PKs and the `UK` columns in the diagram:
- **Row level security is on for every table, with no policy.** Supabase serves `public` over its own API; this closes it. The backend connects as the owner, which it doesn't apply to. A migration that creates a table ends with `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- `unique (lower(username))` on `users`, instead of a plain unique on `username`.
- Index every FK: `experiences.user_id`, `master_texts.experience_id` (`user_id` is covered by its unique), `job_postings.user_id`, `resume_documents.user_id`, `resume_documents.job_posting_id`, `resumes.document_id`, `resumes.user_id`, `resumes.template_id`, `resumes.job_posting_id`, `job_postings.sent_resume_id`, `resume_renders.resume_id`, `resume_renders.template_id`, `sessions.user_id`, `refresh_tokens.user_id`, `refresh_tokens.family_id`, `password_reset_tokens.user_id`, `api_tokens.user_id`, `oauth_codes.client_id`, `oauth_codes.user_id`, `oauth_codes.token_id`, `resumes.ai_call_id`, `events.ai_call_id`.
- `events (user_id, created_at)`, `events (name, created_at)` and `events (created_at)`: a person's history, one event over time, the cleanup.
- `unique (public_id, version)` on `resumes` (also serves "latest version" lookups).
- `unique (resume_id, kind, template_id, content_hash)` on `resume_renders`.
- `resume_renders (status, created_at)` for the worker's queue.
- `sessions (expires_at)` for the cleanup.
- `logs (user_id, created_at)`, `logs (event, created_at)` and `logs (created_at)` for per-user history, per-event queries and retention cleanup.
- FKs to `users` use `on delete cascade` (except `logs`, `ai_calls` and `events`, which use `set null`); that only fires when the cleanup erases an account.
- `resume_renders.resume_id` and `resume_renders.template_id` use `on delete cascade`. `resumes.template_id` uses `on delete restrict`: a template in use can't be deleted.

- **Checks**, so a bug or a hand-written query can't store what the code can't read: `users.language` is `en` or `pt-BR`, `users.email` is lowercase, `erase_after` needs `disabled_at`, `resumes.version` is above 0, and each jsonb column has its shape (array or object; the nullable ones allow JSON null, which is how SQLAlchemy stores `None`). Tying `job_postings.stage` to `applied_on` waits a release: older code marks a job applied without a stage.

## Migrations

The schema is built and changed by Alembic migrations in [`backend/migrations/versions/`](../../backend/migrations/versions/), not by `create_all`. The first one, `initial schema`, creates exactly the tables, indexes and constraints on this page. Every later change to a table is a new migration in the same PR as this doc and `models.py`. Alembic adds one table of its own, `alembic_version` (one row: the current revision), which is not one of the tables above. How to generate and apply them: [`../backend/architecture/data-layer.md`](../backend/architecture/data-layer.md#recipes).

## Not in this schema

- **Lorenzo's `entries` columns, `resumes.locale`, `templates.schema` / `locales`**: not taken in this round.
- **Experience history**: the Master Resume keeps only its current state; history is captured by resume snapshots.
- **Template versioning**: see `templates`.
- Future (non-MVP) features such as scoring, job alerts or billing get no tables until they're in scope.
