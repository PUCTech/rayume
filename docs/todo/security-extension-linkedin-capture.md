# Reading LinkedIn job pages isn't built, and has to follow the capture rules

> Kind: `security`. Found: 2026-12-07 while documenting the extension on `feat/extension`.
> Blocks: the extension's Job screen on real pages (today it shows a demo job).

## What the code does

`extension/src/popup.tsx`: the job (logo, title, company, place, link, description) is hard-coded demo data. `extension/public/manifest.json` asks for no permissions and has no content script.

## What the docs say

[`docs/security/README.md#2-prompt-injection`](../security/README.md#2-prompt-injection), defence 5: take the job container's `innerText`, skip hidden elements, strip zero-width characters, and show what was captured before saving.

## Proposed change

Build the capture and document it in [`docs/extension/README.md`](../extension/README.md):

- A content script, or `chrome.scripting` on click with `activeTab`, limited to `https://www.linkedin.com/jobs/*`. Prefer `activeTab`: no standing access to LinkedIn, no install warning about reading the site.
- Skip anything not rendered (`display:none`, `visibility:hidden`, zero size, off screen, `aria-hidden`), keep `innerText`, strip zero-width characters, cap the description at the API's 20,000 characters.
- LinkedIn changes its markup: pick selectors with fallbacks, and when nothing is found show the No job screen instead of a half-filled card.
- The logo is shown from LinkedIn's image URL and never sent to the API.
- Add the hostile postings from the security doc's test cases (hidden HTML, zero-width text) as fixtures for the capture function.
