# The extension's sign-in and refresh aren't designed

> Kind: `missing-doc`. Found: 2026-12-07 while documenting the extension on `feat/extension`.
> Blocks: the extension calling any private route.

## What the code does

`extension/src/popup.tsx`: a Signed out screen that opens `rayume.com/login` in a tab. No token handling at all.

## What the docs say

[`docs/backend/endpoints/auth.md#tokens-on-the-wire`](../backend/endpoints/auth.md#tokens-on-the-wire): the extension sends the refresh cookie with `credentials: "include"`, and like any client must refresh one at a time per browser. The frontend does that with a Web Lock named `rayume:refresh`.

## Proposed change

Write the extension's auth in [`docs/extension/README.md`](../extension/README.md) and `auth.md`, deciding:

- **The refresh race.** Web Locks are per origin, so the popup (`chrome-extension://<id>`) can't take the site's `rayume:refresh` lock. A popup refreshing while a `rayume.com` tab does looks like reuse and revokes the family, signing the user out everywhere. Options: A) the extension has its own refresh family (its own sign-in), B) it asks an open `rayume.com` tab for a token through a content script, C) the API tolerates a reuse inside a few seconds' grace window.
- **The cookie.** Whether Chrome sends the `SameSite=Lax` cookie on a `fetch` from the extension with host permission for `api.rayume.com`, checked in a real build, not assumed.
- **CORS.** Whether `CORS_ORIGINS` needs the extension's origin (it has a fixed id once published; set `key` in the manifest to keep it stable in development).
- **Where the access token lives.** The popup's memory is gone every time it closes; say whether it refreshes on each open or keeps the token in `chrome.storage.session`.
