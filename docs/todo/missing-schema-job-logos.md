# Saved jobs show an initial instead of the company's logo

> Kind: `missing-schema`. Found: 2026-12-12 on `/jobs` with jobs saved from the extension, on `feat/extension-capture` (`a475d34`).
> Blocks: nothing. Every job from a company outside six demo logos shows its first letter (the screenshot: BTG Pactual, Docusign, BCG X, Tok&Stok, Vertem, Samsung all as letters).

## What the code does

- `extension/src/capture.ts`: reads the logo LinkedIn shows (`a[href*='/company/'] img`, kept only when it's `https://`) and the popup shows it, but `background.ts` (`savePosting`) never sends it: `POST /job-postings` gets title, company, url and description only.
- `frontend/app/resumes/store.ts:49` (`logoOf`): the site matches the company name against the six SVGs in `public/logos/` (`ifood`, `nubank`, `spotify`, `stripe`, `vercel`, `vtex`); anything else gets its initial.
- `job_postings` has no logo column, so a job saved from the extension loses its logo once the popup closes.

## What the docs say

[`docs/extension/README.md`](../extension/README.md) (Contracts): "**The logo stays in the browser.** The popup shows LinkedIn's logo image; the API never stores or fetches it (no fetching of user URLs)." The design doc's assets table: a new demo company needs a Simple Icons mark. Nothing says how a real saved job gets its logo.

## Proposed change

The no-SSRF rule is about the **server** fetching a user's URL; the browser showing an image is a different risk (a tracking pixel, a broken or swapped image). Options:

A) **Store LinkedIn's logo URL** in `job_postings.logo_url text null`, accepted only for `https://media.licdn.com/` (checked by the API, never fetched by it), sent by the extension and shown by `/jobs` with `referrerpolicy="no-referrer"`. Catch: LinkedIn's image URLs carry an expiry (`e=` in the query, weeks to months), so old jobs fall back to the initial. Smallest change.

B) **Copy the image once** into our own storage (R2) when the job is saved: the browser sends the bytes (it already has the image), the API byte-checks it (PNG/JPEG/WebP, a size cap, like uploads in the security doc) and serves it from a signed URL. Never expires, never tracks; needs an upload route and a column for the stored key.

C) **Keep initials**, and say so in the extension doc and `PROJECT.md`.

B is the robust one; A ships in an afternoon. Either needs the column in `docs/database/README.md`, the field in [`job-postings.md`](../backend/endpoints/job-postings.md), the extension's `savePosting` and `/jobs`' `Logo`, and an update to the extension doc's "The logo stays in the browser" line.
