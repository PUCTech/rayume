# Browser extension

> Status: **current**. Code: [`extension/`](../../extension/). On the [Chrome Web Store](https://chromewebstore.google.com/detail/dhdkdbeedodioeiackajjagoccbaaapk), with `support@rayume.com` as the contact.

The extension is the fast way into tailoring: on a job page (LinkedIn, Greenhouse, Lever, Ashby, Workday, Indeed, Gupy and most career pages), one click opens Rayume on that job, already filled in. No form to fill, no copy and paste. The web app's `/jobs` page keeps a manual path for jobs saved anywhere else.

## The pill on job pages

A content script (`src/page.ts`, built as a plain `page.js` with no imports) runs on the job sites listed in the manifest: `www.linkedin.com`, Greenhouse (`job-boards.` and `boards.greenhouse.io`), `jobs.lever.co`, `jobs.ashbyhq.com`, `*.myworkdayjobs.com`, `*.indeed.com` and `*.gupy.io`. On each new URL (LinkedIn changes jobs without loading a page, so it checks every second, and again at 0.3, 1.8 and 5.8 s while the job pane loads) it asks the worker `page`. The worker runs `capture()` in that tab, the same as the popup, and answers with the pill's words and the manta mark, or `null` when there's no job or `page_button` is off. The pill is a fixed "Tailor with Rayume" button, bottom right, in a closed shadow root so the page's styles and scripts can't reach it.

Clicking it only opens Rayume on that tab: the worker calls `chrome.sidePanel.open` or `chrome.action.openPopup` straight away, since the click's user gesture ends at the first `await`. Nothing is saved from the pill: the job card is still where the user reviews what was read and picks Save or Tailor ([security](../security/README.md#2-prompt-injection), defence 5). Messages from a content script can only be `page`, `open` and `fit`, about their own tab; the worker ignores anything else from a web page.

Those sites are host permissions, so installing asks to "read and change your data" on them. That's the price of the pill and of the side panel following the tab.

## The fit score

On a LinkedIn job, the pill also says how well the user's Master Resume fits it: "82/100 · Tailor with Rayume" ("82/100 · Adaptar com o Rayume"), and that job's card in LinkedIn's list gets a small "82/100" badge.

- **Only the job the user opened.** Once the pill shows, `page.ts` asks the worker `fit`; the worker runs `capture()` in that tab again and scores that one job. Nothing else is read or fetched: no other job in the list, no LinkedIn API (`/voyager/...`), no page opened in the background. Scraping and a job feed are out of scope ([`../PROJECT.md`](../PROJECT.md)), so the list's badges only fill in as the user opens jobs. LinkedIn only (the score is keyed by its job id); other job sites show the plain pill.
- **How it's drawn:** always "82/100", over a ruler whose ticks stand up to the score. The site and the extension share one file, [`frontend/app/[lang]/fit.tsx`](../../frontend/app/[lang]/fit.tsx), which imports only React because CI installs no `frontend/node_modules` here. The badge in `page.ts` can't import it and draws the same mark by hand: change both.
- **Its skills**, in the popup and the panel: what the job asks for, "On your resume" and "Not on it yet". A saved job's come from its stored `keywords` and `fit.met`, with no AI call (`met` null: they're listed as only what it asks for, and not cached). Any other job's come from [`POST /job-postings/skills`](../backend/api.md), **only while the popup or the panel is open on it**: it costs more than a score, so the pill and the badges never ask. The score never waits for them, and a failure leaves them out with no error.
- **Where the score comes from**, in order: the cache, then the job's stored `fit` if the user already saved it (`GET /job-postings`, matched by LinkedIn id), then [`POST /job-postings/fit`](../backend/api.md), which scores without saving anything (the job's text goes to the model, not to the database). A save still scores and stores `fit` as before.
- **The cache:** `fits:<account public_id>` in `chrome.storage.local`, the score, its three checks and its skills per job, 7 days, the newest 500. Sign out deletes it with the jobs. None of it follows a Master Resume change until it expires, and skills added to an older entry expire with its score.
- **Failures** (signed out, no experience, `429`, `502`, offline) show the plain pill and no badge, with no retry: the next open of that job asks again. Calls for one job are shared, so two tabs on it make one.
- **The pane's lag:** LinkedIn changes the address before the pane. A read that still holds the description last scored in that tab under another id waits 1.5 s and reads again (4 tries), so a score never lands on the wrong job.
- **Limits** (the API's): 30 scores a minute and 300 a day per account, 10 and 100 for the skills, apart from the 10-a-minute AI quota. About $0.0001 a score.
- **The badge** sits in its own closed shadow root (`rayume-fit`) at the end of the card: the fit mark on white with a hairline, and an accessible name ("Fit with your resume: 82/100"). LinkedIn re-renders the list, so the 1 s check puts back a missing badge and never adds a second. **Selectors**, all in `cardsOf()` in `page.ts`: `[data-occludable-job-id="<id>"]`, else `[data-job-id="<id>"]`, else the `li` around a `currentJobId=<id>` link. Checked against a saved fixture ([`e2e/linkedin-search.html`](../../extension/e2e/linkedin-search.html)), not against live signed-in LinkedIn: when LinkedIn changes its list, a card that matches none simply gets no badge.
- **Switched with the pill:** Settings → Extension's `page_button` off means no pill, no badges and no scoring calls.

## How it's built

Vite, React 19, TypeScript and Tailwind 4, Manifest V3. `npm run build` type-checks and writes `dist/`, which is what the browser loads. It talks to `https://api.rayume.com` and links to `https://rayume.com`; `VITE_API_URL` and `VITE_SITE_URL` point a build elsewhere, and the manifest's host permission follows `VITE_API_URL` (a plugin in `vite.config.ts`), so a release never asks for localhost.

| File | Role |
|------|------|
| `public/manifest.json` | MV3 manifest: the popup, the side panel, the worker, the pill's content script, the icons; `activeTab` + `scripting` for the capture, `storage` for the state, `sidePanel`, and host permissions for the API and the job sites |
| `popup.html`, `panel.html`, `src/main.tsx` | The popup and the side panel, one React app |
| `src/page.ts` | The pill on job sites and the fit badges on LinkedIn (see [The pill on job pages](#the-pill-on-job-pages) and [The fit score](#the-fit-score)) |
| `src/popup.tsx` | Every screen, and the side panel's This session list. Runs the capture on open, reads the job's state from `chrome.storage.local` and sends commands to the worker. Never calls the API |
| `src/background.ts` | The service worker: sign-in and refresh, every API call, the job's state (see [The worker and its state](#the-worker-and-its-state)) |
| `src/state.ts` | The state's types, the commands, the API and site URLs |
| `src/icons.ts` | The Phosphor icons the screens use, as the site's `frontend/components/icons.ts` |
| `src/thumb.tsx` | Page 1 of a PDF on a canvas, with `pdfjs-dist` (its worker bundled: MV3 runs no remote code) |
| `src/capture.ts` | `capture()`, run inside the open tab: the job, or `null` for No job (see [Reading LinkedIn](#reading-linkedin) and [Reading other sites](#reading-other-sites)) |
| `src/i18n.ts` | Every word the popup and the worker show, in `en` and `pt-BR` |
| `src/styles.css` | Tailwind, `tw-shimmer`, the tokens, Geist from the npm package (bundled, no font CDN), the `scan` animation |
| `public/icons/` | 16 to 128 px PNGs made from `frontend/app/icon.svg` (MV3 icons can't be SVG) |

`tsconfig.json` maps `react` to this package's types, because `frontend/app/[lang]/logo.tsx` is compiled here too and CI doesn't install `frontend/node_modules`.

## Reading LinkedIn

Opening the popup runs `capture()` in the active tab with `chrome.scripting.executeScript`. On any site, `activeTab` grants that one tab when the user clicks the toolbar icon. LinkedIn and the other job sites in the manifest are also host permissions, for the pill and the side panel; `capture()` still only runs when the popup, the panel or the pill asks for it.

- **Which pages:** `https://www.linkedin.com/jobs/*` with a job id, from `/jobs/view/<id>` or `?currentJobId=<id>` (search, collections). The saved `url` is rebuilt as `https://www.linkedin.com/jobs/view/<id>/`, without tracking parameters.
- **Selectors:** LinkedIn's 2026 signed-in UI (search results and a job's own page) has scrambled class names and no `h1`, so it's read by structure: the description is the `data-testid="expandable-text-box"` in the section (`[componentkey]`) under the "About the job" / "Sobre a vaga" `h2`. The pane is the `data-testid="lazy-column"` around it. The company and logo come from the pane's first `/company/` link, and the place from the line under the title. The title comes from the tab title (`Title | Company | LinkedIn`), because the pane's `/jobs/view/<id>` links also wrap chips like "Full-time". The older signed-in and signed-out class names stay as fallbacks. No title or description means No job, never a half-filled card. That includes a job pane that hasn't loaded yet: open the popup again once it has.
- **Description:** the description element's `innerText`, read once with everything the user can't see hidden: `display:none`, `visibility:hidden`, opacity 0, boxes of 1 px or less, off-screen boxes, type under 6 px, `aria-hidden`, and buttons ("See more"). Zero-width characters are stripped and it's capped at 20,000 characters. Text coloured like its background still gets through, and the job card is where the user sees it.
- **`html`:** the job pane's raw `outerHTML`, captured too, and only logged to the popup's console as `[rayume] captured`: the popup drops it before storing or sending anything. It includes the hidden parts, so it must never go to the AI: the API gets the `description`.
- **Checked** on live signed-in LinkedIn (December 2026: search results with a job open, and `/jobs/view/<id>`), and against fixtures with hidden payloads, zero-width text, a page with no job and a class-free page. CI doesn't check live LinkedIn: when it changes its markup, load `dist/` unpacked, open a job and compare the card with the page.

## Reading other sites

On any other `http(s)` page, `capture()` reads the schema.org `JobPosting` that job boards and ATS pages publish for Google in `<script type="application/ld+json">` (Greenhouse, Lever, Ashby, Workday, Indeed, Gupy and most career pages). LinkedIn's reader goes first, and LinkedIn's own pages never fall back to JSON-LD, so their `url` stays the clean `/jobs/view/<id>/`.

- **Finding it:** each JSON-LD block is `JSON.parse`d (never run; a broken one is skipped), and the first node whose `@type` is or includes `JobPosting` wins, at the top, in an array or in an `@graph`.
- **Fields:** `title` (else the tab title), `hiringOrganization.name` and `.logo` (https only), the first `jobLocation.address` as "city, region, country". `description` is HTML: it goes through an inert `DOMParser` document, `script`, `style`, `template` and `noscript` are dropped, line breaks are kept for blocks, list items get "• ", zero-width characters go, and it's capped at 20,000 characters.
- **`url`:** the page's address without its hash and trackers (`utm_*`, `gh_src`, `lever-source`, `lever-origin`, `src`, `ref`, `source`, `trk`, `fbclid`, `gclid`). `gh_jid` stays: it's the job on a company's own Greenhouse page. The worker's duplicate check matches LinkedIn jobs by id and the rest by this `url`, and the job's storage key is `job:<url>`.
- **Not read:** pages with no `JobPosting` show No job. A site that only renders the job in its markup needs its own reader, like LinkedIn's.
- **Not what the page shows:** the JSON-LD can differ from the visible page, so the job card is the review (see [Contracts](#contracts-it-must-follow)).
- **Tests:** `capture.test.ts` (a Greenhouse-style page, `@graph` and arrays, broken JSON, a description with `<script>` and `onerror` that must not run or leak, No job) and the end-to-end `e2e/settings.e2e.ts` on a saved Greenhouse page.

## Signing in

The extension has no login form: it uses the session the user has on the site.

- **The cookie.** The site's sign-in sets the `refresh_token` cookie on the API's domain (`HttpOnly`, `SameSite=Lax`, `Path=/auth`). The worker calls `POST /auth/refresh` with `credentials: "include"`, and Chrome sends that cookie because the extension holds a host permission for the API (checked in a real build against a local API). The same permission exempts the worker's calls from CORS, so `CORS_ORIGINS` doesn't list the extension.
- **The access token** lives in `chrome.storage.session`: in memory, shared across the worker's restarts, gone when the browser closes. A token with under 30 seconds left is refreshed first; a `401` drops it and retries once.
- **The race with the site.** Refreshes inside the extension queue behind a Web Lock. The site's tabs hold their own lock, which the extension can't take (locks are per origin), so a site tab and the extension can still send the same cookie at the same moment. The API's grace window covers that: the cookie before the current one still gets an access token ([`auth.md`](../backend/api.md)).
- **Who's signed in.** Each popup open reads `GET /me` (and `GET /experiences`, for Tailor). The banner shows the user's picture (`picture_url`, from GitHub or Google) or their initials, next to My jobs; clicking it opens their name, email and Sign out. Sign out calls `POST /auth/logout`, drops the access token and forgets every job stored on this browser. That signs the site's tabs out too: there's only one session.
- **One account at a time.** The access token's `sub` is the only record of who's signed in: never keep a copy beside it. When a refresh brings another account's token (the last one was deleted or signed out on the site), the worker forgets the last account's jobs, scores and language, and an open panel asks again who's here. Each job's entry also carries its account's `public_id`, and the popup and the worker ignore another's.
- **Signed out** (the refresh answers `401`): the Signed out screen opens the site's login in a tab. After signing in there, the next popup open just works.

## The worker and its state

The popup closes on every click outside it, and an AI call takes 10 to 30 seconds, so the popup does no work itself. It sends commands (`sync`, `next`, `save`, `tailor`, `change`, `undo`, `applied`, `pdf`, `downloaded`, which only [reports the download](../backend/api.md)) to the service worker, which calls the API and writes the job's progress to `chrome.storage.local` under `job:<linkedin id>` (other sites: `job:<url>`): the job, its `phase` (`idle`, `saving`, `saved`, `tailoring`, `ready`, `changing`), the current step, the last error, the posting and resume ids, the version and the chat. The popup reads that entry and listens for changes, so it can close and reopen at any point and pick up where things are.

- **Tailor:** `POST /job-postings` (skipped when the job was already saved, here or anywhere: the worker first looks for the same job in `GET /job-postings`, by LinkedIn id or else by `url`; a posting deleted on the site since is saved again) → `POST /resumes` with the account's `preferences.template` and the posting → `POST` then `GET /resumes/{id}/renders/pdf?version=n` every 1.5 s until `ok`.
- **Sync:** opening a job looks it up in `GET /job-postings` and `GET /resumes`, so one saved, tailored or applied to anywhere else opens in that state. It never touches a job the worker is busy with, and a failure leaves the stored entry as it is.
- **I applied:** `PATCH /job-postings/{id}` with today and the resume version on screen. Undo is offered only while the job's stage is still `applied`. The pill says "You applied" or "Resume ready" from the stored entry alone, with no call.
- **Next:** with no job open, the popup lists up to five next steps in the order `/home` uses: interviews, resumes ready to send, follow-ups, saved jobs without a resume.
- **What changed:** each line a tailoring reworded, with the job's need it answers, then what it left out, read from the version's `rewrites` and `left_out` ([api](../backend/api.md#resumes)). After a change asked for in words, the version is compared with the one before. **Undo** (`undo`) reads the current version, swaps that one line and saves it as a new version. The site's What changed does the same from the same code (`frontend/app/[lang]/resumes/edits.ts`). If the line was edited since, the resume's LaTeX is hand-written, or the entry is full (8 bullets), it changes nothing and says so.
- **Change:** `POST /resumes/{id}/changes` with the message (or `regenerate` for Tailor again) ([`resumes.md`](../backend/api.md)), then the same render poll. The reply joins the chat.
- **The PDF** comes from a signed `/files/{token}` URL that lasts 5 minutes, so the popup asks the worker for a fresh one for the thumbnail, each Preview and each Download. Download fetches it into a blob URL with a file name.
- **Staying alive.** Chrome stops an idle worker after 30 seconds, so during a call it calls an extension API every 20 seconds. If the browser closes mid-call, the phase stays behind; the popup treats a phase older than 3 minutes as cut off.

## Contracts it must follow

- **Saving a job:** `POST /job-postings`, the route the web app uses ([`job-postings.md`](../backend/api.md)), with `title`, `company` (or "Unknown company" when the page gave none), `url`, `description` and `logo_source` (the logo's LinkedIn URL, or null).
- **Tailoring and changes:** `POST /resumes` with `job_posting_id` and `POST /resumes/{id}/changes` ([`resumes.md`](../backend/api.md)), then the PDF from `POST` / `GET /resumes/{id}/renders/pdf` and its signed `/files/{token}` URL ([`renders.md`](../backend/api.md)).
- **Auth:** see [Signing in](#signing-in).
- **Capture only what the user sees:** the job container's `innerText`, hidden elements skipped, zero-width characters stripped (LinkedIn), or the JSON-LD's text (other sites), and everything captured shown before saving ([`../security/README.md`](../security/README.md#2-prompt-injection), defence 5). The job card is that review.
- **The logo.** The popup shows LinkedIn's logo image. Saving sends its URL as `logo_source`, and the API keeps its own copy, fetched only from `media.licdn.com` ([job-postings](../backend/api.md)), so /jobs shows it without loading anything from LinkedIn.

## CI and release

- **End to end, a job from start to end** ([`e2e/loop.e2e.ts`](../../extension/e2e/loop.e2e.ts)): in both languages, a job saved on the site opens as saved, is tailored, marked as applied with its version, undone, and found again after the browser forgets it; the next steps with no job open; long Portuguese text at 320 and 400 px.

[`.github/workflows/extension.yml`](../../.github/workflows/extension.yml):

- **PRs** touching `extension/`, `frontend/` or `backend/` run `npm ci`, `npm run build`, `npm test` and the end-to-end tests. Not a required check.
- **Tests** (`npm test`, [`src/capture.test.ts`](../../extension/src/capture.test.ts)): Vitest in a headless Chromium (Playwright), because `capture()` reads layout that jsdom doesn't have. Made-up pages in LinkedIn's shapes (the 2026 UI on a job page and in search results, "Sobre a vaga", the older class names) check the title, company, place, logo, clean URL and description; others check that hidden payloads (opacity, `display`, `visibility`, tiny type, 1 px boxes, off screen, `aria-hidden`, zero-width characters) never reach the description, the 20,000-character cap, and No job. When LinkedIn changes its markup, add its new shape there first. Locally: `npx playwright install chromium` once.
- **End to end, the fit score** ([`e2e/fit.e2e.ts`](../../extension/e2e/fit.e2e.ts)): on a saved LinkedIn search page, signed in, the pill reads "75/100 · Tailor with Rayume" (and the pt-BR words), the open job's card gets one badge and the other card none, a reload scores from the cache without a second call, and nothing is saved. The pill and badges are read from the accessibility tree, since their shadow roots are closed.
- **End to end, the skills** ([`e2e/skills.e2e.ts`](../../extension/e2e/skills.e2e.ts)): an unsaved job, a saved one, the skills failing while the score stays, an older cache entry, and 18 long names at 320 and 400 px, in both languages.
- **End to end, the pill and the panel** ([`e2e/page.e2e.ts`](../../extension/e2e/page.e2e.ts)): the pill shows on the Greenhouse fixture; the panel page fits 360 px; once the account turns `page_button` off and `side_panel` on, the toolbar's popup is cleared, the panel opens on the icon and the pill is gone.
- **End to end, in CI** (`npm run e2e`, [`e2e/popup.e2e.ts`](../../extension/e2e/popup.e2e.ts)): builds `dist/` against the e2e stack (`build:e2e`) and runs it in Chromium against the real API and site from the site's end-to-end setup ([`frontend/e2e/README.md`](../../frontend/e2e/README.md): Gemini and the worker faked, Postgres). LinkedIn is a saved page ([`e2e/linkedin-job.html`](../../extension/e2e/linkedin-job.html)) served at its real URL, so CI depends on neither its markup nor its network. Checked: `capture()` reads that page; signed out, Sign in opens the site, and after signing in there the popup knows the account (the refresh cookie); Save for later saves one posting; tailoring keeps going when the popup closes halfway and the reopened popup shows the same job's progress, then the PDF downloads as a PDF; a lost session (no cookie, no token) falls back to Sign in; Sign out forgets the stored jobs. The popup opens on the job with only the tab lookup stubbed, since Chromium can't click the toolbar icon. Runs on PRs and **before every release: the release waits for it**. Locally: Postgres and the `rayume_e2e` database as in the site's README, then `npm run e2e`.
- **End to end, by hand before a release** (`npm run e2e:live`, [`e2e/popup.mjs`](../../extension/e2e/popup.mjs)): the same flows against your local API on `:8000`, the site on `:3000` and a **live** LinkedIn job, plus layout checks (My jobs doesn't move while the popup loads, the account menu sits above the sheet, the result screen draws the PDF). It's the check that LinkedIn's real markup still matches the saved page; LinkedIn sometimes walls automated visits, and that check then says SKIP. Needs `build:local`, the test account and `npx playwright install chromium --no-shell` once.
- **Release:** a GitHub Release, not a package, since people install it and no code pulls it. It's automatic: when a merge to `main` changes `version` in `public/manifest.json`, a read-only job builds `rayume-extension.zip` (with `manifest.json` at its root), and the release job tags `extension-v<version>` on that commit and attaches the zip and install steps. A version that already has a tag is skipped. Only the release job can write to the repo, and it runs no `npm`, so a dependency's install script never holds write access.
- **Rule: every PR that changes what the extension does bumps `version`** (patch for fixes, minor for features). That bump makes the GitHub Release. The same run then sends the zip to the Chrome Web Store, and it goes live by itself once Google approves it.
- **The store** ([`extension-store.yml`](../../.github/workflows/extension-store.yml)) needs the repo secret `CHROME_WEB_STORE_KEY` (a Google service account's JSON key) and the repo variable `CHROME_PUBLISHER_ID`. Without them it warns and sends nothing. A version still in review is cancelled and replaced, which starts its wait again. Run it by hand from Actions → Extension store to send a version again. A change to permissions, screenshots or the listing's text is still made in the dashboard.
- Testers install the zip with **Load unpacked** in `chrome://extensions`. Everyone else installs it from the Chrome Web Store, where every button on the site points (`frontend/lib/extension.ts`).

## Trying it locally

1. Run the API (`backend/README.md`) and the site (`npm run dev` in `frontend/`), and sign in on `localhost:3000`.
2. Build against them with `npm run build:local` (reads `.env.development`: the API on `:8000`, the site on `:3000`), then **Load unpacked** `extension/dist`. A plain `npm run build` is the release build: it points at `api.rayume.com` and `rayume.com`, so a dev build made with it sends you to production. Cookies ignore the port, so the site's sign-in on `localhost` is the extension's too.
3. Tailoring needs the render pipeline for the PDF (`docker compose --profile app --profile render`, x86-64 only). On Apple silicon the LaTeX sandbox can't start; the rest works, and the PDF stays queued.
