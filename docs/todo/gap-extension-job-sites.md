# The extension only reads LinkedIn jobs; competitors' extensions work on most job boards and ATS pages

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Any change bumps the version in `extension/public/manifest.json` ([`extension/README.md`](../extension/README.md)).

## Who has it

| Competitor | Sites the extension reads |
|------------|---------------------------|
| **Teal** | LinkedIn, Indeed, Glassdoor, Built In, and many company career pages |
| **Simplify** | Most ATS pages (Greenhouse, Lever, Workday, Ashby, …) and its own job board; autofills them too |
| **Huntr** | "Unlimited" job clipping from any page, free |
| **Jobright** | Claims 90% of major ATS platforms, including Workday and Greenhouse |
| **Jobscan, Careerflow** | Job pages on the main boards, to scan or save |

Tech students apply mostly on Greenhouse, Lever, Ashby and Workday pages (company career sites) and on LinkedIn, Indeed and Wellfound/Gupy (Brazil).

## What we have today

- `extension/src/capture.ts` reads LinkedIn's job pane only (selectors for the title, company, place, logo, description; builds `https://www.linkedin.com/jobs/view/{id}/`). Tests: `extension/src/capture.test.ts`.
- Permissions: `activeTab` + `scripting`, host permission only for the API (`extension/public/manifest.json:7`). So reading another site needs no new permission: the user clicks the icon on that tab.
- On any other site the popup shows nothing to save.
- On the web, `/jobs` → Save a job takes pasted fields, so any job can be saved by hand.

## What the docs say

[`extension/README.md`](../extension/README.md): "On a LinkedIn job: job card → Save for later or Tailor my resume". [Security doc](../security/README.md): page capture reads visible text only; no fetching of user URLs.

## Proposed change

1. Split `capture.ts` into per-site readers behind one `capture()`: `linkedin`, `greenhouse` (`boards.greenhouse.io`, `job-boards.greenhouse.io`), `lever` (`jobs.lever.co`), `ashby` (`jobs.ashbyhq.com`), `workday` (`*.myworkdayjobs.com`), `indeed`, `gupy` (`*.gupy.io`, for pt-BR users).
2. A generic fallback for any other page: the JSON-LD `JobPosting` block most job pages include for Google (`<script type="application/ld+json">` with `title`, `hiringOrganization.name`, `jobLocation`, `description`). Parse JSON only, never run it; strip the HTML in `description` to text.
3. Last resort: "Save this page as a job" with the page's visible main text, the title and the tab's host as company, editable before saving.
4. `url` stays the page's canonical URL without tracking parameters (`utm_*`, `gh_src`, `lever-source`).
5. One fixture HTML per site in `capture.test.ts`; Playwright e2e on the Greenhouse and JSON-LD fixtures.
6. Update `extension/README.md` and the Chrome Web Store listing text.

## Options

- A) JSON-LD fallback only (covers Greenhouse, Lever, Ashby, Workday, Indeed and most career pages with one reader). Smallest.
- B) A + hand-written readers for the sites where JSON-LD is missing or thin.

## Effort and tests

A: 1 day. B: half a day per site. Readers break when sites change markup: the fixtures make the break visible in CI.
