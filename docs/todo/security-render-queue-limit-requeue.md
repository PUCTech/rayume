# Re-queuing a failed render skips the per-user queue limit

> Kind: `security`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: nothing; fix before renders are public.

## What the code does

`backend/src/backend/routers/renders.py:139-148`: when a row with the same input exists and is `failed`, it's reset to `queued` and returned before `enforce_queue_limit(db, user)` runs (line 148, new rows only). Repeated POSTs whose inputs keep failing grow the queue past `RENDER_QUEUE_LIMIT_PER_USER`.

## What the docs say

[`docs/backend/endpoints/renders.md`](../backend/endpoints/renders.md): the cap counts `queued` rows, and only identical input that is already queued, running or ok is exempt.

## Proposed change

Call `enforce_queue_limit` before resetting a `failed` row too, and add a test that a user at the cap gets `429 render_queue_full` on a failed re-queue.
