# The site has unit tests but no end-to-end tests

> Kind: `ci`. Found: 2026-12-13 in a review of testing and CI, on `ops/worker-health-and-pull-deploy`.
> Blocks: nothing; regressions in sign-in, onboarding and the editor are caught by hand today.

## What the code does

`frontend/` runs Vitest (`npm test` in `.github/workflows/frontend.yml`) on six pure-logic files: `lib/api.test.ts`, `app/resumes/tex.test.ts`, `app/resumes/model.test.ts`, `app/templates/search.test.ts`, `app/(auth)/messages.test.ts` and `components/assistant-ui/utils/href.test.ts`. No test opens a page. Every flow is checked by hand in Playwright before merging, and nothing re-checks it after.

## What the docs say

[`docs/PROJECT.md`](../PROJECT.md): Vitest unit tests run in CI. Nothing on end-to-end tests.

## Proposed change

Playwright Test (`@playwright/test`, already used by `extension/`) in `frontend/e2e/`, run in CI against `next build && next start` plus the API and Postgres from `compose.yaml`, with Gemini, Resend and the LaTeX worker faked at the API's edges.

First flows, in order of what breaks users worst:

1. Email sign-up, log out, log in, refresh after the 15-minute access token expires (cookie on `/auth`).
2. Forgot password: the reset link (read from the faked mail) sets a new password; a used link fails.
3. Onboarding: paste a CV, refine, pick a template, land in `/resumes/[id]`.
4. Editor: an edit saves a new version; the live preview gets a PDF (faked worker); Code mode round-trips.
5. `/jobs`: save a job, mark it applied, tailor a resume from it.
6. Someone else's resume URL returns the 404 page, never their data.
7. The landing, `/templates` and `/legal` render at phone width with no sideways scroll (design rule).

Also: one accessibility pass per page with `@axe-core/playwright`, since every pair must pass AA. OAuth providers stay manual; test only the callback with a faked provider response.

Document the setup in `frontend/README.md` and the rule ("a PR that changes a flow updates its spec") in `docs/design/README.md` or a new testing doc.
