# Contributing to Rayume

Bug reports, ideas and pull requests are welcome, in English or Portuguese. Everyone here follows the [code of conduct](CODE_OF_CONDUCT.md).

## Where to go

| You have | Go to |
|---|---|
| A bug or an idea | [A new issue](https://github.com/PUCTech/rayume/issues/new/choose) |
| A security problem | [A private report](SECURITY.md), never a public issue |
| A problem with your account or a payment | [support@rayume.com](mailto:support@rayume.com) |

Issues are public: leave out your resume, email and anything else personal.

## Before you write code

- **A small fix** (a bug, a typo, a translation) can go straight to a pull request.
- **Anything bigger** starts as an issue, so you don't spend a weekend on something we can't merge. Work follows the [roadmap](docs/roadmap.md), and [`direction.md`](docs/direction.md) says what Rayume won't do.

## Making the change

1. Fork the repository and follow the [quick start](README.md#quick-start).
2. Read the rules in [`CLAUDE.md`](CLAUDE.md). They apply to people as much as to AI, and its first table says which doc covers the part you're changing.
3. Run the checks for the folders you touched:

   | Folder | Checks |
   |---|---|
   | `backend/` | `uv run alembic upgrade head`, then `uv run pytest -q` |
   | `frontend/` | `npm run lint`, `npm test`, `npm run e2e` |
   | `extension/` | `npm run build`, `npm test`, `npm run e2e` |

4. Open a pull request to `main`. Keep it to one change, and add screenshots if it changes what people see.

AI tools are fine. You answer for what they write: read it, run it, and be able to explain it.

## Your contribution and its license

Rayume has no open-source license yet. You can read the code here and fork it on GitHub to contribute, but that gives no right to reuse it elsewhere.

You keep the copyright to what you contribute. By opening a pull request you confirm that it's yours to give, and you let Rayume use, change, distribute and license it as part of the product, including in its paid plans and under a license chosen later.
