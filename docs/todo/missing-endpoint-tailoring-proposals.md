# The tailoring screen expects proposals; POST /resumes returns a finished resume

> Kind: `missing-endpoint`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: building `POST /resumes` with `job_posting_id`.

## What the code does

`frontend/app/resumes/store.ts:114-119` (`Review`) and `frontend/app/resumes/[id]/tailor/`: the demo shows bullet-by-bullet proposals (before and after) to accept or skip, then saves only the accepted ones.

## What the docs say

[`docs/backend/endpoints/resumes.md`](../backend/endpoints/resumes.md): `POST /resumes` with `job_posting_id` returns a complete Resume, with no review step.

## Proposed change

Team decision: A) the AI call returns proposals (bullet id, before, after) and a second call saves the accepted ones as a version, or B) `POST /resumes` stays as written and the frontend diffs the result against the master to show proposals. Related: [`scope-application-tracking.md`](scope-application-tracking.md).
