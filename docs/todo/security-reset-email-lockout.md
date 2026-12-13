# Three forgot-password requests block someone's real reset for an hour

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

`backend/src/backend/routers/auth.py:56` and `:283`: `RESET_EMAILS_PER_HOUR = 3` per account, whoever asks. A stranger who sends three requests for someone's email uses up that hour, and the owner's own request answers `202` but sends nothing.

## What the docs say

[`docs/security/README.md`](../security/README.md) (Flood limits): "At most 3 emails per account per hour", with no mention of this side effect.

## Proposed change

Accept it and document it (the cap exists to stop inbox flooding), or reuse the latest unexpired link instead of refusing: the fourth request re-sends the same link, capped per hour higher (e.g. 6).
