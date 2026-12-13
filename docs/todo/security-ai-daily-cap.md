# No daily cap on Gemini calls

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing on the free tier; needed before a paid key.

## What the code does

`backend/src/backend/routers/experiences.py:19` and `job_postings.py:18`: `AI_CALLS_PER_MINUTE = 10` per user, and nothing longer, so one account can make about 14,000 calls a day, and many accounts can make that many each.

## What the docs say

[`docs/security/README.md`](../security/README.md) (AI cost abuse): "Rate limits on AI routes, input caps, output token cap."

## Proposed change

A daily cap per user (e.g. 100 `ai.call` rows a day) and a global one (a setting, checked against all `ai.call` rows today) that answers `429` before Gemini is called. Same count query as the per-minute check. Document both in the endpoint docs.
