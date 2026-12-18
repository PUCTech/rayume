# PDF is the only export; competitors also give Word (DOCX) or Google Docs

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Low priority: do it only if users or recruiters ask.

## Who has it

| Competitor | Formats |
|------------|---------|
| **Teal** | PDF and DOCX (DOCX on Teal+) |
| **Rezi** | PDF, DOCX, Google Docs |
| **Kickresume** | PDF, DOCX, TXT |
| **Huntr, Careerflow** | PDF and DOCX |
| **Enhancv** | PDF; TXT; DOCX limited |
| **ResuTex** | PDF and the `.tex` |

Why it matters: some application forms and recruiting agencies ask for a `.docx` so they can edit or re-brand it, and a few older ATS read DOCX better than PDF.

## What we have today

- PDF only: `RenderKind = pdf | preview` (`backend/src/backend/models.py:27`), compiled from LaTeX by the worker.
- `Download your data` (Settings → Profile) exports JSON, not a document.
- Each resume's content is structured (`ResumeContent`), not just LaTeX, so a second writer is possible without parsing the `.tex`.

## What the docs say

[`PROJECT.md`](../PROJECT.md): "PDF export: LaTeX compiled transparently in the background into a clean, ATS-ready PDF." No other format.

## Proposed change

1. `GET /resumes/{id}/export.docx`: build a plain, single-column DOCX from `ResumeContent` with `python-docx` (already a common, pure-Python library; check before adding). Same sections and order as `build_body`. It won't look like the LaTeX template, and the copy should say so ("Word file, simple layout, for forms that ask for one").
2. `GET /resumes/{id}/export.txt`: plain text for paste-in forms. Nearly free.
3. Optionally `.tex` download for the curious (ResuTex gives it): the exact source sent to the worker. Users who know LaTeX can then take it to Overleaf. Cheap and on-brand.
4. In the editor and on the resume card menu: Download → PDF (default), Word, Text, LaTeX.

## Options

- A) TXT + `.tex` only (no new dependency).
- B) A + DOCX.
- C) Convert the PDF to DOCX (pandoc, LibreOffice). Ugly results and a heavy dependency in the sandbox; no.

## Effort and tests

A: half a day. B: +1 day. pytest: each export contains every bullet of the version; 404 on someone else's resume.
