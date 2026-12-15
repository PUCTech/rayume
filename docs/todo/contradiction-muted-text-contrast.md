# Muted text fails AA contrast, and the account button's name hides its text

> Kind: `contradiction`. Found: 2026-12-13 by the axe pass in `frontend/e2e/a11y.e2e.ts` on `ci/frontend-e2e`.
> Blocks: nothing; `a11y.e2e.ts` disables the two rules below until this is fixed.

## What the code does

- **`color-contrast`** (serious, on every page): muted text is `text-ink/45`…`/60` on `paper` or `mist`, which comes out at 2.8–4.4:1. Examples: the "or with email" divider in `app/[lang]/(auth)/form.tsx` (`text-ink/45`, 2.81:1), field hints (`text-ink/55`, 3.73:1), `/legal` and `/settings/profile` section headings (4.36:1), the landing's `text-ink/50` lines (3.24:1), the template search's `kbd` (3.73:1). Counts from axe: `/` 33, `/templates` 26, `/legal` 20, `/signup` 5, `/settings/profile` 6, `/resumes` 4.
- **`label-content-name-mismatch`** (serious, every signed-in page): the account menu trigger in `app/[lang]/resumes/shared.tsx:121` has `aria-label="Your account, <name>"` but shows the name *and the email*, so voice-control users saying what they see ("click e2e@…") miss it.

## What the docs say

[`docs/design/README.md`](../design/README.md#accessibility): every pair passes AA (4.5:1 for body text).

## Proposed change

1. Raise the muted opacities to the lowest that passes on `paper` and `mist` (about `/65` for 12–14 px text), or add a `muted` token, and replace the `/45`–`/60` classes. Recheck the extension's copy of the tokens.
2. Drop the account button's `aria-label`, so its name is its visible text (name and email), or include the email in it.
3. Remove both rules from `disableRules` in `frontend/e2e/a11y.e2e.ts`.
