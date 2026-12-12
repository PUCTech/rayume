# The tailoring screen expects proposals; POST /resumes returns a finished resume

> Kind: `missing-endpoint`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: a review step before a tailored resume is written. `POST /resumes` is built as the doc says (option B below); option A would add a route, not change it.

## What the code does

`frontend/app/resumes/new/new.tsx` calls `POST /resumes` and opens the editor on the finished resume (option B's first half, without the diff). The old scripted review screen (`/resumes/[id]/tailor`, bullet-by-bullet proposals to accept or skip) was removed when the pages moved onto the API (2026-12-08); the editor's undo and the version history stand in for it.

## What the docs say

[`docs/backend/endpoints/resumes.md`](../backend/endpoints/resumes.md): `POST /resumes` with `job_posting_id` returns a complete Resume, with no review step.

## Proposed change

Team decision: A) the AI call returns proposals (bullet id, before, after) and a second call saves the accepted ones as a version, or B) `POST /resumes` stays as written and the frontend diffs the result against the master to show proposals.
