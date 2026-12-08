# Browser extension

> Status: **draft**. The popup's look and flow are built in [`extension/`](../../extension/). It reads the job from the open LinkedIn tab; nothing calls the API yet, so saving and tailoring are still demo. Product context: feature 3, job tailoring, in [`../PROJECT.md`](../PROJECT.md). Open work: [`../todo/`](../todo/README.md) (the `extension` items).

The extension is the fast way into tailoring: on a LinkedIn job, one click opens Rayume on that job, already filled in. No form to fill, no copy and paste. The web app's `/jobs` page keeps a manual path for jobs saved anywhere else.

## The flow

```mermaid
flowchart LR
  L["LinkedIn job page"] --> O["Open the popup"]
  O --> J["Job card<br/>logo, title, company, description, link"]
  J -->|Save for later| S["Saved<br/>Open my jobs · Tailor it now"]
  J -->|Tailor my resume| W["Working<br/>the resume writes itself"]
  S -->|Tailor it now| W
  W --> R["Result<br/>preview, Download PDF, chat"]
  R -->|Ask for a change| R
```

| Screen | `?state=` | What it shows |
|--------|-----------|---------------|
| Job | `job` | What was picked up from the listing, in a white card: logo, title, company and place, the description (faded after a few lines, Show the full description expands it), Open on LinkedIn. Buttons: **Save for later** (secondary) and **Tailor my resume** (primary). |
| Working | `working` | The job in one row, the resume blurred under a band of light moving down it, and the current step shimmering below (`tw-shimmer`), like a chatbot thinking: Reading the posting, Picking your strongest projects, Rewriting bullets for {company}, Compiling the PDF. |
| Saved | `saved` | A success tick, "Saved to your jobs", **Open my jobs** and **Tailor it now**. |
| Result | `result` | A thumbnail of the page, **Download PDF** and **Preview**. The thumbnail and Preview open the PDF in a new tab, since a popup can't grow past about 800×600 and a tab gets the browser's PDF viewer, then a chat: Rayume's note on what changed, and an "Ask for a change" box. Each change shows "Updating your resume" shimmering, then redraws the thumbnail from blurred to sharp. |
| No job | `none` | "Open a job on LinkedIn", with a link to LinkedIn Jobs. |
| Signed out | `signed-out` | "Sign in to save jobs": Sign in and Create an account open `rayume.com` in a tab. |

`?state=` only exists for designing in `npm run dev` (it shows a demo job); the real popup picks Job or No job from the tab. Signed out comes with auth.

## Design

It follows [`../design/README.md`](../design/README.md): paper, ink and one ultramarine, Geist Serif headings, every action a pill, `accent-deep` primary buttons, navy shadows. Specific to the popup:

- **Size:** 400 px wide, and never past Chrome's 600 px popup height. The result screen is a fixed 548 px column where only the chat scrolls.
- **No glass.** The popup is flat paper, and glass needs colour behind it.
- **The real thing:** the working and result screens show a real compiled resume (today the landing page's `classic.png`), never grey bars.
- **Motion** answers the user: the scan and shimmer say Rayume is working, the blur-to-sharp says the page changed. With `prefers-reduced-motion` the scan is hidden and the shimmer holds still.
- **Light only** for now; the site's dark mode is behind a developer flag.
- The tokens are a copy of the light ones in `frontend/app/globals.css` (in `extension/src/styles.css`): change both together. The manta mark, the demo logo and the resume are imported from `frontend/`, not copied.

## How it's built

Vite, React 19, TypeScript and Tailwind 4, Manifest V3. `npm run build` type-checks and writes `dist/`, which is what the browser loads.

| File | Role |
|------|------|
| `public/manifest.json` | MV3 manifest: the popup, the icons, and `activeTab` + `scripting` for the capture |
| `popup.html`, `src/main.tsx` | The popup page |
| `src/popup.tsx` | Every screen; runs the capture on open, keeps the demo job for `?state=` and the timers |
| `src/capture.ts` | `capture()`, run inside the LinkedIn tab: the job, or `null` for No job (see [Reading LinkedIn](#reading-linkedin)) |
| `src/styles.css` | Tailwind, `tw-shimmer`, the tokens, Geist from the npm package (bundled, no font CDN), the `scan` animation |
| `public/icons/` | 16 to 128 px PNGs made from `frontend/app/icon.svg` (MV3 icons can't be SVG) |

`tsconfig.json` maps `react` to this package's types, because `frontend/app/logo.tsx` is compiled here too and CI doesn't install `frontend/node_modules`.

## Reading LinkedIn

Opening the popup runs `capture()` in the active tab with `chrome.scripting.executeScript`. `activeTab` grants that one tab only when the user clicks the toolbar icon: no content script, no standing access to LinkedIn and no install warning about reading the site.

- **Which pages:** `https://www.linkedin.com/jobs/*` with a job id, from `/jobs/view/<id>` or `?currentJobId=<id>` (search, collections). The saved `url` is rebuilt as `https://www.linkedin.com/jobs/view/<id>/`, without tracking parameters.
- **Selectors:** LinkedIn's 2026 signed-in UI (search results and a job's own page) has scrambled class names and no `h1`, so it's read by structure: the description is the `data-testid="expandable-text-box"` in the section (`[componentkey]`) under the "About the job" / "Sobre a vaga" `h2`. The pane is the `data-testid="lazy-column"` around it. The company and logo come from the pane's first `/company/` link, and the place from the line under the title. The title comes from the tab title (`Title | Company | LinkedIn`), because the pane's `/jobs/view/<id>` links also wrap chips like "Full-time". The older signed-in and signed-out class names stay as fallbacks. No title or description means No job, never a half-filled card. That includes a job pane that hasn't loaded yet: open the popup again once it has.
- **Description:** the description element's `innerText`, read once with everything the user can't see hidden: `display:none`, `visibility:hidden`, opacity 0, boxes of 1 px or less, off-screen boxes, type under 6 px, `aria-hidden`, and buttons ("See more"). Zero-width characters are stripped and it's capped at 20,000 characters. Text coloured like its background still gets through, and the job card is where the user sees it.
- **`html`:** the job pane's raw `outerHTML`, captured too (for now it's only logged to the popup's console as `[rayume] captured`). It includes the hidden parts, so it must never go to the AI: send the `description`.
- **Checked** on live signed-in LinkedIn (December 2026: search results with a job open, and `/jobs/view/<id>`), and against fixtures with hidden payloads, zero-width text, a page with no job and a class-free page. CI doesn't check live LinkedIn: when it changes its markup, load `dist/` unpacked, open a job and compare the card with the page.

## Contracts it must follow

- **Saving a job:** `POST /job-postings`, the route the web app uses ([`job-postings.md`](../backend/endpoints/job-postings.md)), with `title`, `company`, `url` and `description`.
- **Tailoring:** `POST /resumes` with `job_posting_id` ([`resumes.md`](../backend/endpoints/resumes.md)), then the PDF from `POST` / `GET /resumes/{id}/renders/pdf` and its signed `/files/{token}` URL ([`renders.md`](../backend/endpoints/renders.md)). The chat has no route yet.
- **Auth:** the refresh cookie on `Path=/auth`, sent with `credentials: "include"` (host permission for the API), and one refresh at a time per browser ([`auth.md`](../backend/endpoints/auth.md)).
- **Capture only what the user sees:** the job container's `innerText`, hidden elements skipped, zero-width characters stripped, and everything captured shown before saving ([`../security/README.md`](../security/README.md#2-prompt-injection), defence 5). The job card is that review.
- **The logo stays in the browser.** The popup shows LinkedIn's logo image; the API never stores or fetches it (no fetching of user URLs).

## CI and release

[`.github/workflows/extension.yml`](../../.github/workflows/extension.yml):

- **PRs** touching `extension/` (or the `frontend/` files it imports) run `npm ci` and `npm run build`. Not a required check.
- **Release:** a GitHub Release, not a package, since people install it and no code pulls it. Bump `version` in `public/manifest.json`, merge, then push a tag `extension-v<version>`. The job fails if the tag and the manifest disagree, otherwise it builds and attaches `rayume-extension-<version>.zip` (with `manifest.json` at its root) and install steps. Only that job can write to the repo.
- Testers install the zip with **Load unpacked** in `chrome://extensions`. Real users will need the Chrome Web Store (same zip, Google's review, a one-time developer fee).

## Not built

In the order they unblock each other:

1. **Auth in the extension:** how it signs in and refreshes without racing the site's tabs. [`../todo/missing-doc-extension-auth.md`](../todo/missing-doc-extension-auth.md)
2. **Saving and tailoring for real:** the buttons call `POST /job-postings` and `POST /resumes`, once those routes exist (the `/job-postings` and `/resumes` routes are next in [`../PROJECT.md`](../PROJECT.md#current-state)).
3. **The chat:** asking for a change needs a route. [`../todo/missing-endpoint-resume-change-request.md`](../todo/missing-endpoint-resume-change-request.md)
4. **The real PDF:** the thumbnail and the new tab show the tailored resume's signed `/files/{token}` URL instead of the landing page's sample, once real PDFs come back.
5. **The Chrome Web Store** listing.
