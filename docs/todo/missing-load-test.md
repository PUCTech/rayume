# Nobody has tested how many people the app holds

> Kind: `missing-doc`. Found: 2026-12-22 by the schema audit ([`../proposals/schema-v2.md`](../proposals/schema-v2.md)) on `feat/home`.
> Blocks: nothing. Do it after the schema v2 steps, and before inviting 100 people.

## What the code does

One API process on Render's free plan (it sleeps after 15 idle minutes), 10 database connections (`backend/src/backend/db.py`), 2 compile slots on the VM. The audit ran 10 fake AI calls at once on a laptop; nothing has run against the deployed setup.

## What the docs say

Nothing on capacity.

## Proposed change

A script that plays 100 people for a few minutes (sign in, open pages, save, tailor with a fake model, live preview): first locally, then against a copy of production, **never production itself while people use it**. Write down where it breaks first (API, connections, Supabase, compile slots) and the plan each needs, in `docs/backend/architecture/`.
