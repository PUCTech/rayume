# Skills

> Status: **current**. Tables: [`user_skills`, `job_skills`](../../database/README.md#user_skills). Code: [`routers/skills.py`](../../../backend/src/backend/routers/skills.py), [`skills.py`](../../../backend/src/backend/skills.py).

What the user's jobs ask for, each skill once, whatever each posting calls it. They're made when a job is saved ([job-postings](job-postings.md#post-job-postings)). The home page's chat asks "What have you done with …?" about the missing ones.

## Skill object

```json
{
  "public_id": "Sk7tYu1Io9Pa",
  "names": { "en": "Testing", "pt-BR": "Testes de software" },
  "kind": "practice",
  "status": "missing",
  "stale": false,
  "hidden": false,
  "jobs": 3
}
```

- `kind`: `tool` (a language, framework or product), `practice` (code review, CI/CD), `field` (a degree), `language` (spoken) or `trait` (teamwork). The chat asks about tools and practices only.
- `status`: whether the Master Resume shows it, by meaning (`shown`, `missing`), or `unknown` when it was never checked.
- `stale`: never checked, or an experience was added, edited or deleted since.
- `hidden`: the user answered "Not yet".
- `jobs`: how many jobs of the current search ask for it (saved after `preferences.past_jobs_until`).

### GET /skills

- `200` `[Skill]`, the most wanted first. Skills only past or deleted jobs asked for are left out.

### POST /skills/check

No body. Asks the Decisions model about the skills the chat could bring up (tools and practices two or more jobs want, not hidden) that are `stale`, at most 60, then answers as `GET /skills`. The home page calls it once a visit, when something is stale.

- `200` `[Skill]`. With nothing to check, no experience to check against, or a check already running, it answers without calling the AI.
- `429` `rate_limited` past 100 checks in 24 hours, or `daily_limit` ([AI limits](README.md#ai-calls-and-their-limits)). A check doesn't take the user's AI turn, so it never blocks the chat.
- `502` `skills_check_failed`: nothing changes.

### PATCH /skills/{public_id}

| Body field | Type | Rules |
|------------|------|-------|
| `hidden` | boolean | required: `true` stops the chat asking about it, on every device; `false` brings it back |

- `200` the Skill. `404` `skill_not_found`: not the user's, or no job of the current search asks for it.

`401` `invalid_token` on all three.
