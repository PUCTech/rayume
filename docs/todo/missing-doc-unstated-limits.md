# Job posting url length and an empty experience_ids aren't specified

> Kind: `missing-doc`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: building `/job-postings` and `POST /resumes`.

## What the code does

Not built yet; found while reviewing the contracts.

## What the docs say

[`job-postings.md`](../backend/endpoints/job-postings.md): `url` is "http(s)" with no maximum length. [`resumes.md`](../backend/endpoints/resumes.md): no behaviour for `experience_ids: []`.

## Proposed change

Cap `url` (for example 2,048 chars) and say whether `experience_ids: []` means `422` or "use every experience"; write both into the docs before building.
