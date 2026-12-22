# A job has no follow-up day

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)); split from `gap-job-stages` when the stages were built (2026-12-22).
> Blocks: nothing.

## Who has it

Huntr and Teal remind you to follow up on an application.

## What we have today

`job_postings` has the stage, its day and `notes`. Nothing says when to write back.

## Proposed change

`job_postings.follow_up_on date null`, set in the job's dialog; the board marks the jobs whose day has come. No emails or push for the MVP. Contacts stay in `notes`: a contacts table is a CRM.

## Effort and tests

Half a day. pytest: the date saves and clears; Playwright: a job whose day came is marked.
