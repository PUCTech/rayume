# A resume's font, type size and margins have no place in ResumeContent

> Kind: `missing-schema`. Found: 2026-12-06 by hand while mapping the master editor's fields on `docs/job-postings-postman`.
> Blocks: moving the editor's toolbar (font, size, margins) off localStorage. Nothing in `/experiences`.

## What the code does

`frontend/app/[lang]/resumes/tex.ts` (`Setup`, `Doc.setup`): the editor's toolbar keeps a font, type size and margins per document, where they differ from the template's.

## What the docs say

[`docs/database/README.md`](../database/README.md) (`resumes.content`) and `backend/src/backend/schemas.py` (`ResumeContent`): `profile` and `entries` only.

## Proposed change

An optional `setup: {font, size, margin} | null` on `ResumeContent`, each one of a fixed list the template supports (never free text into TeX), saved with each version like the rest of the snapshot. Document it in `resumes.md` and the database doc in the same PR.
