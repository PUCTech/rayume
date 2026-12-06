# Session 2026-12-04-2139

> Branch: `docs/job-postings-postman` (PR [#53](https://github.com/PUCTech/rayume/pull/53)) · Commits: `2595df8`..`cd83bb9` · Author: raulkolaric

## Summary

Checked Thierry's PR #52 (job-postings CRUD with Gemini keyword extraction), which was then merged. Follow-up PR #53 reworks the `Job postings/` Postman folder in the house style: a demo sign-in, real saved examples, and a real posting in Create. It also fills the gaps in the endpoint docs and seeds demo jobs, so every request works on a fresh environment. Gemini now works locally with a real key.

## Done

- **PR #52 check** (no comments, as asked): all 224 tests passed on local Postgres with rate limits on, CI was green, and the code matched [`job-postings.md`](../../backend/endpoints/job-postings.md). Merged by Raul.
- **Postman** ([`Job postings/`](../../../postman/collections/Rayume API/Job postings)):
  - The folder signs in as the demo user, like `Renders/`. `jobPostingPublicId` defaults to `demojob00001` in [`local.environment.yaml`](../../../postman/environments/local.environment.yaml), and Delete points it back there.
  - Every request has a description. Tests check the 12-char `public_id`, the keyword caps, that no internal ids leak, the newest-first order, and that Get returns the requested job.
  - Create sends a real internship posting (Amazon SDE intern, LinkedIn page text stripped, `url` null).
  - 13 saved examples captured from the local API: 201, 401, 404, 422, 429 with `Retry-After`, 502, 204. The 201 holds Gemini's real keywords for that posting.
- **Seed** ([`seed.py`](../../../backend/src/backend/seed.py)): the demo user gets three made-up jobs, `demojob00001` to `demojob00003`, with hand-written keywords and no AI call. A deleted one comes back on the next run.
- **Docs:** [`job-postings.md`](../../backend/endpoints/job-postings.md) gained the error codes (`job_posting_not_found`, `rate_limited`, `keyword_extraction_failed`), the shared AI quota of 10 calls per minute, contact filtering on keywords, the PATCH rules and the seeded jobs. Also updated: "Built so far" in [`endpoints/README.md`](../../backend/endpoints/README.md), [`rules.md`](../../backend/rules.md) (folders that sign in as the demo user), [`architecture/README.md`](../../backend/architecture/README.md) and [`backend/README.md`](../../../backend/README.md).
- **Checks:** the Job postings folder passes 14/14 with the Postman CLI against the live API and real Gemini. Get alone on a fresh environment returns the seeded job. `pytest`: 202 passed (auth tests excluded, see Problems).
- **Outside the repo:** `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` set in the local `backend/.env`. Colima and the compose DB started.

## Decisions

| Decision | Why |
|----------|-----|
| The folder signs in as the demo user instead of a throwaway account | Seeded jobs belong to the demo user, so Get, Update and Delete work before Create runs, like `demoresume001` for Renders. A throwaway account (the first version) couldn't see them. |
| Seeded keywords written by hand | Seeding needs no API key and stays the same on every run. |
| Delete resets `jobPostingPublicId` to `demojob00001`, not `''` | Get and Update keep working after a full run. |
| Examples captured from the real API, not written by hand | They can't drift from what the code returns. The 201 and 429 came from a stubbed copy on `:8001` (no key at the time, rate limits on), the 502 from the real server without a key. |
| Create's body is a real posting with the page text and prep links stripped | It tests extraction on realistic input. The links would only be filtered out of the keywords anyway. |
| `url` null in Create | A posting pasted from LinkedIn is the documented null-`url` case. |

## Problems found

- A full collection run hit 401 on every job request: `Users > Delete me` clears the token just before this folder runs. Fixed by the folder's own sign-in.
- The first pass at Postman missed saved examples ("placeholders") entirely. The `Rayume API` collection had none, only the generated `FastAPI` one did.
- `gemini-2.5-flash`, the default in [`config.py`](../../../backend/src/backend/config.py) and [`.env.example`](../../../backend/.env.example), returns 404 for new API keys ("no longer available to new users"). Locally it's overridden with `gemini-3.5-flash-lite`.
- 11 auth tests fail with 429 on the shared dev DB once the 5-signups-per-hour limit is used up by earlier runs. This also happens on `main`, so it's an environment issue, not a bug.
- `alembic upgrade head` fails locally with "relation templates already exists": the local DB was made with `create_all` before migrations.
- The Postman CLI shows the folder's `pm.sendRequest` sign-in as "errored / could not read response data" even when it worked.

## Open

- **Gemini default model:** change `gemini_model` in [`config.py`](../../../backend/src/backend/config.py) and `.env.example` to `gemini-3.5-flash-lite`, or everyone with a new key gets 502s.
- [`docs/PROJECT.md`](../../PROJECT.md) "Built, backend" still doesn't list job postings. Thierry's #52 missed it.
- The other Postman folders (Auth, Users, Renders, Templates) have no saved examples yet. The same capture approach works.
- `postman/documents/Local Docs.md` (untracked) doesn't mention the Job postings folder or `GEMINI_API_KEY`.
- Local DB: stamp or reset it so `alembic upgrade head` works (see [`backend/README.md`](../../../backend/README.md)).
- Saved examples weren't checked in the Postman app itself; the CLI ignores them.
- PR #53 is waiting for review.
