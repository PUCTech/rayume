# No interview practice; four competitors generate questions from the job and the resume

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Needs a team decision on scope: it's candidate-side and uses data we hold, but it's a new product area.

## Who has it

| Competitor | How it works |
|------------|--------------|
| **Rezi** | AI Interview Practice: realistic questions from your resume, then feedback on your answers |
| **Kickresume** | An AI agent to practise tough questions; part of the "AI Career Coach", expanded in 2026 |
| **Enhancv** | Generates likely interview questions, STAR stories built from your resume, and a personal pitch |
| **Huntr** | Interview notes per job in the tracker; AI interview prep in the paid plan |
| **Jobright** | Orion copilot answers prep questions about a job |

The useful core across them: questions specific to *this* job and *this* resume, and STAR stories drafted from the user's own experiences.

## What we have today

- A static guide: `/resources/interview-prep` (`frontend/app/[lang]/resources/articles/`).
- The data: the job (`job_postings.description`, `keywords`), the resume sent (`job_postings.sent_resume_id`), the experiences with hard and soft skills (`experiences.data`).
- `job_postings.notes` holds the user's own notes ("the interview day"), never sent to the AI (`backend/src/backend/models.py:142`).

## What the docs say

Nothing. [`PROJECT.md`](../PROJECT.md) doesn't list it as in or out.

## Proposed change

Smallest useful version, no answer grading:

1. `POST /job-postings/{id}/interview-prep` → one structured AI call returning `{questions: [{question, why_they_ask, story_experience_id, star: {situation, task, action, result}}] (6–10)}`. STAR stories only from the user's experiences (reject unknown `experience_id`s, as tailoring does). Not stored at first: return it, the page caches it in the tab. Store it later (`interview_preps` table) if people come back to it.
2. UI: on an Applied job's dialog, "Prepare for the interview": the questions as an accordion, each with its STAR story and the experience it came from (link to edit it).
3. Logs `ai.call`; rate limit shared with the other AI routes ([`security-ai-daily-cap.md`](security-ai-daily-cap.md)).
4. Link the guide to it and it to the guide.

## Options

- A) Questions + STAR stories, as above.
- B) Also practise: the user types an answer and gets feedback. That's grading the user, close to "scoring" (`PROJECT.md` out of scope); keep it out.
- C) Voice mock interviews (Final Round AI and others do this). Out of reach for the MVP.

## Effort and tests

A: about 2 days. pytest: unknown experience ids dropped, 404 on another user's job, `502` returns nothing.
