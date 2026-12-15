# The design doc has no patterns for the signed-in pages and auth forms

> Kind: `missing-doc`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: nothing; new pages copy from existing ones meanwhile.

## What the code does

`/resumes`, the editor, `/jobs`, `/settings/*` and the auth forms (`frontend/app/[lang]/(auth)/form.tsx`) introduced patterns (app bar, account menu, segmented controls, dialogs, form fields and inline errors, info notices) and a few rule breaks: `shadow-sm` (grey) in `resumes/shared.tsx:39`, a `rounded-md` button in `components/assistant-ui/elements/thread.aui.tsx:486`.

## What the docs say

[`docs/design/README.md`](../design/README.md) covers the marketing pages and the gallery only.

## Proposed change

Add a short "App" section to the design doc (app bar, menus, dialogs, form fields and errors, notices) with their class strings, and fix the two rule breaks.
