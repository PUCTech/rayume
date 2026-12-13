# No count caps on experiences, resume versions or job postings, and no body size limit

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

Non-AI writes have no per-user count: `POST /experiences` without AI, `POST /resumes/{id}/versions` and `POST /job-postings` saves can grow a user's rows without limit. The app has no request body size limit, and some schema fields in `backend/src/backend/schemas.py` have no `max_length`.

## What the docs say

Nothing on counts. [`docs/backend/endpoints/README.md`](../backend/endpoints/README.md) lists `413` among the error codes.

## Proposed change

Caps per user (e.g. 200 experiences, 500 versions per resume, 500 job postings) answering `409` or `422`, a `max_length` on every free-text field, and a body size limit (a small middleware that answers `413` past 1 MB on JSON routes, more for `PUT /me/picture`). Document the numbers per resource.
