# `/jobs` stops at Applied; competitors track interviews, offers, rejections, contacts and reminders

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Stays inside the notebook's scope ([`PROJECT.md`](../PROJECT.md): "the user marks the ones they applied to, the day, and the resume they sent"), but adds a column, so it needs a migration.

## Who has it

| Competitor | Stages | Extras |
|------------|--------|--------|
| **Huntr** | Wishlist → Applied → Interview → Offer → Rejected (columns are editable) | Contacts per job, timeline, map view, metrics dashboard, follow-up reminders, interview notes |
| **Teal** | Bookmarked → Applying → Applied → Interviewing → Negotiating → Accepted; also "I withdrew", "Not selected", "No response" | Excitement rating (1–5 stars), notes, contacts, follow-up dates, salary |
| **Simplify** | Saved → Applied → Screen → Interviewing → Offer → Rejected; moved automatically when it sees the confirmation email or page | Counts per stage, company logos |
| **Jobright, Careerflow** | Similar boards with interview and offer columns | Careerflow: contacts and reminders |

## What we have today

- `job_postings.applied_on` (date or null) and `sent_resume_id` (`backend/src/backend/models.py:137-140`): a job is saved or applied, nothing else. `notes` (text) holds the user's own notes (`models.py:142`), shown and saved in the job dialog (`frontend/app/[lang]/jobs/jobs.tsx:847`).
- Lanes are derived, not stored: `To tailor` (no resume), `Ready to send` (a tailored resume), `Applied` (`frontend/app/[lang]/jobs/jobs.tsx:150`). Dragging between them does the lane's action (`jobs.tsx:286`).
- The three-month activity and Today block count applications only.

## What the docs say

[`database/README.md`](../database/README.md): `job_postings` has no status column. [`job-postings.md`](../backend/endpoints/job-postings.md): `PATCH` takes `applied_on`, `sent_resume`, `notes`.

## Proposed change

1. Schema: `job_postings.outcome` enum `interviewing | offer | rejected | withdrawn`, null = no news yet, plus `outcome_on date null`. Only meaningful when `applied_on` is set (check constraint, like `ck_job_postings_sent_needs_applied`). Migration adds the column; old code ignores it.
2. API: `PATCH /job-postings/{id}` accepts `outcome` and `outcome_on`; `GET` returns them. Postman requests updated.
3. UI: after Applied, a fourth and fifth lane (`Interviewing`, `Offer`) and a closed state (Rejected, Withdrawn) shown greyed in Applied or in a collapsed "Closed" lane. The stage pill's menu sets the outcome; drag does it too.
4. Follow-up: `job_postings.follow_up_on date null`; the Today block lists jobs whose follow-up day has come ("Follow up with Acme"). No emails or push notifications for the MVP.
5. Contacts: keep them in `notes` (it already says "who you talked to"). A contacts table is a CRM; not worth it.
6. Activity: add "interviews this quarter" beside "applications sent", from `outcome_on`.

## Options

- A) Outcome + date only (steps 1–3).
- B) A + follow-up day (4).
- C) Free-form, user-defined columns like Huntr. More flexible, much more work; no.
- Not: reading the user's email to move stages automatically (Simplify). Needs Gmail access and is a privacy cost we don't want.

## Effort and tests

A: 1–2 days. B: +half a day. pytest: constraint rejects an outcome without `applied_on`; Playwright: drag to Interviewing sets the outcome; Undo clears it.
