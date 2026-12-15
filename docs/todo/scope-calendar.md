# A calendar in the signed-in app: interviews, tests and deadlines, filled mostly from the user's email

> Kind: `scope`. Found: 2026-12-15 in a product discussion on `feat/pt-br` (`996d965`).
> Blocks: a team decision. Beyond the MVP's notebook ([`PROJECT.md`](../PROJECT.md)), and it contradicts [`gap-job-stages.md`](gap-job-stages.md), which rules out reading the user's email.

## What we want

A calendar page in the signed-in app with every interview, online test, take-home deadline and follow-up, each tied to its job in `/jobs`. A few entries come from Rayume itself (`applied_on`, a follow-up day); most come from the user's email (Gmail) through an MCP.

## What we have today

- `job_postings.applied_on` and `notes` only (`models.py:137`, `:142`); no dated events. [`gap-job-stages.md`](gap-job-stages.md) proposes `outcome`, `outcome_on` and `follow_up_on`.
- Our MCP server (`backend/src/backend/mcp_server.py`) lets the user's own assistant read and write jobs (`list_jobs`, `save_job`, `mark_applied`).

## What the docs say

[`gap-job-stages.md`](gap-job-stages.md) Options: "Not: reading the user's email to move stages automatically (Simplify). Needs Gmail access and is a privacy cost we don't want." Nothing about a calendar.

## Proposed change

1. Schema: `job_events` (`public_id`, `user_id`, `job_posting_id` null, `kind` enum `interview | test | deadline | follow_up | other`, `title`, `starts_at timestamptz`, `ends_at null`, `location_or_link null`, `source` enum `user | rayume | email`, `source_ref null` to dedupe). Index every FK.
2. API: `GET /events?from&to`, `POST`, `PATCH`, `DELETE` (someone else's → 404). Postman requests and endpoint doc.
3. MCP: `add_event`, `list_events`, `update_event`. **This is how email gets in**: the user's own assistant (Claude with its Gmail connector) reads their inbox and calls our tools. Rayume never holds Gmail access.
4. UI: `/calendar` (month on desktop, agenda list on phones), Today block on `/jobs` shows the next event, events in both languages. `.ics` export for Google Calendar.

## Options

- A) Manual events + Rayume's own dates (1, 2, 4). No email.
- B) A + MCP tools (3). Email arrives through the user's assistant; no Gmail scope for us. **Recommended.**
- C) Read Gmail ourselves (Google OAuth `gmail.readonly`). A restricted scope: Google requires a paid third-party security assessment (CASA) before public use, plus storing tokens that read a whole inbox. Not for a student MVP.
- Email content is untrusted: an email's text never becomes instructions, only dated fields after schema validation and caps (security doc's prompt-injection rules).

## Effort and tests

A: 3–4 days. B: +1 day. pytest: events of another user answer 404; `source_ref` dedupes the same email twice; an event's `job_posting_id` must be the user's. Playwright: add an interview, see it on `/calendar` and in Today, at 390 and 1440 px.
