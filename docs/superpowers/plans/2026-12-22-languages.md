# Languages: one Master Resume, its words in English and Portuguese

> Built natively, task by task. Spec: [`../../proposals/languages-and-skills.md`](../../proposals/languages-and-skills.md) (option B), step 4 of [`schema-v2.md`](../../proposals/schema-v2.md).

**Goal:** a resume comes out whole in one language, the job's by default, and the user can switch it or correct the other language's words.

**Architecture:** facts stay in `experiences.data` and `users`; `master_texts` keeps the words of one entry (or the profile) in the other language, with a hash of the original it was made from. Translating is its own AI call (`translate.py`) with its own guard, before tailoring, which then runs inside one language with `grounded()` unchanged.

## Decided here, where the spec left it open or the code made it simpler

- **No `experiences.language` column.** `languages.language_of(text)` counts the small words of English and Portuguese (Spanish is counted too, only to be told apart) and answers `en`, `pt-BR` or nothing. It can't go stale when an entry is edited, and old rows need no script. Nothing found (a bare title): the Master's own language, `users.resume_language`, else `users.language`.
- **No `resume_documents.language`.** Each version's `content.language` already says it (#204), and a restore can change it.
- **`job_postings.language`** is a column (the description is long and deferred), set whenever the description is.
- **Two languages**, `en` and `pt-BR`. A posting in another language gets the resume in the Master's.
- **Never mixed.** If any entry can't be translated, the resume is written in the Master's language, and says so in `content.language`. The switch in the editor tries again.

## Guard (translate.py)

An entry passes when: the same number of bullets and skills, none empty; each text has the same numbers, however thousands are written (`3.000` is `3,000`, but `3.5` isn't `35`); a skill the translation kept as it is (a tool) is still in every text that had it; no new link, email or phone; no text over twice its length plus 40. One that fails is asked for once more, alone.

## Tasks

1. **Schema and `languages.py`:** `MasterText`, `JobPosting.language`, migration (RLS on), tests of `language_of`.
2. **`translate.py`:** the call, the guard, `master_in(db, user, experiences, language)`. Tests: numbers, tools, counts, contacts, one bad entry asked again, cached, stale, edited never overwritten.
3. **Routes:** `GET`, `POST /master-texts/{language}`, `PUT /master-texts/{language}/profile` and `/experiences/{public_id}`; `language` on `POST /resumes`; `POST /resumes/{public_id}/translate`. Someone else's entry is 404. The home chat writes its line in the Master's language.
4. **Site:** a language switch in the editor and in Settings → Experience, en and pt-BR, phone and desktop; the translations in Download your data.
5. **Docs, Postman, eval:** `languages_eval.py`, run by hand, one invented student and one job in both languages.

## Review focus

- The original edited after its translation: used again only once translated anew, or, when the user corrected it, kept and marked.
- Two tabs translating at once: one row per entry and language, no 500.
- An entry deleted while the AI works: nothing saved for it.
- A posting that mixes the two languages, or is only a list of tools.
- A Master already in two languages: each entry is translated only when it isn't in the target.
