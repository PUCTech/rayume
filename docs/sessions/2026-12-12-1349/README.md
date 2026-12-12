# Session 2026-12-12-1349

> Branch: `feat/templates-api` (PRs #82–#85), `docs/production-data-rules` · Commits: `5a425b2`..`abd2bcd` · Author: Raul Kolaric, with Claude

## Summary

The gallery moved to the API (#82) and gained 316 Overleaf imports, then broke in production four times in a row before it worked: blank cards, pages opening PDFs that didn't exist, images pointing at renamed files, and PDFs rate-limited by Overleaf. It ended with every template showing a preview and a real PDF, search across every field, and filters (including language and a hand-checked ATS-friendly tag) covering all 328 templates. The lessons are now rules in [`backend/rules.md`](../../backend/rules.md#changing-production-data).

## Done

- #82 merged: gallery metadata on `templates`, served by `GET /templates`. Production migrated and seeded by hand ahead of the merge so the preview had data.
- #83: Overleaf previews downloaded into `frontend/public/previews/` (Overleaf's links are signed for 4 hours).
- #84: `templates.pdf_url` and `templates.language`; "Use this template" only on the six in `data.ts`; previews named by Overleaf id; search over every field ([`search.ts`](../../../frontend/app/templates/search.ts)); every import tagged in [`shapes.json`](../../../scripts/overleaf/shapes.json); the loader's dry run gates on gaps.
- #85: `GET /templates/{slug}/pdf` serves imported PDFs from R2 (`templates/<slug>.pdf`); the loader uploads before writing rows; the Overleaf proxy is gone.
- Production: 328 templates, every preview and PDF requested and returning 200; 91 ATS-friendly.
- [`scripts/overleaf/README.md`](../../../scripts/overleaf/README.md): the import order, step by step.

## Decisions

| Decision | Why |
|----------|-----|
| `pdf_url` as its own column, and "usable" from `data.ts` | `preview_url !== null` was doing three jobs (has a PDF, can be used, is curated); giving imports a preview broke all three |
| PDFs in R2 behind an API route, previews in `frontend/public` | Overleaf rate-limited our proxy (429), PDFs are 70 MB and don't belong in the repo, previews are small (16 MB) and served best by Vercel's CDN |
| Files named by Overleaf id | Slugs repeat across different templates; 8 duplicates showed another template's image |
| Tags in a committed `shapes.json` | Reviewable and editable by hand; the loader reads it, so a re-import keeps corrections |
| Tagging by Claude agents, ATS checked by a person | Gemini's free tier allows 15 requests a minute; eight Haiku agents did 296 in about two minutes. ATS-friendly is a promise to users, so every `true` was checked on contact sheets (4 flipped) |
| Language as a filter group | 287 English, 24 Chinese and 9 other languages; someone browsing in English shouldn't wade through Chinese templates |

## Problems found

Why this was painful, in four lines:

1. Code, files and production data shipped in separate PRs with no planned order, so each deploy left rows pointing at things that weren't there (or no longer were).
2. Checks looked at the API (the links are set) instead of the site (the links load), so broken images and PDFs reached production.
3. Shortcuts on third parties (signed links that expire, a proxy that got rate-limited) each became the next breakage.
4. One field meant three things, so adding previews silently broke the page, its buttons and its ATS chip.

Also: `seed.py` creates the demo user wherever it runs, including production.

## Open

- Delete `demo-user` from production, and make `seed.py` skip the demo user against production.
- Some Overleaf authors are messy ("Example by howtotex.com" reads "By Example by howtotex.com" on share images).
- Licensing: we serve copies of Overleaf authors' previews and PDFs, with author and license shown. The team should agree this is fine.
- Only `"ats": true` was checked by hand; a `false` could be too strict.
