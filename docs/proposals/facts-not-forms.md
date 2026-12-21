# Facts, not forms: what the Master Resume should capture, and how

> Status: **proposal** (2026-12-21). Builds on [`todo/gap-zero-input-master.md`](../todo/gap-zero-input-master.md), which covers importing and merging; this covers *what* gets captured and the interview that fills the gaps. Nothing here is built.

## The problem

Tailored resumes come out generic, and no prompt fixes it, because:

1. **The master captures shape, not evidence.** The forms ask for title, organization, dates and bullets. What makes a resume good is evidence: what was built, with what, for how many, and what changed after. A bullet like "tirava dúvidas dos alunos" has no evidence to work with.
2. **The AI is right not to invent.** `grounded()` and the truth rules drop anything the entry doesn't state. So a thin master can only give a thin resume, and "tailor hard" pushes the model into writing things that are then thrown away (see `eval_tailor.py`'s *dropped* count).
3. **Filling forms costs too much.** Nobody wants to fill 30 fields, so the master stays thin. The chat doesn't help because it's open-ended: the user has to know what to say, and the model has to guess what's missing.

The fix is upstream of the prompt: **capture facts cheaply, and ask only for what's missing.**

## Proposal

### 1. Facts as the source of truth, bullets as a view

Add `experiences.facts jsonb` (default `[]`): a list of `{text, source, created_at}`, where `source` is `cv`, `linkedin`, `github`, `chat` or `edit`. Each one is something the user said about that entry, in their words and their language, never rewritten.

- `data.bullets` stays, as now, the master's own bullets. Tailoring may use both bullets and facts.
- `grounded()` checks against `data` plus `facts`, so an answer to "how many people used it?" can reach a bullet.
- Facts only grow. An edit adds one and never deletes the old one, so nothing the user said is lost.

This replaces the idea of more columns or more entry types: an entry's shape stays fixed (what templates and ATSs need), and its evidence goes in free text.

### 2. A narrow interview, not an open chatbot

The backend decides **what** to ask. The model only words the question and pulls the fact out of the answer.

Gap detection is plain code, run per entry after every import or edit:

| Gap | Check | Question (worded by the model, in the user's language) |
|-----|-------|------------------------------------------------------|
| No scale | no digit in bullets or facts | "About how many people used it / how much data / how often?" |
| No tools | `hard_skills` empty | "What did you build it with?" |
| No outcome | no bullet or fact past "did X" | "What changed after? Faster, fewer errors, someone stopped doing it by hand?" |
| Too thin | under 2 bullets and facts | "What else did you do there?" |

Rules for the interview:

- **One question at a time**, about the entry that matters most for the user's saved jobs (or their newest paid role).
- **At most 3 per session.** Each has chips: *Skip*, *Don't know*, *Not applicable*. A skipped gap isn't asked again for 30 days.
- The answer goes through a small extraction call (schema: `{facts: [string], answered: bool}`). "Don't know" is a valid answer, and the gap is marked answered.
- It lives in onboarding (after the import), on the master page, and as one line after a tailoring ("Adding how many users the bot had would make this stronger. Answer?").

This also makes the chat easier to build: a state machine with four question types, instead of a general assistant that has to understand anything.

### 3. A bullet strength score the user can see

Plain code, no model: verb first, names a tool, has a number, under 170 characters, none of the banned phrases. Show it per entry as 1–3 dots on the master page. It tells the user why a bullet is weak, and it tells the interview what to ask. The same checks can run as metrics in `eval_tailor.py`.

### 4. Languages

- Facts are stored in whatever language the user wrote them, and never translated in storage.
- Each resume has a target language (already true: resumes keep their own), and tailoring writes in it.
- `grounded()` mostly works across languages, since tool names and numbers don't translate. `INFLATION` needs each language's words (it has some pt-BR ones). Before adding a third language: an eval case in it, and its inflation words.

### 5. "The AI doesn't know what a good resume is"

It does in general, but not *our* bar. The way to show it:

- **Worked examples in the prompt** (done in `resume_staged.py`: good/bad pairs, each checked against `grounded()` by a test). Small models copy examples far better than they follow rules.
- **An eval set** (`backend/eval/cases/`): real masters and real postings, with consent and contacts removed. Every prompt change gets run on it before shipping. Aim for 15–20 cases, half pt-BR.
- **The users' own edits.** Every time a user rewrites an AI bullet in the editor, that's a labelled before/after pair. Log the pair (with consent, under the logs rules: no content in `logs`, so its own opt-in table) and add the best ones to the examples.
- Public resume datasets are mostly scraped and mixed quality. They're useful for picking a few good examples, not as a source of truth.

## Order of work

1. **Eval first** (done on this branch: `eval_tailor.py`, 4 synthetic cases). Add real cases, and run `single` against `staged` on Haiku, then the same cases on a bigger model once, to tell a model problem from a data problem.
2. **Interview with gap detection** (1, 2): about a week. Biggest effect on output quality.
3. **Strength score** (3): 1–2 days, and it reuses the gap checks.
4. **Edit pairs** (5): after the above, once there are users.

## Decisions that are yours

- `facts` column (proposed) or more `raw_text` (it already exists, but it's one text capped at 5000 and gets overwritten).
- Whether the interview can block a first tailoring ("answer 2 questions first") or only suggest. Proposed: only suggest.
- Opt-in for keeping before/after edit pairs.
