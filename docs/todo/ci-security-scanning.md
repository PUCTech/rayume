# No automated dependency, secret or code scanning

> Kind: `ci`. Found: 2026-12-13 in a review of testing and CI, on `ops/worker-health-and-pull-deploy`.
> Blocks: nothing; matters more once real users' resumes and OAuth tokens are in the database.

## What the code does

There is no `.github/dependabot.yml`, no CodeQL or other scanning workflow and no secret scanning step. Dependencies are pinned by lockfile (`backend/uv.lock`, `frontend/package-lock.json`, `extension/package-lock.json`) and only change when someone updates them by hand. The LaTeX worker pins its base image by digest and its actions by SHA, but not its Debian packages (`render-worker.md`). The backend and frontend workflows use actions by tag (`actions/checkout@v5`), not by SHA.

## What the docs say

[`docs/security/README.md`](../security/README.md): review checklists for render-worker and AI-call PRs. Nothing on dependencies or scanning.

## Proposed change

1. **Dependabot** (`.github/dependabot.yml`): weekly updates for `uv` (`/backend`), `npm` (`/frontend`, `/extension`), `docker` (`/latex-worker`, `/backend`) and `github-actions`. Group minor and patch bumps so it's one PR per ecosystem a week.
2. **Dependabot security alerts and secret scanning with push protection**, both on in the repo settings (free for public repos; needs an org admin). Push protection matters here: `backend/.env.prod` and `backend/.env.production` sit untracked in working copies.
3. **CodeQL** for Python and JavaScript/TypeScript on PRs and weekly, with the default query suite.
4. **Audit in CI:** `uv run pip-audit` (or `uvx pip-audit` against the lock) in `backend.yml`, `npm audit --omit=dev --audit-level=high` in `frontend.yml` and `extension.yml`. Fail on high and critical only, so noise doesn't train people to ignore it.
5. **Image scanning:** Trivy on the worker and backend images in their publish jobs, failing on fixable critical CVEs.
6. Pin the remaining actions by SHA, as `latex-worker.yml` does (Dependabot keeps SHA pins updated).
7. Add a "Dependencies and scanning" section to `docs/security/README.md`: what runs, who triages alerts and how fast.
