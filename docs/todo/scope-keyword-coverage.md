# Nine competitors score resumes against the job; scoring is out of scope, keyword coverage might not be

> Kind: `scope`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Needs a team decision: keep it out, or allow a no-number keyword view.

## Who has it

| Competitor | What they show |
|------------|----------------|
| **Jobscan** | The category leader: a match rate (0–100) per resume and job, missing hard and soft skills, formatting fixes. One test scored a resume 28 where Huntr scored it 80 after tailoring |
| **Rezi** | A score from 23+ ATS checkpoints with prioritised fixes; the agent lists missing keywords |
| **Enhancv** | Resume checker with 27 checks; works on resumes made elsewhere |
| **Kickresume** | ATS resume checker (paid; limited on free) |
| **Teal** | Match score per job; free plan shows the top 5 keywords |
| **Huntr, Jobright, Careerflow** | Match score per job |
| **FastCV, EasyTeX** (LaTeX tools) | Job-match keyword score |

## What the docs say

[`PROJECT.md`](../PROJECT.md), out of scope: "Internal ATS / resume scoring against a job". The landing page's copy sells ATS-friendly output, not a score.

## What we have today

- `job_postings.keywords` (and `job_skills`, extracted by the AI on save, `backend/src/backend/job_keywords.py`); each job card shows three requirements.
- Tailoring uses the keywords to pick entries and terms, but the UI never shows which keywords the resume now covers.

## The decision to make

- A) Keep it fully out. Say so on the landing page ("No made-up ATS score. Real ATS don't score you that way."): a little sassy about competitors, as the design doc allows, and true: scores differ wildly between tools for the same resume.
- B) Allow **coverage without a number**: in the job dialog, the job's keywords as pills, ticked when the tailored resume contains them (a plain string match on the resume's text, no AI call, no score, no percentage). It helps the user without pretending to predict an ATS. Update `PROJECT.md` to say the line: "we show which of the job's keywords appear; we never score".
- C) Build a score. Contradicts `PROJECT.md`; no.

Recommendation: B, after the team agrees, since tailoring already did the work and users of every competitor expect to see it.

## If B

Frontend only: `jobs.tsx` job dialog and the extension's preview. Matching: case-insensitive, word boundaries, a small synonym list (`JS`/`JavaScript`, `Postgres`/`PostgreSQL`) in one file. Unit tests for the matcher.
