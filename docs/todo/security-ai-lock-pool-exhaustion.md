# One user can drain the database pool by holding their row lock through AI calls

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing; but one account can make every route answer 500.

## What the code does

`backend/src/backend/routers/experiences.py:31`: `lock_user` takes `SELECT ... FOR UPDATE` on the user's row with no timeout, and the AI routes (`experiences.py`, `resumes.py:132` and `:237`, `job_postings.py:29` and `:96`) keep it for the whole Gemini call. About 12 parallel imports from one account all queue on that lock, each holding a pooled connection; the pool (5 + 5 overflow, `db.py`) runs dry and every other user's request fails. The MCP AI tools (`add_experience`, `refine_experience`, `import_cv`, `save_job`, `create_resume`, `change_resume`, `regenerate_resume`) call these same routes, so a few MCP clients at once hit the same limit (found again in #147; `get_resume_pdf`'s 45 s wait no longer holds a connection).

## What the docs say

[`docs/security/README.md`](../security/README.md) (AI cost abuse): per-user rate limits on AI routes. Nothing about holding connections.

## Proposed change

Don't hold the lock during the AI call: lock, check the quota and insert the `ai.call` log row, commit, call Gemini, then write the result in a new transaction. Or, smaller: `with_for_update(nowait=True)` in the AI routes only, answering `429 rate_limited` when the row is locked (one AI call in flight per user). The quota check is copied in three places (`experiences.py`, `job_postings.py` twice); merge them into `check_ai_quota` in the same PR.
