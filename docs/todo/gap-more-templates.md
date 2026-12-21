# Twelve templates; competitors offer ten to dozens

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Low priority: quality beats count, and every template must stay ATS-safe.

## Who has it

| Competitor | Templates |
|------------|-----------|
| **Kickresume** | 40+ resume templates, matching cover letter and website templates |
| **Enhancv** | Many, with two-column and modern layouts |
| **Rezi** | A handful of ATS-first templates |
| **Teal** | About 10 (one review says only 3 on the free plan) |
| **ResuTex, Overleaf** | Any LaTeX the user writes |

For tech students, the LaTeX looks they know from Reddit and Overleaf matter more than count: Jake's Resume, Deedy, AltaCV, Awesome-CV, ModernCV, sb2nov, Russell, RenderCV's styles.

## What we have today

Twelve, all setting the shared `body.tex` through `\resheader`, `\ressection` and `\role` (`frontend/resumes/`): `altacv`, `awesome`, `classic`, `jake`, `modern`, `moderncv`, and six rewritten from their Overleaf imports: `cv-harvard-like`, `clean-resume`, `mbzuai-resume-template`, `minimal-cv-template`, `sde-template-sharath`, `dtu-sample-resume`. Seeded by `seed.py`; the worker caches their fonts at build (`latex-worker/warm/variants.py`).

## What the docs say

[`PROJECT.md`](../PROJECT.md): "LaTeX template gallery: search plus live preview rendered with the user's real data." No target count.

## Proposed change

1. Add the well-known looks still missing: Deedy (two columns, popular with SWE students), sb2nov / Sourabh Bajaj, a one-column "academic" one for research internships, and a dense "new grad" one that fits one page with many projects.
2. Each new template: written against `body.tex`'s macros, tested with a long and a short resume, compiled in the sandbox, a sample PDF in `frontend/public/resumes/`, a row in `setup.json` for fonts, sizes and margins, seeded.
3. Check licences: Deedy is Apache 2.0, Awesome-CV is LPPL; keep a licence line per template in `frontend/resumes/README` (or `docs/`).
4. Keep two-column ones marked in the gallery ("two columns: some ATS read these worse"), since we sell ATS-friendly.

## Effort and tests

About a day per template, most of it in the sandbox and the long-resume test. The worker image is rebuilt on the VM for new fonts.
