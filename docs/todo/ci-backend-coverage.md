# Backend tests run in CI, but nobody sees what they cover

> Kind: `ci`. Found: 2026-12-13 in a review of testing and CI, on `ops/worker-health-and-pull-deploy`.
> Blocks: nothing; it's how we'd notice an untested route before it ships.

## What the code does

`.github/workflows/backend.yml` runs `uv run pytest` (268 tests in `backend/tests/`, against a Postgres service) and only reports pass or fail. `backend/pyproject.toml` has no `pytest-cov`, so no line or branch numbers are measured anywhere, locally or in CI.

## What the docs say

[`docs/backend/rules.md`](../backend/rules.md): a route PR is done when the code, its tests, its endpoint doc and its Postman request agree. Nothing on coverage.

## Proposed change

1. Add `pytest-cov` as a dev dependency and run `uv run pytest --cov=backend --cov-branch --cov-report=term-missing:skip-covered --cov-report=xml` in CI.
2. Publish the number where reviewers see it: the job summary (`$GITHUB_STEP_SUMMARY`) is enough and needs no outside service. A PR comment or Codecov can come later.
3. Start with **no** failing threshold. Measure first, then set `--cov-fail-under` a few points below the current number so it only stops regressions.
4. Look first at what matters most: `routers/auth.py` (OAuth callback, refresh reuse, password reset), `routers/live.py`, `dispatcher.py` and the AI paths in `ai.py`, where a failed model call must return `502` and save nothing.
5. Document the command and the threshold in `docs/backend/rules.md`.

## Options

A) Coverage in the job summary only (cheapest). B) Also comment the diff's coverage on each PR (`diff-cover`), which says what the change left untested, not just the total.
