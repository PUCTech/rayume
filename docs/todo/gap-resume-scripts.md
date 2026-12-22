# Resumes in non-Latin alphabets print missing letters

> Kind: `gap`. Found: 2026-12-21 while opening resumes to any language (`fix/onboarding-gaps`).
> Blocks: Russian, Greek, Chinese, Japanese, Korean, Arabic, Hebrew, Hindi CVs. Recommendation: per-script font fallback in the LaTeX worker, then right-to-left.

## What we have today

- A resume's language is any BCP 47 tag (`ResumeContent.language`, `users.resume_language`). Headings, months and "Present" come from `frontend/resumes/words.json` (20 Latin-alphabet languages); any other language prints English words.
- The five fonts in `frontend/resumes/setup.json` cover every Latin-alphabet language in the table (Polish, Turkish, Romanian, Czech, Hungarian and Croatian letters compile in all five). Russian text is missing in Times, Palatino, Latin Modern and Helvetica (Tectonic: "Missing character"); Charter has Cyrillic. None has Chinese, Japanese, Korean, Arabic, Hebrew or Devanagari.

## What it takes

1. A fallback font per script in the worker image (Noto Sans/Serif CJK, Arabic, Hebrew, Devanagari; Cyrillic and Greek in a Noto Serif), set through fontspec's `\newfontfamily` and `ucharclasses` or `luaotfload` fallbacks, picked by the resume's language. Warm them in `latex-worker/warm/` like the five fonts. The image grows by about 100 MB with CJK.
2. Right-to-left (Arabic, Hebrew): `bidi`/`polyglossia` and templates that mirror (`\hfill` dates move left). Check all six templates.
3. Rows in `words.json` for each language (and the backend copy).
4. The editor's overlay (`frontend/app/[lang]/resumes/overlay.tsx`) finds lines by text; check it with CJK, which pdf.js returns without spaces.
