# GitHub Actions pinned by tag, and the extension release job installs packages with write access

> Kind: `ci`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

`.github/workflows/*.yml`: `actions/checkout@v5`, `actions/setup-node@v5` and `astral-sh/setup-uv@v6` are pinned by tag. `setup-uv` also runs in the deploy job (`backend.yml:147`), which holds `PRODUCTION_DATABASE_URL`. `extension.yml:69-104`: the release job has `contents: write` while it runs `npm ci`, so a compromised dependency's install script could push to the repo.

## What the docs say

Nothing.

## Proposed change

Pin every action to a commit SHA (with the tag in a comment) and let Dependabot bump them. Split the release: build the zip in a read-only job, upload it as an artifact, and create the release in a job with `contents: write` that runs no `npm`.
