# The tailoring screen expects proposals; POST /resumes returns a finished resume

> Kind: `missing-endpoint`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: a review step before a tailored resume is written. `POST /resumes` is built as the doc says (option B below); option A would add a route, not change it.

## Who has it

From the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md), 2026-12-14):

| Competitor | How it works |
|------------|--------------|
| **Careerflow** | Its selling point: the extension suggests each change and the user approves it one by one |
| **Rezi** | The agent lists missing keywords and proposed edits; the user applies them |
| **Teal** | Suggests bullets per job; the user picks which go in |
| **Jobright, Huntr, Kickresume** | Rewrite the whole resume in one go, like ours |

Reviews of the one-shot tools often complain about invented or overdone content; approving each edit answers that. It's the second item in the analysis's suggested order, after the editor's AI chat (done: `POST /resumes/{id}/changes` from the editor).

## What the code does

`frontend/app/[lang]/resumes/new/new.tsx` calls `POST /resumes` and opens the editor on the finished resume (option B's first half, without the diff). The old scripted review screen (`/resumes/[id]/tailor`, bullet-by-bullet proposals to accept or skip) was removed when the pages moved onto the API (2026-12-08); the editor's undo and the version history stand in for it.

## What the docs say

[`docs/backend/endpoints/resumes.md`](../backend/endpoints/resumes.md): `POST /resumes` with `job_posting_id` returns a complete Resume, with no review step.

## Proposed change

Team decision: A) the AI call returns proposals (bullet id, before, after) and a second call saves the accepted ones as a version, or B) `POST /resumes` stays as written and the frontend diffs the result against the master to show proposals.
