# A relative RENDER_STORAGE_DIR resolves from the working directory, not from backend/

> Kind: `contradiction`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: nothing; bites anyone who runs the API or dispatcher from another folder.

## What the code does

`backend/src/backend/config.py:47`: `render_storage_dir: Path`; `storage.py` resolves it as given, so a relative value depends on where the process starts.

## What the docs say

`backend/.env.example` says relative paths "resolve from backend/" (and sets `RENDER_STORAGE_DIR=storage`). [`configuration.md`](../backend/architecture/configuration.md) now states the real behaviour.

## Proposed change

Anchor relative values to `backend/` in `Settings` (a validator joining them onto `Path(__file__).parents[2]`), then put the `.env.example` wording back in `configuration.md`. Or change `.env.example` to an absolute example and say so.
