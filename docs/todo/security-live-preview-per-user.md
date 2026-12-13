# One user can hold the live preview's compile slots for everyone

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing; matters once many people edit at once.

## What the code does

`backend/src/backend/routers/live.py:123`: a per-user token bucket (10 a second, burst 20), but nothing limits compiles in flight. The worker has 2 compile slots, and a LaTeX loop holds one for about 25 s, so one account can keep both busy and everyone else gets `429 preview_busy`.

## What the docs say

[`docs/security/README.md`](../security/README.md) (Compile abuse): rate per user, the sandbox's slots and per-compile limits.

## Proposed change

One live compile in flight per user (an in-process set keyed by `user.id`, released in `finally`; per instance, which is enough while the API runs one), answering `429 preview_busy`. Optionally a shorter time limit for live compiles than for stored renders. Document it in `renders.md`.
