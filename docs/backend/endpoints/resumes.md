# Resumes

Tables: `resume_documents`, one row per resume, and `resumes`, one per **version**. The current version is the highest `version`. `content` and the template are never changed after insert: every change inserts a new row.

## Resume object

```json
{
  "public_id": "R7tYu1Io9Pa0",
  "version": 3,
  "title": "Acme backend application",
  "template": "classic-ats",
  "job_posting_id": "Pq8sN2xTb4Ze",
  "content": { "...": "ResumeContent, below" },
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

- `template` is the template's `slug`; `job_posting_id` is the posting's `public_id` (null for a generic resume, or when the posting was deleted).
- `created_at` is when **this version** was made.

`ResumeContent` is the complete snapshot, validated by a Pydantic schema in the backend:

```json
{
  "profile": {
    "name": "Raul Kolaric",
    "profession": "Backend Developer",
    "summary": "Tailored summary",
    "email": "raul@example.com",
    "phone": "+55 11 99999-0000",
    "address": "São Paulo, BR",
    "links": [{ "label": "GitHub", "url": "https://github.com/raulkolaric" }]
  },
  "entries": [
    { "type": "professional", "title": "...", "organization": "...", "start": "2024-03", "end": null,
      "location": "...", "bullets": ["..."], "hard_skills": ["..."], "soft_skills": ["..."] }
  ],
  "skills": [{ "label": "Languages", "items": ["TypeScript", "Python"] }],
  "setup": { "font": "charter", "size": "11", "margin": null },
  "tex": null
}
```

- `skills` (optional, up to 8 groups of 1 to 20 items, each up to 40 characters): the Technical Skills section, one line per group (`Languages: TypeScript, Python`). Empty (the Master Resume, versions from before) lists every entry's `hard_skills` on one `Skills:` line. Soft skills are never listed on a resume: its bullets show them (`latex.skill_groups`, `model.ts` `skillGroups`).
- `setup` (optional): the font, type size and margins, where they differ from the template's (`null` is the template's own). Each is one of the fixed choices in [`frontend/resumes/setup.json`](../../../frontend/resumes/setup.json) (fonts `times`, `palatino`, `charter`, `modern`, `helvetica`; sizes `10`, `11`, `12`; margins `narrow`, `wide`), never free text into TeX; anything else is `422`. Renders apply it to the template the way the editor does (`latex.styled`, `tex.ts` `styled`).
- `language` (optional, a BCP 47 tag like `en`, `pt-BR`, `es`): the language the resume's text is written in, which the AI reports on create, `regenerate` and `changes` (a tag that isn't one is dropped, never a failure). Its headings, month names and "Present" print in it, from one table of 20 Latin-alphabet languages (`frontend/resumes/words.json`, copied to `backend/src/backend/words.json` for the API's image; `test_latex` checks they match): "Experiência", "Março 2025 – Atual", "Septiembre 2025 – Actualidad". A tag the table lacks finds its base language (`pt` → pt-BR's), else prints English. Null (versions from before) prints English. The Master Resume has no version, so the editor uses the account's `resume_language`, else its `language`.
- `tex` (optional, up to 100,000 characters): the whole document written by hand (an assistant over MCP, `edit_resume_latex`). When set, it's typeset instead of the template with the body, raw, in the sandbox ([security](../../security/README.md#1-latex-injection)). Changes that rewrite the content drop it, since it would no longer match: an AI rewrite (`regenerate`, `changes`) keeps `setup` and sets `tex` to null, and a template switch without `content` drops `tex` too. A client that saves `content` sends what it wants kept (the editor sends `setup` and no `tex`).
- Caps (`ResumeContent`); past them, `422`: `profile` like `PATCH /me` (`name` 1 to 100, `profession` 100, `summary` 2000, `email` 254, `phone` 30, `address` 200, up to 10 `links`), up to 50 `entries`, each with the [experience caps](experiences.md#experience-object) and a `type`.

`VersionSummary` (history list, no `content`): `{ "version", "template", "created_at" }`.

Every write takes the user's row lock (as `/experiences` does), so two saves can't race for the same version number. The lock is never held while the AI works: Regenerate and Changes answer `409` `version_conflict` when a newer version was saved meanwhile.

## How versions grow

Each operation below adds one commit-like row; nothing is rewritten.

```mermaid
gitGraph
  commit id: "v1 POST /resumes (AI)"
  commit id: "v2 edit bullets"
  commit id: "v3 switch template"
  commit id: "v4 regenerate (AI)"
  commit id: "v5 restore v2" type: HIGHLIGHT
```

`v5` is a copy of `v2`'s `content` and template; `v3` and `v4` stay in the history.

### GET /resumes

| Param | In | Rules |
|-------|----|-------|
| `job_posting_id` | query | optional, only resumes tailored to this posting |

- `200` `[Resume]` without `content`: the latest row per `public_id`, newest `updated_at` first. An unknown `job_posting_id` gives `[]`.

### POST /resumes

Generates version 1 with the AI from the current Master Resume (synchronous).

| Body field | Type | Rules |
|------------|------|-------|
| `title` | string | required, 1 to 200 |
| `template` | string | required, existing template slug |
| `job_posting_id` | string \| null | optional; when set, the AI tailors to it (keywords, summary, entry choice) |
| `experience_ids` | string[] | optional, restrict to these experiences; default: the AI picks from all |
| `language` | `en` \| `pt-BR` | optional; default: the job's language, else the Master Resume's |

The Master Resume is put in that language first ([master-texts](master-texts.md)): the user's own words, else the saved translation, else a `translate` call whose result is kept. Tailoring then works inside one language, so its grounding below still holds. If any part can't be translated faithfully, the resume is written in the language the user wrote in, never in a mix.

Flow: load user + live experiences (+ job posting) → AI call → copy the facts → validate as `ResumeContent` → insert `version = 1`.

The AI call (`resume_tailor.py`) follows the [security doc, 2](../../security/README.md#2-prompt-injection):

- The model gets the entries' `data` with their `public_id`s, the user's `profession` and `summary`, and the posting's title, company and description, each inside its own delimiter (`<master_resume>`, `<profile>`, `<job_posting>`). It never sees contacts.
- It returns only `{summary, headline, entries: [{experience_id, bullets, hard_skills}], skills: [{label, items}]}`: which entries, in which order, with rewritten bullets and, per entry, which of its own hard skills to show first (anything not in the entry's list is ignored), and the Technical Skills groups. A group keeps only items some Master entry lists in its `hard_skills`, spelled as the Master does, each once; an empty group is dropped. The model never sees soft skills. The schema lists the offered ids as an enum and has no length caps (Gemini refused nested ones, and Claude's strict mode ignores them), so they are applied to the output instead: `ai.fit` cuts what is past them.
- The prompt is written to the standard of a hand-tailored developer CV: one-line bullets (verb, what, the entry's tools, then its scale or result), no filler words, 3 to 5 bullets for the most relevant role and fewer for the rest, and skills grouped by category (`Languages`, `Frameworks & Web`, `Databases`…), tools only.
- With a posting, `headline` replaces `profession` on this resume when its names come from the user's data or the job title and it claims no seniority (`senior`, `lead`, …) the data doesn't. Everything else is copied from the database: the profile (`name`, `profession` otherwise, `email`, `phone`, `address`, `links`) from `users`, and each entry's `title`, `organization`, dates, `location` and soft skills from `experiences.data`. An entry the model returns no bullets (or no known skills) for keeps the master's.
- Grounding (`grounded` in `resume_tailor.py`): a bullet is dropped when it has a number, a capitalised or symbol-bearing name (`Django`, `AWS`, `Next.js`) or a claim word (`led`, `expert`, `scalable`, …) that its own master entry doesn't; a summary sentence, when the whole Master Resume and profile don't. So a tool from the posting, the change request or another entry can't land on a bullet.
- No summary on the Master Resume (`users.summary` empty) means no summary on the resume: the model's is discarded.
- With a posting, at most a third of the entries may be left out: past that, the skipped ones come back after the chosen ones, in Master Resume order, with their master bullets (the model cuts far more than asked). A change request may cut freely.
- URLs, emails and phone numbers in model text that aren't in the user's own data are removed; the `ai_calls` row flags it as `contacts_removed`.

- `201` Resume. Logs `resume.version_created` (`{"version": n}`, never content); the `ai_calls` row (`tailor`) points to the version.
- `404` `template_not_found`, `job_posting_not_found`, or `experience_not_found` (an id that isn't one of the user's live entries). All checked before the AI, so they spend no call.
- `400` `no_experiences`: the user has no live entries.
- `422` validation. `429`: [AI limits](README.md#ai-calls-and-their-limits).
- `502` `tailor_failed`: the AI failed, returned invalid JSON, an id it wasn't offered or the same id twice (bullets past their caps are cut instead, `ai.fit`). Nothing is saved; the failed call still counts toward the limit.

### GET /resumes/{public_id}

- `200` Resume, current version, with `content`. `404` `resume_not_found`: unknown or not yours (every `{public_id}` route answers the same).

### PATCH /resumes/{public_id}

Rename only. Updates `title` on **every** version row; no new version.

| Body field | Type | Rules |
|------------|------|-------|
| `title` | string | required, 1 to 200 |

- `200` Resume (current version; its `updated_at` moves). `404`, `422`.

### DELETE /resumes/{public_id}

- `204`. The resume, its versions, PDFs and chat are gone from every other route (`404`), and it can come back for 30 days. Then the daily [cleanup](../../database/README.md#cleanup) deletes it all, PDFs included. A job posting that recorded one of its versions as sent keeps the application, with `sent_resume` null meanwhile.
- `404`, also for one already deleted.

### GET /resumes/deleted

- `200` The resumes deleted in the last 30 days, last deleted first: `GET /resumes`' items plus `deleted_at`.

### POST /resumes/{public_id}/undelete

No body. Brings it back as it was: versions, chat, renders, and `sent_resume` on its job.

- `200` Resume (current version).
- `404`: not deleted, erased already, or someone else's.

## Versions

### POST /resumes/{public_id}/duplicate

A new resume (its own `public_id`, version 1) with the current version's content, template and job, titled "Copy of …". No AI call. `201` `Resume`; `404` for someone else's or an unknown resume.

### GET /resumes/{public_id}/versions

- `200` `[VersionSummary]`, newest first. `404`.

### POST /resumes/{public_id}/versions

Saves a user edit and/or a template switch as a new version. No AI call.

| Body field | Type | Rules |
|------------|------|-------|
| `base_version` | int | required, the version the client edited from |
| `content` | ResumeContent | optional, default: copy the current one |
| `template` | string | optional slug, default: keep the current one |

At least one of `content` / `template` must be sent. A `template` switch without `content` drops the current version's hand-written `tex` (it was written for the old template); `setup` stays.

- `201` Resume (`version = current + 1`, `title` and `job_posting_id` copied). Logs `resume.version_created`.
- `409` `version_conflict`: `base_version` is no longer the current version (someone saved in between, e.g. another tab). The client reloads instead of overwriting.
- `404` `resume_not_found` or `template_not_found`. `400` `nothing_to_save`: neither field sent. `422` invalid `content`.

### GET /resumes/{public_id}/versions/{n}

| Param | In | Rules |
|-------|----|-------|
| `n` | path | int ≥ 1 |

- `200` Resume at version `n`, with `content`. `404`. `422` for `n` below 1.

### POST /resumes/{public_id}/versions/{n}/restore

Copies version `n`'s `content` and template into a new version. No body.

- `201` Resume (new current version). `404`.

### POST /resumes/{public_id}/regenerate

Runs the AI again from the **current** Master Resume and the linked job posting (if it still exists), with the current template.

| Body field | Type | Rules |
|------------|------|-------|
| `experience_ids` | string[] | optional, same as on create |

- `201` Resume (new version). Logs `resume.version_created`; the `ai_calls` row is a `tailor`.
- `404` `resume_not_found` or `experience_not_found`. `400` `no_experiences`. `422`, `409` `version_conflict` (saved meanwhile), `429` (as on create), `502` `tailor_failed` (nothing saved). The same AI call and rules as create.

### POST /resumes/{public_id}/changes

A change asked for in words, like "make the summary shorter" or "lead with the Python project": one AI call on the **current** version, saved as a new one. The extension's chat and the editor's use it.

| Body field | Type | Rules |
|------------|------|-------|
| `message` | string | required, 1 to 500 |

The same call and rules as create (`resume_tailor.py`, [security doc, 2](../../security/README.md#2-prompt-injection)), plus two delimited inputs: `<current_resume>` (the current summary and entries, each entry with its experience's `public_id` when its title, organization and start match one) and `<change_request>` (the message). The model keeps what the request doesn't touch and may add an entry only from the Master Resume. The facts are copied from the database again, so an edit the user made by hand to an entry's title, organization or dates goes back to the Master Resume's. The message is the user's wish, never a source of facts.

- `201` Resume plus `reply`: the model's one line for the chat ("Shortened your summary to two lines."), with new links, emails and phone numbers removed like the rest. The message and the reply join the resume's chat ([`chat.md`](chat.md), `GET /chat?resume_id=`) in the same commit. Logs `resume.version_created`, never the message; the `ai_calls` row is a `change`.
- When the answer changes nothing (a request it can't do, like putting Education above Experience, since sections always print in the same order, or one already done), no version is saved: the response is the current version with the `reply` saying why, and the message and reply join the chat on that version. Only the `ai_calls` row is written.
- `404` `resume_not_found`. `400` `no_experiences`. `422` validation. `409` `version_conflict` (saved meanwhile), `429` (as on create). `502` `tailor_failed` (nothing saved).

### POST /resumes/{public_id}/translate

The current version in the other language, saved as a new one: the same entries, order, numbers and tools. Lines that are the Master Resume's own use its saved words in that language; the rest are translated in one AI call (`translate`), under the guard in [master-texts](master-texts.md#the-guard). `regenerate` and `changes` stay in the language the resume is in.

| Body field | Type | Rules |
|------------|------|-------|
| `language` | `en` \| `pt-BR` | required |

- `201` Resume (new version). Logs `resume.version_created`.
- `400` `same_language`. `404` `resume_not_found`. `409` `version_conflict` (saved meanwhile). `422`, `429` (as on create). `502` `translate_failed`: the AI failed, or a line came back with a number or a tool changed. Nothing is saved.

Every route answers `401` `invalid_token` without a valid access token.
