# Experiences

Table: `experiences`. The Master Resume entries. Always the live, editable state; history lives in resume snapshots.

## Experience object

```json
{
  "public_id": "k3Jd9Qp0Lm2a",
  "type": "professional",
  "raw_text": "Worked at Acme on the payments API, cut latency by half...",
  "data": {
    "title": "Backend Developer",
    "organization": "Acme",
    "start": "2024-03",
    "end": null,
    "location": "São Paulo, BR",
    "bullets": ["Cut payments API p95 latency by 50% by ..."],
    "hard_skills": ["Python", "PostgreSQL"],
    "soft_skills": ["Cross-team communication"]
  },
  "position": 0,
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

- `type`: `professional | education | project | certification | volunteering`.
- `data` follows the backend's Pydantic schema. `start` / `end` are `YYYY-MM`, or `YYYY` when only the year is known (a CV's "2022 – 2026"; the resume prints the year alone); `end: null` means current. Templates render from `data`, never `raw_text`.
- Caps on `data` (`ExperienceData`), the same for the AI's output, a `PATCH` and resume snapshots; past them, `422`: `title` 1 to 200 characters, `organization` up to 200, `location` up to 100, up to 8 `bullets` of 1 to 300 characters (inline `<b>`, `<i>`, `<u>` tags count), up to 30 `hard_skills` and 30 `soft_skills` of 1 to 40 characters. The refine call's JSON schema reuses these limits.

```mermaid
flowchart LR
  raw[/raw_text typed by user/] --> ai{{AI refine + extract}}
  ai -->|structured output| data[(data jsonb)]
  data -->|user tweaks| patch[PATCH data]
  patch --> data
  data -->|copied at generation| snap[(resumes.content snapshot)]
  raw -.->|POST /refine| ai
```

## From the master editor's edits

The editor at `/resumes/[id]` keeps its edits as a `Doc` (`frontend/app/[lang]/resumes/tex.ts`), laid over the LaTeX body written from the content it opened (`frontend/app/[lang]/resumes/model.ts`). `fold` reads them back into `ResumeContent`, and on the Master Resume `saveMaster` (`frontend/app/[lang]/resumes/store.ts`) writes them as below, no new `ExperienceData` field needed:

| `Doc` field | Goes to |
|-------------|---------|
| `jobs` | An experience of type `professional`. Same fields as `ExperienceData` already (`start`/`end` `YYYY-MM` or `YYYY`, `end` null while current). |
| `projects` (`title`, `stack`, `bullets`) | An experience of type `project`: `title`, `bullets`, and `stack` split on commas into `hard_skills`. `organization` null. |
| `lines` in Education (`Degree`, `School`, `Dates`) | Type `education`: `title`, `organization`, and the dates as `start`/`end`. The form has to ask for months with the same pills as jobs, since `YearMonth` needs one. |
| `lines` in Certifications (`Name`, `Issuer`, `Year`) | Type `certification`: `title`, `organization`, the month issued in `start`, `end` null (still valid) or the month it expires. Same month pills. |
| `lines` in Technical Skills (`Label`, `Skills`) | No experience. The skills section is built from every entry's `hard_skills`, and grouping them under labels is the map-to-templates AI call's job. The user's own labels aren't kept. |
| `bullets`, `added`, `runs` | Edits to an entry become a `PATCH` of its `data` (`bullets`, `title`, `organization`...). Bold, italic and underline stay inline as `<b>`, `<i>`, `<u>`, which `tex_text` in both escapers already accepts. Runs in the header (name, email, phone) go to `PATCH /me`. |
| `order`, `hidden`, `dropped` | `PUT /experiences/order` and `DELETE`. In the master there's no hiding: taking an entry off deletes it. A resume leaves entries out of its own snapshot instead. |
| `links`, `newLinks`, `unlinked` | `users.links` (`Link`: the underlined text as `label`, at most 40 characters, and its `url`), through `PATCH /me`. |
| `setup` (font, size, margins) | Not an experience. It belongs to a resume, and `ResumeContent` has no place for it yet: [`todo/missing-schema-resume-setup.md`](../../todo/missing-schema-resume-setup.md). |

### GET /experiences

| Param | In | Rules |
|-------|----|-------|
| `type` | query | optional, filter by one type |

- `200` `[Experience]` ordered by `position`. `422` unknown `type`.

### POST /experiences

Creates an entry, either from the fields the user filled in (`data`, saved as is, **no AI call**) or from what they typed (`raw_text`, which the AI structures first, synchronously). The settings page fills in the fields, so adding an entry there spends no tokens.

| Body field | Type | Rules |
|------------|------|-------|
| `type` | string | required, one of the enum |
| `data` | object | the entry's fields, validated against the schema (caps above). With it, no AI call and no quota |
| `raw_text` | string | 1 to 5000 chars. Without `data`, the AI turns it into `data`. With `data`, it's only kept for a later `/refine` |

At least one of `data` and `raw_text` is required. Without `raw_text` the entry keeps `""` (the column is not null) until a `PATCH` gives it some.

- `201` Experience. `position` = end of the list. Logs `ai.call` only when the AI ran.
- `422` validation, including neither `data` nor `raw_text` (`data_or_raw_text_required`). `429` `rate_limited` (AI only): 10 AI calls a minute per user, shared with `/refine` and `/job-postings`. Also `429` `rate_limited` at once, before any check, while another AI call of the same user is still running (one AI call in flight per user).
- `502` `refine_failed`: the AI failed or returned invalid data; nothing is saved, the client can retry. Output past a length cap is cut to it, and a date in another form is read into one (`ai.year_month`: a blank or "Present" is a current role, `2026-09-01`, `09/2026`, "September 2026" and "set. 2026" are `2026-09`); only one that can't be read clears both dates of its entry (`ai.fit`), so one long bullet or a stray date format no longer fails the whole call. When the model leaves an entry's start out, it is read from the entry's own lines (`ai.fill_dates`): their one range ("September 2026 – Present", "02/2003 to 07/2005", "since March 2024"), else the one date in their first line ("B.Sc., 1985" is 1985 – 1985), else an end the model gave alone (a degree's "Dec. 2013" is one date, not "– Dec 2013").
- URLs, emails and phone numbers the model writes that aren't in `raw_text` are removed (security doc, 2.2). Free text needs a narrower match than keywords, so `Node.js/Express`, `2019-2023` and `R$ 1.500.000` survive: a link needs a scheme or `www.`, a phone a leading `+`, an `(area code)` or 10+ digits. A bare `evil.com` or a local 8-9 digit number gets through; the `ai.call` log flags it as `contacts_removed`.

### POST /experiences/import

Turns a whole CV into entries with one AI call (synchronous), for onboarding's "Bring your current CV". The browser reads a PDF to text itself ([pdf.js](https://mozilla.github.io/pdf.js/), max 5 MB and 5 pages); files never reach the API.

| Body field | Type | Rules |
|------------|------|-------|
| `text` | string | required, 1 to 20,000 chars |

The call (`experience_import.py`) follows the [security doc, 2](../../security/README.md#2-prompt-injection), with the CV treated like `raw_text`: the user's own text, so its facts may become entries.

- The CV goes inside `<cv>…</cv>` and the instructions say it's data. The model returns `{profile, entries}`: up to 30 entries, each an `ExperienceData` plus its `type` and `source` (the CV's own lines for it, saved as the entry's `raw_text` so `/refine` works on it later). Nested caps are applied by Pydantic, as in tailoring.
- URLs, emails and phone numbers in entries that aren't in the CV are removed, as on create.
- Body `{"text", "language"?}`: `language` (a BCP 47 tag, else `422`) writes the entries, profession and summary in it, translating the CV faithfully (names, employers, numbers, dates and skills as written); absent, they stay in the CV's language.
- The model also names the CV's language (`language`, a BCP 47 tag), saved as `resume_language` the same way: only when empty, and only when entries were found. A tag that isn't one is left out.
- `profile` fills only the user's **empty** fields: `profession`, `summary`, `address` (contacts stripped the same way), `phone` (kept only when the CV has it verbatim) and `links` (kept only when the CV has the link; a PDF's text often drops the scheme, so they're saved as `https://`). Email never changes.
- `201` `{"experiences": [Experience], "profile": ["phone", ...]}`: the new entries in order, `position` after the existing ones, and the profile fields it filled. An empty `experiences` means the model found nothing to import; nothing is saved then.
- Logs `ai.call` (with `contacts_removed`) and `experience.imported` (`{"count", "profile"}`, field names only, never content).
- `422` validation. `429` `rate_limited`, shared with the other AI routes, and while another AI call of the same user is running. `502` `import_failed`: the AI failed or returned invalid data (an unknown `type`, an empty title); nothing is saved, the failed call still counts toward the limit. Output past a length cap is cut to it, and a date in another form is read into one (`ai.year_month`: a blank or "Present" is a current role, `2026-09-01`, `09/2026`, "September 2026" and "set. 2026" are `2026-09`); only one that can't be read clears both dates of its entry (`ai.fit`), so one long bullet or a stray date format no longer fails the whole call. When the model leaves an entry's start out, it is read from the entry's own lines (`ai.fill_dates`): their one range ("September 2026 – Present", "02/2003 to 07/2005", "since March 2024"), else the one date in their first line ("B.Sc., 1985" is 1985 – 1985), else an end the model gave alone (a degree's "Dec. 2013" is one date, not "– Dec 2013"). A phone listing several numbers keeps the first. About 1 reply in 8 comes back collapsed (no entries, or one for a CV of many jobs) on every provider; a reply with fewer entries than half the CV's date ranges is read once more and the fuller kept, both counting toward `tokens`. An untitled entry is dropped rather than failing the whole CV.
- Each call adds entries: importing the same CV twice duplicates them. The onboarding page remembers what it imported so a retry doesn't.

### GET /experiences/{public_id}

- `200` Experience. `404` `experience_not_found`: unknown or not yours (every `{public_id}` route answers the same).

### PATCH /experiences/{public_id}

Manual edit. Does **not** call the AI; use `/refine` for that.

| Body field | Type | Rules |
|------------|------|-------|
| `type` | string | optional |
| `raw_text` | string | optional, 1 to 5000 |
| `data` | object | optional, full replacement, validated against the schema |

- `200` Experience. Logs `experience.updated` with the names of the changed fields, never their content. An empty body changes nothing and logs nothing.
- `404`, `422` (also for `null` in any field).

### POST /experiences/{public_id}/refine

Re-runs the AI on the current `raw_text` and replaces `data`. No body.

- `200` Experience. Logs `ai.call` and `experience.updated`.
- `404` (checked before the AI, so it spends no call), `422` `nothing_to_refine` when `raw_text` is empty (an entry filled in by hand; also spends no call), `429` `rate_limited` (quota, or another AI call of the same user still running), `502` `refine_failed` (on failure `data` is unchanged).

### DELETE /experiences/{public_id}

- `204`. Soft delete: sets `deleted_at` (see the [database doc](../../database/README.md#experiences)); from then on every route answers `404` for it and it's left out of `GET /experiences` and `PUT /experiences/order`. Logs `experience.deleted`. Saved resume versions keep their copy. The remaining `position`s are not renumbered (gaps are fine, order is still correct).
- `404`, also for an entry already deleted.

### PUT /experiences/order

Sets the whole order at once (drag and drop).

| Body field | Type | Rules |
|------------|------|-------|
| `ids` | string[] | required, every `public_id` of the user's experiences, each once, in the new order |

- `200` `[Experience]` in the new order; `position` = index in `ids`.
- `400` `invalid_order`: `ids` is not exactly the user's set (missing, extra, duplicate or foreign ids). Nothing changes.

Every route answers `401` `invalid_token` without a valid access token.
