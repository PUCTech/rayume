# No job deletes old logs or dead refresh tokens

> Kind: `contradiction`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: nothing for the MVP; needed before real users accumulate data.

## What the code does

Nothing deletes `logs` rows or expired and revoked `refresh_tokens` (grep for retention, cleanup or a scheduled delete finds nothing).

## What the docs say

[`docs/database/README.md`](../database/README.md) (`logs`, `refresh_tokens`) and `CLAUDE.md`: logs kept 90 days, removed by a cleanup job; dead refresh tokens cleaned up the same way.

## Proposed change

One small script (`python -m backend.cleanup`) deleting `logs` older than 90 days and `refresh_tokens` past `expires_at` or revoked over a day ago, run daily wherever the dispatcher runs. Document how it's scheduled. Or mark the retention as not enforced yet in the database doc.
