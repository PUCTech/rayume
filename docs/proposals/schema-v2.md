# Schema v2: every gap, and where each one goes

> Status: **approved** (2026-12-22): option B, in the order below. Built on `feat/home`: all six steps. Left out: `resume_documents.language` (each version already says its own in `content.language`) and `user_skills.experience_id` (nothing would read it). A release later: the check tying `stage` to `applied_on`, and dropping the columns the old code reads.
> Checked against the code on `feat/home`, a scratch database, and production's table sizes and Supabase advisors (no user data was read).

Production today: 11 users, 32 resume versions, 12 jobs, 1,281 logs, **814 refresh tokens**. Moving things is as cheap as it will ever be.

## The gaps

"Seen" means reproduced by running the app; the others are read from the code.

### Breaks as people arrive

| # | Gap | Evidence |
|---|---|---|
| 1 | **Ten people waiting for the AI stop the site for everyone.** An AI route keeps its database connection for the whole call, and the pool has 10 | Seen: with 10 calls of 6 s running, another user's `GET /me` took 5.1 s instead of 0. Tailoring takes 8 to 20 s, and a CV import may take 90. The pool gives up after 30 s, so longer calls would turn into errors |
| 2 | **The same user is stuck during their own AI call.** `lock_user` takes `FOR UPDATE` on the user's row, and every insert that points at that user waits for it | Seen: `POST /auth/refresh` took 5 s, until the AI answered. Saving a chat is the same kind of insert |
| 3 | **A lost answer signs you out.** Refresh changes the cookie each time. If the reply never arrives (a closed tab, a phone losing signal), the browser keeps the old cookie; after 10 s that reads as theft and the session is revoked | Seen: `401`, and the session's newest token is dead too |
| 4 | **Every page load adds a row** to `refresh_tokens`, because the access token lives only in the tab's memory. There's no row for "this device", so its browser, country and last use are copied each time | 814 rows for 11 users; one local session has 219 |
| 5 | **Nothing deletes anything old.** The privacy policy says sessions go after 30 days and logs after 90, "deleted automatically". No job does it | Already a to-do. The first sessions pass 30 days in early January |
| 6 | **Rate limits count rows in `logs`.** Parallel guesses all read the same count and get through, and cleaning up logs changes the limits | Already a to-do (`security-login-limit-race`) |
| 7 | **No daily AI limit** per user, and no limit on rows per user | Already to-dos |

### Can't be answered today

| # | Question | Why not |
|---|---|---|
| 8 | Do people come back? Where do they stop? | `logs` mixes security, activity and rate limits, and is meant to die at 90 days. Signing up is recorded as a login. No event for a PDF downloaded or a suggestion accepted |
| 9 | Is the AI good? Did a new prompt help? | An AI call isn't linked to what it wrote, or to whether the user kept, edited or refused it. No prompt version |
| 10 | What does a user cost? | Tokens are one number, with no price. Most calls don't say what they were for |
| 11 | Who wrote this version: the AI, the user, Claude over MCP? | `resumes` doesn't say |
| 12 | Do our resumes get interviews? | A job stops at "applied" (`gap-job-stages`). This is the most important number we don't have |
| 13 | Who are our users? | `profession` is free text. Nothing says student or junior, or what job they want |

### Shape

| # | Gap |
|---|---|
| 14 | Languages and skills have no place ([agreed](languages-and-skills.md)) |
| 15 | **A resume has no row of its own.** Only versions exist, so title and job are copied to each one, nothing stops two users sharing a `public_id`, and deleting is for good |
| 16 | **Deleting an account is a dead end.** It's only disabled: the email stays taken, there's no way back in, and erasing is by hand |
| 17 | The database checks almost nothing itself: one `CHECK` in 14 tables. A bug or a hand-written query can store an unknown language or an email in capitals |
| 18 | A year without a month can't be stored, so the AI invents one (`missing-schema-year-only-dates`) |

### Fine as it is

Every foreign key is indexed. Row-level security is on for every production table with no policies, so Supabase's own API can't read them (no migration does this, so each new table must be checked). Passwords, codes and tokens are stored only as hashes. Four cookies, none for tracking.

## Three ways

**A. Patch the to-dos.** A cleanup job, a shorter lock, a few columns. About a third of the work, and it fixes 1 to 7. The product questions stay unanswerable.

**B. Give each thing its own table, in small steps (recommended).** Sessions, AI calls, events and resumes each get a row that means one thing. Everything stays in our Postgres. Old tables keep working until the new ones have taken over.

**C. B, but analytics in PostHog or similar.** Ready-made charts and funnels. But people's behaviour leaves for another company, "no analytics cookies" gets harder to keep, and joining it with resumes and AI cost still needs our own tables. `events` can feed one later.

## The new schema

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "is signed in on"
  USERS ||--o{ RESUME_DOCUMENTS : has
  RESUME_DOCUMENTS ||--o{ RESUMES : "versions"
  USERS ||--o{ AI_CALLS : makes
  AI_CALLS |o--o{ RESUMES : wrote
  USERS ||--o{ EVENTS : does
  AI_CALLS |o--o{ EVENTS : "was kept or not"
  USERS ||--o{ MASTER_TEXTS : "words per language"
  USERS ||--o{ USER_SKILLS : "is asked for"
```

### `sessions` (gaps 3, 4)

One row per signed-in device, updated in place: `public_id`, `user_id`, `secret_hash`, `previous_hash`, `rotated_at`, `last_seen_at`, `expires_at`, `ended_at`, `end_reason` (`logout`, `other_device`, `password`, `reuse`), `client` (`web`, `extension`), `user_agent`, `country`.

- The cookie becomes `<session id>.<secret>`. Theft is still caught without keeping every old token: a secret that is neither the current nor the previous one ends the session.
- The previous secret still works, because it means the last answer never arrived. Within 10 s it gets only an access token, as today (two tabs at once); later it gets a new cookie. If a thief holds the other one, their next use ends the session.
- The access token carries the session, so "sign out other devices" works at once instead of within 15 minutes.
- 30 days **since last use**, 180 at most. Today it's 30 days from sign-in, however often you come. The cookie and privacy pages change with it.
- Old cookies keep working through `refresh_tokens` until they expire. Nobody is signed out by the change.

### `ai_calls` (gaps 1, 2, 7, 9, 10)

One row per call: `user_id`, `purpose` (`tailor`, `change`, `refine`, `import`, `keywords`, `fit`, `translate`, `chat`, `faq`), `model`, `prompt_version`, `input_tokens`, `output_tokens`, `cost_usd`, `started_at`, `finished_at`, `status`, `error`. Never content.

- It replaces the long lock: save the row as `running`, **let go of the connection**, call the model, then write the result in a second, short transaction. A unique index allows one running call per user; one left behind by a crash stops counting after 2 minutes.
- Before saving, the route checks that what it read hasn't changed (an entry edited during the call answers `409`). Today the lock does this.
- The per-minute and new daily limits count this table.

### `events` (gaps 8, 9)

What people did, kept apart from `logs` (security only, 90 days): `user_id`, `session_id`, `source` (`web`, `extension`, `mcp`), `name`, `entity_type`, `entity_id`, `ai_call_id`, `props`, `created_at`.

- About 20 names, listed in one backend module with the fields each may carry; anything else is refused. The first ones: `account.created` (provider, language, the site they came from), `onboarding.finished`, `experience.added`, `suggestion.shown` / `added` / `edited` / `dismissed`, `job.saved`, `job.stage_changed`, `resume.created`, `resume.downloaded`.
- Never what they wrote: no text, title, company or skill.
- Written in the same transaction as the action. The browser may send only the few the API can't see.
- Kept 25 months, to compare a semester with the same one a year before. Erasing an account clears `user_id`.

### `resume_documents` (gaps 11, 15)

The resume itself: `public_id` (unique), `user_id`, `title`, `job_posting_id`, `language`, `deleted_at`. `resumes` stays as its versions, so renders, chats and sent resumes keep their links. It gains `document_id`, `origin` (`ai`, `user`, `mcp`, `restore`, `duplicate`) and `ai_call_id`. A deleted resume can come back for 30 days.

### Smaller changes

- **`job_postings`:** `stage` (`saved`, `applied`, `interviewing`, `offer`, `rejected`, `withdrawn`) and `stage_on`. Two more lanes in `/jobs`.
- **`users`:** `career_stage` (`student`, `graduating`, `junior`, `experienced`) and `target_role`, both optional, asked once in onboarding; `erase_after`.
- **Deleting an account:** sign in within 30 days to undo it, then everything is erased, files included, and the email is free again.
- **`rate_limits`:** `key`, `window_start`, `count`, raised in one statement, so parallel guesses are counted.
- **Cleanup:** `python -m backend.cleanup`, daily on the VM beside the dispatcher: sessions, tokens, codes, logs, events, erased accounts.
- **Checks in the database:** languages, lowercase emails, versions above 0, the shape of each `jsonb`. A bare year is allowed in dates.

### Reading it

A separate `analytics` schema of views, and a read-only login that sees only those views, by an internal id, with no names, emails or content. The first six:

1. **Activation:** signed up, added experience, first resume, first PDF; how many reach each step and how long it takes.
2. **Return:** who comes back in weeks 1, 2, 4 and 8, by the week they joined.
3. **AI quality:** suggestions kept, edited or dismissed, by purpose, model and prompt version.
4. **Cost:** per user, per resume, per purpose.
5. **Outcome:** applied to interview, tailored against not tailored.
6. **Demand:** the skills most jobs ask for and most users are missing. Groups under 10 people are hidden.

With 11 users the numbers mean little yet. The point is to have the history when there are 100, because it can't be recovered later.

### The privacy policy comes first

Today it says activity records are for security, bugs and AI cost, and go after 90 days. Before `events` is switched on, it has to say, in both languages, that we record which features you use, never what you write, for 25 months, to improve Rayume, with a switch in Settings to turn it off. No new cookie, so still no banner. This is my reading of the LGPD, not a lawyer's.

## Left out on purpose

- **Moving GitHub, Google and LinkedIn ids to their own table:** three columns work, a fourth provider would be the moment.
- **Splitting `users` into account and profile**, partitions, a data warehouse, Redis: nothing here needs them below tens of thousands of users.
- **One row per message in `chats`:** the events answer the product questions without reading conversations.

## Order

Each step is its own PR, adds before it drops, and works with the old code still running.

| Step | What | Gaps |
|---|---|---|
| 1 | `ai_calls`, short transactions, daily limit | 1, 2, 7, 9, 10 |
| 2 | `sessions`, `rate_limits`, the cleanup job | 3, 4, 5, 6 |
| 3 | Privacy policy, `events`, `origin`, job stages, the views | 8, 9, 11, 12, 13 |
| 4 | Languages (after #204 merges) | 14, 18 |
| 5 | Skills | 14 |
| 6 | `resume_documents`, undo and erase for accounts, database checks | 15, 16, 17 |

Languages were next, and now wait for three steps. Steps 1 and 2 fix what users would hit first, and translation adds more AI calls on top of gap 1. Step 3 only records from the day it ships.

## Not checked

Production under load (the timings come from a local run with a fake 6 s model), how often gap 3 happens to real people, and whether the free Render and Supabase plans hold 100 people at once.
