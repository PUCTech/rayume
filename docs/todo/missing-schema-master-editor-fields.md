# The master editor's fields aren't all in ExperienceData

> Kind: `missing-schema`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: building `/experiences` and moving the master editor off localStorage.

## What the code does

`frontend/app/resumes/store.ts:101-105` (the `Doc` type in `tex.ts`): the master resume's demo state uses `runs` (formatted bullet text), `projects` and `links`, among others.

## What the docs say

[`docs/backend/endpoints/experiences.md`](../backend/endpoints/experiences.md) and `backend/src/backend/schemas.py` (`ExperienceData`): bullets and skills per experience; no `runs`, and projects and links live elsewhere (`type`, `users.links`).

## Proposed change

Map each demo field to the contract before building the routes: bold/italic runs become the `<b>`, `<i>`, `<u>` tags `tex_text` already accepts; projects become experiences of type `project`; links come from `users.links`. Add a field to `ExperienceData` only for what doesn't map, and update the schema doc in the same PR.
