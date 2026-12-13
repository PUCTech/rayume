# A date with only a year can't be stored, so the AI invents a month

> Kind: `missing-schema`. Found: 2026-12-09 testing onboarding with a real CV on `feat/extension-capture`.
> Blocks: nothing. Until it's fixed, an entry the CV dates by year alone ("2022 – 2026") is saved with made-up months, or, when the model writes the bare years, with no dates at all (`ai.fit` clears them; before 2026-12-13 that answer failed the whole import with a 502, and production users hit it).

## What the code does

`backend/src/backend/schemas.py` (`YearMonth`, `^\d{4}-(0[1-9]|1[0-2])$`): `start` and `end` take `YYYY-MM` or null. Importing a CV whose degree reads "Bacharelado em Ciência da Computação, UFPE, 2022 – 2026" saved `start: 2022-01`, `end: 2026-12`: the instruction says null without a month, but the model fills one in rather than drop the years. The resume then prints "January 2022 – December 2026", a fact the user never wrote.

## What the docs say

[`docs/backend/endpoints/experiences.md`](../backend/endpoints/experiences.md): "`start` / `end` are `YYYY-MM`". [`docs/database/README.md`](../database/README.md): nothing on year-only dates.

## Proposed change

Let `YearMonth` also take `YYYY`, and have `latex.py` (`_month`, `dates`) print a bare year as is. Then tell the import and refine calls to write `YYYY` when the text gives no month. The settings form's month pills need a "year only" choice. Document it in `experiences.md` and the database doc.
