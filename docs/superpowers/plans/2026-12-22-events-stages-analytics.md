# Events, job stages and analytics (schema v2, step 3) implementation plan

**Goal:** know which features people use and what came of it, without ever recording what they write, and only once they've been told.

**Architecture:** `events.py` is the one list of event names and the fields each may carry; `record()` adds a row to the caller's transaction and does nothing for an account that hasn't been told or switched it off. The API writes every event it can see; `POST /events` takes the three only the browser sees. Views in an `analytics` schema read events and tables, for the accounts that agreed.

**Spec:** [`docs/proposals/schema-v2.md`](../../proposals/schema-v2.md), approved 2026-12-22. Executed in the session that wrote it, on `feat/home`.

## Global constraints

- No text, title, company, skill or email in an event. An unknown name or field raises.
- The migration only adds; old code keeps working.
- Kept 25 months. Switching off deletes what was recorded.
- Every page in English and pt-BR, checked at 390, 768, 1024 and 1440.

## Decided here

- **Consent state:** `preferences.usage_events` is `true` (new accounts, whose policy says so), `false`, or null: an account from before, which records nothing until its owner answers a notice in the app. The policy promises to tell people first.
- **12 names, not 20:** nothing in the app dismisses a suggestion, so there is `suggestion.undone` and "shown, never added" instead. `visit` (once a day per client) is new: without it nobody can say who came back.
- **`session_id` and `source`** travel on the request's database session (`db.info`), so routes don't pass them around.
- **AI calls** keep losing their owner after 90 days: cost per user needs no more than that.
- **Stage:** any stage but `saved` needs the day applied, the rule `sent_resume` already has. `applied_on: null` goes back to saved.
- **Board:** Interviewing and Offer share the fourth column, one over the other, so five lanes never need sideways scrolling. Rejected and withdrawn jobs fold away under the board.
- **The read-only login** is created by hand (SQL in the docs): a password doesn't belong in a migration.

## Review focus

1. An account from before, or one that switched off: not one row, from any route, the extension or MCP.
2. Switching off deletes what's there; the same change with another preference doesn't.
3. Old tabs that send only `applied_on` still move a job to applied and back, whatever its stage.
4. The browser reports someone else's resume or a made-up suggestion: nothing recorded.
5. The views count nobody who didn't agree, and show no name, email or content.

## Tasks

- [ ] **1. Tables:** `events`; `resumes.origin`, `ai_call_id`; `job_postings.stage`, `stage_on`; `users.career_stage`, `target_role`. Existing applied jobs become `applied`.
- [ ] **2. Events:** `events.py`, every write point, `POST` and `GET /events`, the switch, cleanup. Tests: focus 1, 2, 4.
- [ ] **3. Stages:** `PATCH /job-postings`, the board, the job's dialog. Tests: focus 3, Playwright.
- [ ] **4. Views** and their test: focus 5.
- [ ] **5. Policy** in both languages, the notice, the Settings switch, the two onboarding questions, the data download.
- [ ] **6. Docs**, Postman, to-dos, full suites.
