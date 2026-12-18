# No cover letters; most competitors write one per job

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. The widest gap: most of the ten competitors have it. Needs a team decision that it's in scope (`PROJECT.md` neither lists nor excludes it).

## Who has it

| Competitor | How it works | Limits |
|------------|--------------|--------|
| **Teal** | AI cover letter from the resume and a saved job in the tracker | Free plan: 2 letters |
| **Rezi** | Cover Letter Generator: resume + job description → a job-specific letter | Paid only; Teal's review says users found them "unusable without substantial editing" |
| **Kickresume** | Cover letter builder with templates that match the resume's | AI on paid plans |
| **Enhancv** | Cover letter generator, matched to the resume's design | Paid |
| **Jobscan** | Cover letter writer next to the match report | Paid |
| **Jobright** | Writes the letter as part of "apply for you" | Daily credits |
| **Careerflow** | Cover letter generator in the extension | Paid |
| **Simplify, Huntr** | In the paid tier (Simplify+, Huntr Pro) | Paid |

Common pattern: the letter lives next to the job, uses the tailored resume as its source, and exports in the same look as the resume.

## What we have today

- Everything the AI needs is stored: the job (`job_postings.description`, `keywords`), the tailored resume (`resumes.content`), the master (`experiences.data`, `users`).
- The tailoring pipeline (`backend/src/backend/resume_tailor.py`) already wraps the job in delimiters, copies facts from the database and strips new links, emails and phone numbers ([security doc, 2](../security/README.md#2-prompt-injection)).
- LaTeX templates and the render pipeline only know resumes (`resume_renders`, `RenderKind = pdf | preview`).
- The `/jobs` dialog (`frontend/app/[lang]/jobs/jobs.tsx`) shows a job beside its resume; there's no room for a third document yet.

## What the docs say

Nothing. [`PROJECT.md`](../PROJECT.md): out of scope lists job board, recruiter tools, scoring, pricing, scrapers, auto-apply; cover letters aren't on either list.

## Proposed change

1. Decide: in scope (it's candidate-side, one document per job, no auto-sending) or a post-MVP idea in `PROJECT.md`.
2. Schema ([`database/README.md`](../database/README.md)): `cover_letters` (`id`, `public_id`, `user_id` FK, `job_posting_id` FK, `resume_id` FK null (the version it was written from), `body` text (≤ 4000 chars), `created_at`, `updated_at`), indexes on each FK. One per job is enough; regenerate overwrites, or version it like `resumes` if the team wants history.
3. Endpoints (new `docs/backend/endpoints/cover-letters.md`): `POST /job-postings/{id}/cover-letter` (AI writes it; `502` saves nothing; `429` rate limit shared with tailoring), `GET`, `PATCH` (the user's edits), `DELETE`, and `POST .../changes` for chat edits like resumes.
4. AI: a new structured schema `{greeting, paragraphs[3..4], closing}` with length caps; facts (company, role, names) copied from the job and the profile; same stripping of new contacts. Tone options: none for the MVP.
5. Rendering: one LaTeX letter template per resume template (same header via `\resheader`), so the pair matches; `RenderKind` gains `letter`, or a `cover_letter_renders` table. Plain-text copy (for paste-in forms) needs no render at all and could ship first.
6. UI: in the job dialog, a "Cover letter" tab beside the resume: Write one, edit in place, Copy text, Download PDF. In the extension, a third action after tailoring.
7. Postman requests for each route; MCP tools (`write_cover_letter`, `get_cover_letter`) so AI apps get it too.

## Options

- A) Text only first (write, edit, copy), PDF later. Cheapest; most application forms take pasted text.
- B) Text + matching PDF from the start.
- C) Don't build; say on the landing page that we don't write cover letters on purpose. Weak: users expect it.

## Effort and tests

A: 2–3 days (migration, routes, prompt, dialog tab). B: +2 days for templates and renders. Tests: pytest for 404 on someone else's job, `502` saves nothing, contact stripping, facts copied; Playwright for write → edit → copy.
