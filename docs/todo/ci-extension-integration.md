# The extension's API flows are only tested by a manual script

> Kind: `ci`. Found: 2026-12-13 in a review of testing and CI, on `ops/worker-health-and-pull-deploy`.
> Blocks: nothing; but the extension auto-releases on a version bump, so a broken sign-in ships to users unchecked.

## What the code does

`.github/workflows/extension.yml` runs `npm test`: Vitest in headless Chromium on `src/capture.test.ts` and `src/state.test.ts`, which cover page capture and the stored state. `extension/e2e/popup.mjs` loads `dist/` in Chromium, signs in on the local site, drives the popup and the service worker against the local API and captures a live LinkedIn page, but it runs by hand (`npm run e2e`, needs `:3000`, `:8000` and the network), and no workflow calls it.

Untested in CI: `src/background.ts` (every API call, the refresh-cookie sign-in, the 10 s refresh grace window when a site tab refreshes at the same moment, the per-job state in `chrome.storage.local` surviving a popup close) and the popup's flows (save for later, tailor, download, chat).

## What the docs say

[`docs/extension/README.md`](../extension/README.md): the service worker does every call and keeps each job's state, and the release happens on a version bump. Nothing on how that is tested.

## Proposed change

1. Run `e2e/popup.mjs` (or a Playwright Test version of it) in `extension.yml` against the API and site from `compose.yaml` on the runner, with Gemini faked.
2. Replace the live LinkedIn page with a saved fixture page served locally, so CI doesn't depend on LinkedIn's markup or network. Keep one manual run on the real site before each release.
3. Cover, at least: signed-out banner → sign in on the site → popup signed in; save a job; tailor and get a PDF; close and reopen the popup mid-tailor and find the same state; an expired refresh cookie signs out cleanly.
4. Gate the release job in `extension.yml` on this suite.
5. Write the steps in `docs/extension/README.md`.
