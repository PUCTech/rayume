# Parallel login attempts get past the failure limit; no per-account limit

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

`backend/src/backend/routers/auth.py` (`login`): the limit counts `auth.login_failed` rows before the password check, and the row is written after it. A burst of N parallel guesses all read the same count, so one IP gets far more than 10 tries per window. The OAuth callback has the same shape. There's no limit per account, so guesses spread over many IPs against one email are never slowed.

## What the docs say

[`docs/backend/endpoints/auth.md`](../backend/endpoints/auth.md) (`POST /auth/login`): "after 10 `auth.login_failed` from the same IP in the last 15 minutes".

## Proposed change

Insert a pending attempt row (or take a `pg_advisory_xact_lock` on the IP) before checking the password, so the count is serialized. Add a per-account limit (e.g. 20 failures per email per hour, `user_id` is already on the row) and document both numbers.
