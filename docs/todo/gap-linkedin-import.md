# No LinkedIn profile import or LinkedIn rewrite; five competitors offer one or both

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing.

## Who has it

| Competitor | Import from LinkedIn | Rewrite the LinkedIn profile |
|------------|----------------------|------------------------------|
| **Teal** | Yes: builds a resume from LinkedIn content; the extension also pulls company and job details from LinkedIn into the tracker | No |
| **Rezi** | Yes, per its docs (experience, skills, achievements). Teal's review says "many users reported issues" with it | No |
| **Kickresume** | Yes, LinkedIn import to start a resume | No |
| **Careerflow** | Yes, import for a first draft | Yes, its main strength: profile audit, headline rewrites, About section drafts |
| **Jobscan** | No | Yes, LinkedIn optimisation against target jobs |

## What we have today

- Sign in with LinkedIn (OAuth, `routers/auth.py`). LinkedIn's OpenID scope gives name, email and photo only; positions and education are not available to apps without partner access, so an API import isn't possible for us.
- `POST /experiences/import` (`backend/src/backend/routers/experiences.py:95`) turns a whole CV into entries and fills the profile's empty fields. Onboarding's first screen reads a PDF in the browser with pdf.js (`frontend/app/[lang]/onboarding/onboard.tsx`).
- LinkedIn's own "More → Save to PDF" on a profile produces a CV-like PDF. Our import should read it, but nobody has checked its layout (sidebar with contact and skills, "Page 1 of 3" footers).

## What the docs say

Nothing about LinkedIn as a source.

## Proposed change

1. Test our import on a few LinkedIn "Save to PDF" files (different languages, long profiles). Fix what breaks in `experience_import.py` (page footers, the skills sidebar, "Present" dates in pt-BR).
2. Onboarding's first screen: one line under the drop zone, "On LinkedIn? Open your profile → More → Save to PDF, then drop it here." with a small illustration. Same line on `/settings/experience`.
3. LinkedIn rewrite (Careerflow, Jobscan): later, if at all. A `POST /me/linkedin` that writes a headline (≤ 220 chars) and an About (≤ 2600 chars) from the master, shown with Copy buttons. We never post to LinkedIn.

## Options

- A) Only 1 and 2 (no new AI call; hours of work).
- B) Add 3. A new AI route and page; worth it only if users ask.
- C) Scrape the LinkedIn profile from the extension (it's open in a tab). Possible with `activeTab`, but against LinkedIn's terms for automated collection and fragile; don't.

## Effort and tests

A: half a day plus fixture PDFs in `backend/tests/` (real LinkedIn exports with names changed). B: 1–2 days.
