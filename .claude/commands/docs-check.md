---
description: Check that the docs still say what the code does, and fix what doesn't
argument-hint: "[git range] (default: this branch since origin/main, plus uncommitted changes)"
---

Read the diff of the range (`$ARGUMENTS`, else `git diff origin/main...HEAD` and `git diff HEAD`). Use the map in `CLAUDE.md` to pick the docs it touches.

- A doc that is now wrong: fix it, in as few words as possible. Delete what the code already shows.
- Code that breaks a rule in `docs/`: report it with `path:line` and the rule. Don't change the doc to match.
- A product decision that isn't in `docs/direction.md`: ask before writing one.
- Something real that won't be fixed now: propose a GitHub issue. Don't add a file.

Don't describe what a page looks like or does, and don't write history. Git and the code have both.
