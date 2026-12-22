# The Master Resume is built by typing into forms; it should be built from what the user already has

> Kind: `gap`. Found: 2026-12-15 in a product discussion on `feat/pt-br` (`996d965`).
> Blocks: nothing. Supersedes the "add a `section` column" idea: the AI fills `type` and `section`, the user never picks either.

## Who has it

| Competitor | What |
|------------|------|
| **Teal, Rezi, Kickresume, Careerflow** | Build the first resume from a LinkedIn profile or an uploaded CV ([`gap-linkedin-import.md`](gap-linkedin-import.md)) |
| None of the ten | Projects from the user's GitHub, or a master that learns from each edit |

## What we have today

- `/settings/experience` (`frontend/app/[lang]/settings/experience/experience.tsx`, 655 lines) is one form per entry: type, title, organization, dates, location, bullets, skills. Onboarding's `write` step is the same forms.
- `experiences.type` is a fixed enum of five (`models.py:19`) and decides both the section heading and the layout (`latex.py:147` `_SECTIONS`). "Hackathons", "Leadership", "Awards", "Languages" have nowhere to go. Headings follow the resume's `content.language` (English or Portuguese) since 2026-12-20.
- `POST /experiences/import` turns CV text into entries (onboarding `cv` step, pdf.js). It never merges with existing entries.
- MCP tools `add_experience`, `import_cv` (`mcp_server.py:233`, `:263`).

## What the docs say

[`PROJECT.md`](../PROJECT.md): "AI writes and tailors the content, and the user never touches LaTeX." Nothing says the user shouldn't have to type every entry either.

## Proposed change

Goal: **zero fields typed before the first PDF** for anyone with a CV or LinkedIn; a few chat answers for anyone without. The user reviews, never fills in.

1. **One front door.** Onboarding is sign in → drop a CV / LinkedIn "Save to PDF" / pasted text → review → done. The `write` forms stop being the main path. Test the import on real LinkedIn PDFs ([`gap-linkedin-import.md`](gap-linkedin-import.md) option A).
2. **Master page as a resume sheet.** Replace the forms with the master rendered as a resume, click any line to edit it in place (reuse the editor's "writes on the real PDF"), and a chat box: "add the hackathon I won last weekend" → an entry.
3. **The AI picks type and section.** `experiences.section text null` (1–40 chars; null = the type's default heading, in the resume's language) and an `other` layout (Title — Organization, dates, bullets; one line without bullets). `type` becomes the layout only. `ResumeEntry.section` defaults to null so old snapshots validate. Sections render known types first, custom ones after in position order.
4. **GitHub import.** Read the user's own public repos (api.github.com, fixed host, so no SSRF), the AI picks 3–5 and writes project entries (stack → `hard_skills`, bullets from the README). READMEs are untrusted: delimiters, schema, caps, as for job postings.
5. **Merge, never duplicate.** Every import gets the existing entries plus the new source and returns adds and updates; the user sees "3 new, 1 updated" and accepts in one click.
6. **The AI asks, the user answers.** After an import, at most 3 gap questions in the chat ("how many users did it serve?"). With nothing to import, a short interview (studying where, built anything, any job).
7. **Edits flow back.** A new fact added while tailoring offers "Save this to your profile too?"

## Options

- A) 1–3: removes the forms. ~1.5 weeks.
- B) A + 4–5: GitHub and merge. +1 week.
- C) B + 6–7.
- Not: table per entry type, or free-form custom fields per entry (templates can't lay them out, ATS wants standard shapes, AI output needs a schema). Not: scraping LinkedIn from the extension.
- Later, if renaming or reordering whole sections becomes a feature: a `sections` table instead of the text column.

## Effort and tests

Sizes above. Metric to judge it by: fields typed before the first PDF. pytest: import merges into existing entries without duplicates; `other` + custom `section` renders under its own heading; old snapshots without `section` still validate; a README with injected instructions changes nothing outside its entry. Playwright: onboarding from a dropped PDF to a PDF with no field typed.
