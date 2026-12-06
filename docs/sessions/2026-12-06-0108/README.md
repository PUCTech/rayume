# Session 2026-12-06-0108

> Branch: `docs/job-postings-postman` · Commits: `030dfca`..`3c7ce61` · Author: raulkolaric

## Summary

Picked up from the [last session](../2026-12-05-2356/README.md) with the Supabase MCP signed in, rebuilt the shared database from the Alembic baseline, then worked through the database and security to-dos: job applications on `job_postings`, the editor-to-experiences mapping, length caps, the render queue bypass and the client IP behind the proxy. The rest of the session set up production: `rayume.com` on Vercel, `api.rayume.com` on Render, and the GitHub and Google OAuth apps.

## Done

- **Supabase MCP** pinned to the `rayume` project (`nhlcnfvrckryqrvjeyrf`) in [`.mcp.json`](../../../.mcp.json), and committed.
- **Shared database rebuilt:** all 8 tables and 4 enums dropped and recreated from `66768360a179`, with `alembic_version` stamped, in one transaction. The 6 seeded templates were copied aside and restored. `resume_renders` now has `template_id`, which closes the 2026-12-02 open item. RLS was turned back on for every table afterwards (see Problems).
- **Job applications** ([`job-postings.md`](../../backend/endpoints/job-postings.md), [`database/README.md`](../../database/README.md#job_postings)): `job_postings.applied_on date` and `sent_resume_id` (FK to the exact resume version, `on delete set null`, indexed), with a check that a sent resume needs an applied day. Migration [`f619866839ff`](../../../backend/migrations/versions/2026_12_06_0308-f619866839ff_job_applications.py). `PATCH` takes `applied_on` and `sent_resume: {public_id, version?}`; responses and list items carry `applied_on` and `sent_resume`. Errors: `404 resume_not_found`, `422 applied_on_out_of_range`, `422 not_applied`, all checked before the Gemini call. 9 tests, Postman examples updated plus a real "Marked applied" one. Tracking applications joined the MVP list in [`PROJECT.md`](../../PROJECT.md) and `CLAUDE.md`.
- **Master editor → experiences** mapping table in [`experiences.md`](../../backend/endpoints/experiences.md#from-the-master-editors-demo-state): every `Doc` field maps to an existing place, so `ExperienceData` needs no new field. New to-do [`missing-schema-resume-setup`](../../todo/missing-schema-resume-setup.md) for the toolbar's font, size and margins.
- **`picture_url`** keeps whichever picture comes first ([`database/README.md`](../../database/README.md), [`users.md`](../../backend/endpoints/users.md)). The code already did this; renders only use uploads.
- **Length caps** on `ExperienceData` ([`schemas.py`](../../../backend/src/backend/schemas.py), [`test_schemas.py`](../../../backend/tests/test_schemas.py)): title 200, organization 200, location 100, up to 8 bullets of 300, up to 30 hard and soft skills of 40.
- **Render queue bypass fixed** ([`renders.py`](../../../backend/src/backend/routers/renders.py)): re-queuing a failed render now counts against `RENDER_QUEUE_LIMIT_PER_USER`. The test fails without the fix.
- **Client IP behind the proxy** ([`dependencies.py`](../../../backend/src/backend/dependencies.py) `client_ip`, [`configuration.md`](../../backend/architecture/configuration.md)): new `CLIENT_IP_HEADER` setting, `CF-Connecting-IP` on Render, empty locally. `X-Forwarded-For` is never read; a non-IP value falls back to the connection. 7 tests.
- **`GET /`** redirects to `/docs` ([`main.py`](../../../backend/src/backend/main.py)), with a Postman `API root` request and a route table row.
- **Frontend:** the share banner and the metadata fallback say `rayume.com` ([`banner.tsx`](../../../frontend/app/banner.tsx), [`layout.tsx`](../../../frontend/app/layout.tsx)).
- **To-dos resolved and deleted:** `scope-application-tracking`, `missing-schema-job-applications`, `missing-schema-master-editor-fields`, `contradiction-picture-url-provider-avatar`, `security-experience-length-caps`, `security-render-queue-limit-requeue`, `security-proxy-client-ip`.
- **Outside the repo:**
  - Vercel: `rayume.com` was already on the project; added `www.rayume.com` as a 308 redirect to it.
  - Render (`rayume-api`): set `API_PUBLIC_URL`, `FRONTEND_URL`, `CORS_ORIGINS` (JSON list), both OAuth redirect URIs on `api.rayume.com`, and `CLIENT_IP_HEADER=CF-Connecting-IP`, all without deploying. Raul added the custom domain, the secrets and `DATABASE_URL`; `https://api.rayume.com/health` answers `200`.
  - Cloudflare: Raul added the Vercel and Render records. The GitHub and Google OAuth apps were created from the values given here; Google's branding check asked for domain ownership, to be proven through Search Console.
  - A 500×500 logo PNG rendered from `MARK_D` with `next/og`, saved to the Desktop (not in the repo).

## Decisions

| Decision | Why |
|----------|-----|
| Rebuild Supabase from the migration instead of `ALTER TABLE` + `stamp head` | Every table but `templates` was empty, and a rebuild guarantees the schema matches the migration exactly. Applied through the MCP from `alembic upgrade head --sql`, because there's no Supabase URL in the local `.env`. |
| `applied_on` is a `date`, not `applied_at timestamptz` | The UI picks a day and never shows a time, and a date avoids converting the user's time zone. The convention's "every timestamp is timestamptz" covers audit columns. |
| A day of slack each way on `applied_on` | The user's calendar day can differ from UTC's, so a strict check would reject valid days at the edges. |
| `sent_resume` as one nested object in and out | It mirrors the response shape. The to-do's flat `sent_resume_id` plus version would have needed two coupled fields. |
| Validate application fields before the AI call | A `404` or `422` should never spend a Gemini call or leave a half-applied change. |
| Local DB stamped to the baseline rather than reset | Resetting would have wiped Raul's local data. Autogenerate showed no drift beyond the new columns. |
| Applications migration not applied to Supabase | The backend README says one person applies each migration there after it's merged. |
| Caps beyond the 8 bullets Raul approved | The security doc wants every field capped, so the to-do's proposed numbers went in with them. |
| `CLIENT_IP_HEADER` instead of uvicorn's `--forwarded-allow-ips` | Render doesn't publish its internal proxy ranges. Its Cloudflare edge overwrites `CF-Connecting-IP`, so the header can't be forged on Render. |
| API on `api.rayume.com`, not `rayume-api.onrender.com` | The refresh cookie is `SameSite=Lax`. From `rayume.com` to `onrender.com` it would never be sent, and everyone would be signed out after 15 minutes. |
| Turn Cloudflare's proxy off (grey) on `@`, `www` and `api` | Vercel and Render issue their own certificates, which can fail to renew behind it. Render's edge is already Cloudflare, so the extra proxy adds nothing. |

## Problems found

- `templates` held 6 rows that the planner's estimate showed as 0. Real counts were checked before dropping anything, and the rows were preserved.
- The rebuilt tables came up with RLS off, which would have exposed `users` and `refresh_tokens` through Supabase's REST API with the public key. It was turned back on right away. **Every future migration that creates a table must enable RLS on Supabase.**
- `CORS_ORIGINS` was first saved on Render as a plain URL, which would have crashed `Settings` at startup. Fixed to `["https://rayume.com"]` and checked.
- I said the to-do index was out of sync; it wasn't. I had only read its first 60 lines.
- I gave Supabase's old Connect panel steps; the panel has been redesigned (Direct → Connection string).
- The Render MCP can't add custom domains, and there's no Cloudflare or Google Cloud connector, so those steps were done by hand.
- `test_auth`'s two rate-limit tests fail locally because `backend/.env` has `RATE_LIMITS_ENABLED=false`. They fail without this session's changes too.
- `rayume.com` and `api.rayume.com` were proxied through Cloudflare (orange) instead of DNS only.

## Open

- **Apply `f619866839ff` to Supabase** once this PR is merged (`uv run alembic upgrade head` with the Supabase `DATABASE_URL`, by one person). Until then, deploying this code breaks every job-postings route.
- **Render deploys `chore/compose-stack`**, which has none of this session's code: no client IP fix, no root redirect. Merge the Dockerfile into `main` and point Render at it, or keep that branch up to date. The Dockerfile runs no migrations.
- **Check the client IP live:** after a deploy with this code, one wrong-password login on `https://api.rayume.com/auth/login`, then confirm the `auth.login_failed` row in `logs` shows the real public IP.
- **Cloudflare:** switch `@`, `www` and `api` to DNS only, then check that they resolve straight to Vercel and Render.
- **Google branding:** verify `rayume.com` in Search Console (TXT record via Cloudflare), wait 24 h, then "I have fixed the issues". Sign-in works meanwhile.
- **`JWT_ISSUER` on Render** was already set; check its value isn't the old onrender address.
- **Frontend:** the editor has no bullet limit; it should enforce the new caps (8 × 300) when wired to `/experiences`. `/jobs` can now move to the API's `applied_on` and `sent_resume`.
- **Next on the plan:** `PATCH /me` behind Personal information, then `/experiences` (the caps and the mapping are ready) and `/resumes`.
- **Before sign-ups open:** [`security-oauth-rate-limits`](../../todo/security-oauth-rate-limits.md), now that `client_ip` exists.
