# No native app; Rezi, Kickresume, Simplify and Jobright have one

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Recommendation: don't build an app; close the gap with an installable web app.

## Who has it

| Competitor | App |
|------------|-----|
| **Simplify** | iOS app: job matches and the tracker on the phone |
| **Jobright** | iOS and Android: matches, tailoring, Orion copilot |
| **Rezi** | Phone app for editing |
| **Kickresume** | iOS and Android resume builder |

What people do on the phone: save a job they saw, check the tracker, send a PDF. Few edit a whole resume there.

## What we have today

- Every page is responsive and checked at 390 px ([design doc](../design/README.md)); the editor opens each panel full width below `lg`.
- `frontend/app/apple-icon.tsx` and `icon.svg` exist; no web app manifest (`manifest.ts`), so "Add to Home Screen" gives a bookmark, not an app window.
- No share target: a phone user can't share a job link from the LinkedIn app into Rayume.

## What the docs say

[`PROJECT.md`](../PROJECT.md): "Platforms: responsive web app plus a companion browser extension."

## Proposed change

1. `frontend/app/manifest.ts` (Next's built-in): name, icons, `display: standalone`, theme colours from the paper and ink tokens, `start_url: /resumes`.
2. Web Share Target (`share_target` in the manifest, Android Chrome): sharing a job URL or text from the LinkedIn app opens `/jobs?share=…` with Save a job prefilled. We still never fetch the URL (SSRF rule); the user pastes or the shared text carries the description.
3. No service worker caching for now (the app needs the API anyway).

## Options

- A) Manifest only (an hour).
- B) A + share target (half a day).
- C) A React Native or Capacitor app. Not in a 2-month MVP.

## Effort and tests

A + B: under a day. Check install on Android Chrome and iOS Safari by hand.
