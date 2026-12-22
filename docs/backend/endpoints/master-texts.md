# Master texts

> Status: **current**. Table: [`master_texts`](../../database/README.md#master_texts). Code: [`routers/master_texts.py`](../../../backend/src/backend/routers/master_texts.py), [`translate.py`](../../../backend/src/backend/translate.py), [`languages.py`](../../../backend/src/backend/languages.py).

One Master Resume, its words in English and Portuguese. The user writes each entry in one language; the other is an AI translation, made when it's first needed (a resume for a job in that language, or Settings → Experience) and kept. The user can correct it, and the AI never overwrites a correction.

`{language}` is `en` or `pt-BR` (anything else: `422`).

## Master texts object

Every route answers with it:

```json
{
  "language": "pt-BR",
  "written_in": "en",
  "profile": { "original": false, "edited": false, "stale": false,
               "data": { "profession": "Engenheiro de software", "summary": "Estudante que cria aplicações web." } },
  "experiences": [
    { "experience_id": "V1StGXR8_Z5j", "original": false, "edited": true, "stale": false,
      "data": { "title": "Estagiário de engenharia de software", "location": "Remoto",
                "bullets": ["Criei um painel interno em React usado por 40 pessoas"],
                "hard_skills": ["React"], "soft_skills": ["Trabalho em equipe"] } }
  ]
}
```

- `written_in`: the language most of the Master Resume is in.
- `original`: the user wrote it in this language. Change it with `PATCH /experiences/{id}` or `PATCH /me`.
- `data`: null when it isn't translated yet, its original changed since, or the translation was refused.
- `edited`: the user corrected it. `stale`: the original changed after that; the correction is still used.
- Employers, dates and links aren't here: they're the same in both.

### GET /master-texts/{language}

- `200`. No AI.

### POST /master-texts/{language}

Translates what has no words in this language yet: one AI call, none when nothing is missing. A long Master Resume is sent in parts of 12,000 characters.

| Body field | Type | Rules |
|------------|------|-------|
| `redo` | string | optional: an `experience_id` or `profile`, translated again over the user's correction |

- `200`. A text whose translation was refused has `data` null.
- `404` `experience_not_found`. `429` ([AI limits](README.md#ai-calls-and-their-limits)). `502` `translate_failed`: nothing is saved.

### PUT /master-texts/{language}/profile

Body: `{profession, summary}`, both nullable. `200`, or `409` `original_language`.

### PUT /master-texts/{language}/experiences/{public_id}

Body: the entry's whole `data` as above. `200`, `404` `experience_not_found`, or `409` `original_language`.

## The guard

A translation is used only if it keeps the facts. For each text, the numbers must be the same (3,000 and 3.000 are; 3.5 and 35 aren't), and so must the tools and the number of bullets. One that fails is asked for once more, then left untranslated. Links, emails and phone numbers the original doesn't have are refused. What the guard can't see is a claim made stronger ("helped" to "led"): only the prompt asks for that, so the user can read and correct every line.
