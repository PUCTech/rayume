# AI review, and a schema for two languages

> Status: **option B approved** (2026-12-22). Skills are built (without `experience_id`, which nothing would read); so are languages (`experiences.language` left out: it's worked out from the text). Its place among the other schema work is in [`schema-v2.md`](schema-v2.md).

## What the review found

Real calls to the production model (`anthropic/claude-haiku-5.5`) and the Decisions model, on an invented student whose Master Resume is in English, with one job posting written in English and in Portuguese.

| What we asked | What happened | Verdict |
|---|---|---|
| Tailor to the Portuguese job | A resume in English. The prompt says "write in the language of the master_resume" | **Broken** |
| Tell the chat something in Portuguese | A Portuguese bullet, offered for an English entry | **Broken**: this is how a Master ends up mixed |
| New resume from a mixed Master | Portuguese bullets under English titles | **Broken** |
| Which requirements the resume meets | Portuguese posting: 5 of 15. English posting: 6 of 15, the same resume ("Software Engineering" is met, "Engenharia de Software" isn't) | **Unreliable** |
| "What have you done with Ciência da Computação?" | Asked of someone with that degree: 8 of the 9 jobs wanting it had never been checked, and unchecked counted as missing | Fixed already |
| Keywords of a posting | Same list twice, good; but Innovation, Teamwork and a degree sit beside Docker with nothing telling them apart, so the chat asks "What have you done with Innovation?" | **Weak** |
| Fit score, the two postings | 88 and 93 | Fine |
| Naming chats, recognising a pasted job, refining an entry | Right every time | Fine |
| "Translate my resume", "what should I improve?", "change my job title" | "I can only help write resume lines" | Honest, but a dead end |

**Asking the model to translate while it tailors won't work.** `grounded()` (`resume_tailor.py`) drops any bullet with a number, name or claim its source doesn't have, by comparing text. Six faithful translations, two passed: `3.000` isn't `3,000`, `Liderou` isn't `Led`, `Ciência` isn't in the source. The bullet would silently go back to English. The guard is right to be strict, so translation has to happen before it, on its own.

## Why it feels like duct tape

Two things the product depends on have no place in the database:

1. **Language.** `experiences.data` is one text with no language on it. Nothing knows an entry is in Portuguese, or that two texts are the same entry.
2. **A skill.** It's a loose string, once per job, in the job's words. "Computer Science" and "Ciência da Computação" are strangers. So the same question is asked again per job (`fit.met`), goes stale when the resume changes, is patched in the browser (`home/gaps.ts`), and "Not yet" lives in one browser's `localStorage`.

## Three ways

**A. Translate on the way out.** Tag the job's language, translate the finished resume with one more call. No new tables. But each resume is translated again, differently each time; a correction is lost on the next one; mixed Masters stay mixed; skills stay strings.

**B. One Master, its text in each language (recommended).** Facts stay once, words exist per language, a skill is a row. Three new tables, nothing moved.

**C. A Master per language.** Easy to picture, but every new line has to be added twice, and the two drift apart. It moves the problem to the user.

## B in detail

```mermaid
erDiagram
  USERS ||--o{ EXPERIENCES : has
  USERS ||--o{ MASTER_TEXTS : "profile, translated"
  EXPERIENCES ||--o{ MASTER_TEXTS : "translated"
  USERS ||--o{ USER_SKILLS : "is asked for"
  JOB_POSTINGS ||--o{ JOB_SKILLS : asks
  USER_SKILLS ||--o{ JOB_SKILLS : "is"
```

**`master_texts`**: one translation of one entry, or of the profile.

| Column | |
|---|---|
| `user_id`, `experience_id` | `experience_id` null: the profile (profession, summary) |
| `language` | `en`, `pt-BR`; unique with the two above (`nulls not distinct`) |
| `data` jsonb | only words: title, location, bullets, skills. Dates, employer and links are read from the original, so they can't disagree |
| `source_hash` | of the original it was made from; different means the original changed |
| `edited_at` | set when the user corrects it: then it's never overwritten, only marked "the original changed" |

The original stays where it is (`experiences.data`, `users`). New columns say what language it's in: `experiences.language`, and `users.resume_language` (already in PR #204) as the default.

**`user_skills`**: one thing this person's jobs ask for, once, whatever the wording.

| Column | |
|---|---|
| `user_id`, `key` | unique; `key` is a stable English name (`computer-science`) |
| `kind` | `tool`, `field`, `language`, `practice`, `trait`: the chat asks about tools and practices only, never "What have you done with Innovation?" |
| `names` jsonb | `{"en": "Computer Science", "pt-BR": "Ciência da Computação"}` |
| `status` | `shown`, `missing` or `unknown`, checked once per skill, again when the Master changes |
| `experience_id` | where it's shown, when it is |
| `hidden_at` | "Not yet", in the account instead of the browser |

**`job_skills`**: `job_posting_id`, `user_skill_id`, `label` (the posting's own words). Replaces `job_postings.keywords` and `fit.met`.

Per user on purpose, not one dictionary for everyone: the names come from postings, which are untrusted, and one person's posting must not be able to write on another's screen. When a job is read, the model gets the user's existing keys and reuses them, so wording converges.

`job_postings.language` is new, a column. `resumes.content` already gets its `language` in #204. `chats` doesn't change.

## What changes for the user

- A resume comes out in the job's language, headings and dates included, with a switch to the other one.
- The Master has an English / Português switch. The other language is written the first time it's needed; correct a line and it stays corrected.
- A line told in Portuguese lands on an English Master in English, with its Portuguese version kept.
- One question per skill, never about something the resume shows in another language.

## Checks

- Translation is its own AI call with its own guard: the same count of bullets, the same numbers once separators are normalised, the same tool names. A failure keeps the original and says so.
- Tailoring then runs inside one language, so `grounded()` stays exactly as strict.
- The invented student and the two postings become a small eval in the repo: same facts, same requirements met in both languages, no mixed resume. It runs by hand, since it costs money.

## Order

Each step ships alone, adds before it drops, and works with the old code still running.

1. **Merge #204.** It has `resume_language`, a resume's `language` and headings in any language. `chats` (on `feat/home`) and #204 both branch from migration `0cb94040e90b`: the second to merge re-parents its own.
2. **Languages:** `master_texts`, the two `language` columns, translation, tailoring in the job's language, the switch in the editor and in Experience.
3. **Skills:** `user_skills`, `job_skills`, filled from `keywords` and `fit` by a script, then the chat and the job cards read them. `gaps.ts` and the `localStorage` list go.
4. **A chat that can act:** improve a line, change an entry, make the resume in Portuguese. Only useful once 2 and 3 exist.
5. A release later, drop `job_postings.keywords`.

## Fixed already (on `feat/home`)

- A requirement met in one job counts for every job, and one never checked is unknown, not missing (`home/gaps.ts`).
- The chat reads a degree as showing its field in any language, and doesn't argue about it (`home_chat.py`).

## Not checked

The production database and the real accounts' share of mixed Masters; languages other than English and Portuguese; whether Haiku is good enough at translation, or a larger model should do that one call.
