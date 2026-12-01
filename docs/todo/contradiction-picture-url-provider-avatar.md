# OAuth sign-up stores the provider's avatar URL in picture_url

> Kind: `contradiction`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: building picture storage (`PUT /me/picture` returning 200).

## What the code does

`backend/src/backend/routers/auth.py:502`: a new OAuth user gets `picture_url=str(picture)`, GitHub's or Google's avatar URL, returned as is by `/me` and `/users/{username}`.

## What the docs say

[`docs/database/README.md`](../database/README.md): "`picture_url` points to object storage; files never go in the DB", served through signed URLs. [`users.md`](../backend/endpoints/users.md) now describes the raw value.

## Proposed change

Team decision: A) keep provider URLs as an allowed kind of `picture_url` (document it, and say a render never fetches it, since the worker has no network), or B) copy the avatar into our storage on sign-up once storage exists. B fits the schema but means the backend fetches a URL, which the SSRF rule must allow for the two provider hosts only.
