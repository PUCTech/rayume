# Experience title and data have no length caps

> Kind: `security`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: building `/experiences` and the refine AI call.

## What the code does

`backend/src/backend/schemas.py:21-30`: `ExperienceData` (bullets, skills) has no length or count limits; `title` is a plain required `str`.

## What the docs say

[`docs/security/README.md`](../security/README.md): model output is validated with Pydantic "with length caps" per field. [`experiences.md`](../backend/endpoints/experiences.md) states none.

## Proposed change

Add caps to `ExperienceData` and the request bodies (for example title 200 chars, up to 8 bullets of 300 chars, up to 30 skills of 40 chars), document them in `experiences.md`, and reuse them as the AI schema's limits.
