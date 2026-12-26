# End-to-end tests

Playwright Test against the built site (`next build && next start`), the real API (and its dispatcher) and Postgres. Only the outside services are faked: the AI and the LaTeX worker by [`fake-upstream.py`](fake-upstream.py), and Resend by leaving `RESEND_API_KEY` empty, so the API logs the reset link to `.e2e/api.log`, where `helpers.ts` reads it. CI runs them in the **End-to-end** jobs of `.github/workflows/frontend.yml` (six shards and `plans`, one browser on each runner, each uploading its `playwright-report-<shard>`, green or not) on any change under `frontend/` or `backend/`. A test that fails and then passes is a flake: the run lists it under "flaky", and its trace is in that report. Find what it raced with; a longer timeout or another retry only hides it.

## Run them

```bash
docker compose up -d --wait                                                   # Postgres, from the repo root
docker compose exec db psql -U rayume -c "create database rayume_e2e"     # once
npx playwright install chromium                                               # once
npm run e2e                                    # builds the site, starts everything, runs every spec
npx playwright test editor --project desktop   # one file
npx playwright show-report                      # after a failure: traces with DOM, network and console
```

`playwright.config.ts` starts three servers on ports next to the dev ones, so `npm run dev` and the API on `:8000` keep running: the fake on `:8200`, the API on `:8100` (migrated and seeded first) and the site on `:3100`. Every API setting is set there, so your `backend/.env` (real keys, R2) never reaches a test. Locally, a server already on its port is reused: stop the `:3100` one after changing frontend code, or it serves the old build. To run two checkouts at once, give one `E2E_SHIFT=10` (added to every port) and its own `E2E_DATABASE_URL`.

`E2E_CHROMIUM=/path/to/chrome` runs another Chromium than the one Playwright downloads, for this suite and the extension's: a cloud container has its own, at `/opt/pw-browsers/chromium`.

To look at pages instead of testing them, name them in `LOOK` (add `LOOK_SIGNED_IN=1` for the app's): `look.ts` saves each at 390 and 1440 px, in English and pt-BR, to `.e2e/look/`, and fails on a page error, a failed request or sideways scroll.

```bash
LOOK="/ /pricing" npx playwright test -c playwright.look.config.ts
```

## Writing a spec

- One file per flow, named `<flow>.e2e.ts` (Vitest owns `*.test.ts`). `phone.e2e.ts` runs on a phone viewport, the rest on desktop Chrome.
- Each test signs up its own user (`newUser`, `signUp`, `onboard` in `helpers.ts`), so specs run in parallel on one database and never depend on each other.
- Open pages with `open(page, path)`: it waits for the page's first calls, since a click before hydration is lost.
- Select by role and accessible name, as a screen reader would. A selector that needs a class or test id usually means a missing label.
- A new AI call needs a canned answer in `fake-upstream.py`; until then it answers 500, so the test fails instead of passing on nonsense. A prompt holding `[slow]` (in a job description, say) is answered after 3 s, to look at a step halfway.
- The servers are in `stack.ts`, which `extension/playwright.config.ts` starts too ([extension end-to-end tests](../../docs/extension/README.md#ci-and-release)): a change there runs both suites.
- **A PR that changes a flow updates its spec.**

## What's covered

| Spec | Flow |
|------|------|
| `auth` | Sign-up, a reload on the refresh cookie, sign-out, sign-in; a wrong password is refused |
| `header` | On a reload the public header shows a signed-in visitor their place, never the sign-in links, from the first paint; signed out, or once the session has ended, it shows the links |
| `passkeys` | Offered after signing in and created with a virtual fingerprint reader; signs in alone; refused when the person isn't recognised or it was removed; "Not now" isn't asked again, but removing a passkey brings the offer back; the login page's "Last used" tag; both languages |
| `two-step` | Turned on in Settings with the password (never before the email is confirmed), a password sign-in then asks for the emailed code, in both languages; a wrong code is refused, the right one goes on to the page asked for |
| `password-reset` | The emailed link sets a new password; the old one stops working; a spent link fails |
| `onboarding` | A CV (pasted, picked, or pasted as a copied file), GitHub projects or no CV at all → the resume, at 390 and 1440 px: taps for dates and what you did, going back, a line said out loud, a file as an answer, an answer that fails and goes in on the second try, the templates by keyboard, a reload that doesn't import twice, an empty CV → a saved resume, downloadable as a PDF |
| `editor` | An edit saves a new version and gets a live preview; Code mode shows it; it survives a reload, in advanced mode. The simple editor reaches the form and the versions from its menu, and Compare shows an edit against the master. A chat message makes a new version through the AI (`/changes`) and keeps the exchange; a `502` says nothing changed |
| `jobs` | Save a job (keywords), tailor a resume to it, mark it applied; the version sent stays on the job after the resume is edited or deleted; a deleted resume comes back from Undo and from Recently deleted |
| `calendar` | Add an interview to a job, open it from the month, download the resume that was sent and its .ics, take the offer to move the job; the private address works until it's turned off; the same from the job on a phone, in Portuguese; the interview sheet is made from a job, quotes the user's lines and survives a reload |
| `mcp` | The views Claude and ChatGPT draw ([`mcp.md`](../../docs/backend/mcp.md#views)), in a chat of our own (`chat.ts`) that sandboxes them as an app does: a resume's changes, undo, looks and versions; the job search, news and undo; a phone, in Portuguese; axe on both, light and dark. News an app recorded shows on the job's page and can be taken back there; Connected apps notices a new connection by itself |
| `home` | What you tell Rayume becomes a line on the resume, with Undo; a CV sent to the chat adds its entries; links are read step by step, GitHub's become projects, and images and PDFs go with a message; a past chat is named, found by what was said in it, opens where it was left, and can be deleted |
| `privacy` | Someone else's resume URL is a 404 and shows none of their data |
| `language` | A Portuguese browser gets pt-BR at the same address; a Brazilian IP with an English browser is offered pt-BR and the choice sticks (or stays English); `?lang=` picks and sticks; an account made in pt-BR is in Portuguese, wins over a stale cookie and switches from Settings → Languages → Display language; `/en/x` and `/pt-br/x` redirect to `/x?lang=`, hreflang is sent |
| `settings` | Change password in Settings needs the current one (a wrong one is an error on its field) and signing in takes the new one; Delete account waits for the username, and signing in brings the account back; each Account and data row opens its own page |
| `plans` | Without Stripe's keys nothing is on sale or limited. The rest only with `E2E_PLANS=1`, which puts Plus and Pro on sale against a fake Stripe: Free runs out, leaving Stripe charges nothing, Plus starts when the signed webhook arrives; the limit says when it starts again |
| `templates` | The gallery lists only templates Rayume fills, and the others' own pages still open; each card and the viewer show the user's resume, typeset four at a time, kept for the next visit, typeset again when the resume or the template changes, and erased with the session |
| `phone` | No sideways scroll on the public pages; the landing hero fits the first screen |
| `skip` | Tab, then Enter, passes the menu and lands in the content: every layout with a menu, in both languages |
| `zoom` | At 200% and 400% zoom, in both languages, nothing scrolls sideways and no text is cut off, the onboarding, menu, search and job dialogs included |
| `a11y` | axe (WCAG 2.1 A and AA) on the public and signed-in pages |

OAuth sign-in stays manual: it needs the real providers.
