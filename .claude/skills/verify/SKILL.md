---
name: verify
description: Check a change to Rayume by running it - the API's tests, the site and the extension in a real browser, and trying to break it. Use before calling any change to backend/, frontend/ or extension/ done, but not for docs alone.
---

Run what the change touches, then use the change itself as a person would. Tests passing is not enough for anything someone sees.

## Set up, once per machine

```bash
pg_isready -q -h localhost || service postgresql start   # cloud container with its own Postgres: skip the Docker lines and make the role and databases yourself:
# su postgres -c "psql -c \"create role rayume superuser login password 'rayume'\" -c 'create database rayume_e2e owner rayume' -c 'create database rayume_test owner rayume'"
docker info >/dev/null 2>&1 || (nohup dockerd >/tmp/dockerd.log 2>&1 &)   # cloud container only: Docker isn't started
timeout 30 sh -c 'until docker info >/dev/null 2>&1; do sleep 1; done'
docker compose up -d --wait
docker compose exec -T db psql -U rayume -c "create database rayume_e2e"
docker compose exec -T db psql -U rayume -c "create database rayume_test"
(cd backend && uv sync) & (cd frontend && npm ci) & (cd extension && npm ci) & wait
```

In a cloud container, also `export E2E_CHROMIUM=/opt/pw-browsers/chromium` before any browser command, and never run `playwright install` there. Without it every browser test fails with "Executable doesn't exist".

Never stop the dev servers on `:3000` and `:8000`. The browser tests use their own ports, database, and fakes for the AI, LaTeX and Stripe, so they need no keys.

## Backend

Needs a migrated database, or hundreds of tests fail with `relation "users" does not exist`.

```bash
cd backend
export DATABASE_URL=postgresql+psycopg://rayume:rayume@localhost:5432/rayume_test
export JWT_SECRET=local-only-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx FILE_URL_SECRET=local-only-yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
uv run alembic upgrade head && uv run pytest -q
```

## Site

1. In `frontend/`: `npm run lint`, `npm test`, then the specs of the flow you changed: `npx playwright test jobs --project desktop --trace off`. Run them all (`npm run e2e -- --trace off`, about 5 minutes) when the change is shared: auth, layout, `components/site`, `lib/`, an API contract.
2. Look at every page you changed. This saves it at 390 and 1440 px, in English and pt-BR, to `frontend/.e2e/look/`. Open the images and read them; a pass only means no error, failed request or sideways scroll.

   ```bash
   LOOK="/ /pricing" npx playwright test -c playwright.look.config.ts
   LOOK="/home /jobs" LOOK_SIGNED_IN=1 npx playwright test -c playwright.look.config.ts
   ```

   A signed-in look is a new account just out of onboarding, with one experience and no jobs. For any other state (a saved job, an error, a dialog), write the steps in the flow's spec, which the PR needs anyway.

   PDFs are one fake sample. For the real LaTeX, add `E2E_RENDER_WORKER_URL=https://latex.rayume.com` to a look (never to the whole suite: it is the production worker). It works where the environment holds that host's network secret.
3. Billing (`plans`) is skipped unless it runs alone with `E2E_PLANS=1 npx playwright test plans --project desktop --trace off`.

A server already on `:3100` is reused with its old build: after a frontend change, make sure none is left from an earlier run.

## Extension

In `extension/`: `npm test`, then `npm run e2e -- --trace off`. To see it, `npm run look`: every screen, signed out to applied, in `.look/all-en.png` and `.look/all-pt-br.png`. A new screen gets its line in `e2e/look.ts`. Never plain `npm run build` to check something: it is the release build and overwrites `dist/` with production URLs. Live LinkedIn is only checked by `npm run e2e:live`, which needs a person's machine.

## Try to break it

Pick what fits the change: empty, huge and pasted input; accents, emoji and LaTeX characters (`& % $ # _ { } \`); the same click twice; a reload or Back halfway; a `[slow]` AI answer; the AI failing; someone else's id (must be a `404`); signed out; a phone; the keyboard alone; pt-BR.

Fix what you find and run it again. A bug found this way gets a test.

## Report

Say what you ran, what it showed, and what you did not check. If something didn't start, give the error. Show the pt-BR screenshots of what changed. In a cloud session Raul may be on a phone: send the pictures themselves, not their paths.
