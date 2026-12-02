# Small code inconsistencies found by the doc review

> Kind: `contradiction`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: nothing.

## What the code does

- `backend/src/backend/routers/templates.py:37`: `HTTPException(404, "Template not found")`, a plain message where every other route uses a snake_case code (`resume_not_found`, `user_not_found`).
- `backend/src/backend/routers/renders.py:1-5`: the module docstring says the dispatcher comes "in a later PR" and `url` stays null. Both are out of date.
- `backend/.env.example:15,17`: `access_token_ttl_seconds` and `refresh_token_ttl_days` are lowercase; every other key is upper case (it works, names are case-insensitive).

## What the docs say

[`docs/backend/endpoints/README.md`](../backend/endpoints/README.md) conventions use snake_case `detail` codes. [`templates.md`](../backend/endpoints/templates.md) currently documents the plain message as it is.

## Proposed change

Change the 404 to `template_not_found` and update `templates.md` and its tests; rewrite the renders docstring; upper-case the two keys.
