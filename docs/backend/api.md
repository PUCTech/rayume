# API rules

> Status: **current**. What holds for every route, and the behaviour you can't see from one route's code. Each route's fields and errors are in its code (`backend/src/backend/routers/`, `schemas.py`) and drawn at `http://localhost:8000/docs`; a working request for each is in `postman/`. AI apps: [`mcp.md`](mcp.md).

## Every route

- JSON with `snake_case` fields. Times are ISO 8601 in UTC.
- **Ids:** only `public_id`, `username` and a template's `slug` leave the API, never a `uuid`.
- **Someone else's resource is a `404`**, never a `403`, so ids can't be probed. Every query filters by the token's user.
- `PATCH` is partial: a field left out stays, `null` clears it.
- Lists aren't paginated.
- Errors are `{"detail": "<code>"}`, or FastAPI's list of fields for `422`.

| Status | When |
|---|---|
| 400 | Well formed but not allowed |
| 401 | No valid access token, a failed sign-in, or a bad refresh cookie |
| 403 | `code_needed`: the password was right, and two-step sign-in wants the emailed code. `password_needed` or `sign_in_again`: adding a passkey needs a recent sign-in |
| 404 | Doesn't exist, or isn't yours |
| 409 | Taken (email, username), changed since you read it, or the account keeps no more (`too_many_…`, `caps.py`) |
| 413 | A body over 1 MB, an upload or a live preview too large |
| 422 | Fails validation, or LaTeX that doesn't compile (`latex_error`) |
| 429 | A limit, with `Retry-After` |
| 500 | Our bug (`internal_error`), never a listed answer |
| 502 | The AI or the compile sandbox failed. Nothing is saved |
| 503 | Something isn't configured (a sign-in provider, the sandbox) |

## AI calls

Every call goes through `ai_call` (`ai_calls.py`), which writes one row: purpose, tokens, cost, result. Never content.

- **Hold no database connection while the model works.** Read, check the limits, commit, call the model, then take the lock and **read again** before writing. What changed meanwhile wins, with a `409`.
- **Limits:** one call at a time per user, 10 a minute, `AI_CALLS_PER_DAY` per user and `AI_CALLS_PER_DAY_TOTAL` for everyone. Failed calls count.
- The fit score, the extension's previews, the skill check, the links and searches read for the home chat (`POST /chat/pages`, `/chat/search`) and the FAQ have their own limits instead.
- **`POST /job-postings/fit` and `/skills`** read a job that isn't saved and store nothing about it. They're apart because `/fit` runs on every LinkedIn job someone opens, and `/skills` costs more: call it only when the person has the extension open on that job. A saved job already has both (`keywords`, `fit.met`).
- **A month's tailored resumes and chat messages** are limited only while the [plans](#plans) are on sale: `429 plan_limit` and `429 chat_limit`, with `Retry-After` until the next month.
- **The home chat searches in steps.** `POST /chat` answers with `search`, the page shows it and runs it (`POST /chat/search`), then sends the message again with what it found. At most two a message, so the model never holds the user's data and a search tool in the same call.

## Plans

Plus and Pro are on sale, and Free has its limits, only when both `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are set. Without them `POST /checkouts` and the webhook answer `503`, and nothing is limited. Prices and limits are `PLANS` in `billing.py`; a test compares them with the pricing page's.

- **One payment, never renewed.** The browser sends a plan and 1 to 6 months, and the server sets the price. A paid month is 31 days.
- **Only a signed Stripe webhook gives or takes a plan.** The page Stripe sends people back to just reads the payment. Events come twice, late and in any order, so each only moves a payment to a status it can still reach. An amount that isn't ours gives nothing, and is logged as `payment.mismatch`.
- **The currency follows the region,** with prices set by hand, never converted: reais in Brazil, euros in Europe (and Cyprus, which Vercel puts in Asia), US dollars anywhere else or when it isn't known. The site reads Vercel's country and continent headers (`pricing/region.ts`) and sends the currency it showed, so what's shown is what's charged.
- **A running plan keeps its currency:** more months, and a Pro bought with its credit, are paid in the one it was paid in, wherever the person is (`currency` in `GET /me/plan`). Once it has run out, the region decides again.
- **The plan isn't stored:** it's worked out from the payments with status `paid`. More months add to what's left, and cost what they would have if bought together with the ones since the plan last ran out (`periods[].months`). Pro runs before Plus.
- **Moving up to Pro** starts at once, and the whole days left of Plus come off its price, at what was paid for them (`credit`, down to a price of 1 in its currency; Plus worth more than that waits for Pro to end). If that Plus is gone by the time the plan is worked out, because it was refunded or paid for another Pro, the Pro is shorter by its share.
- **A full refund** counts as if the payment never happened; a partial one changes nothing. **A dispute** takes the plan away when the bank takes the money, and gives it back if the bank returns it.
- **What counts:** a resume Rayume's AI finished, new or regenerated (`purpose` `tailor`), from the site or the extension. Not a failed one, a change asked for in the chat, a translation, interview prep, or anything the user's own AI writes over MCP. Deleting a resume gives nothing back. In the home chat, one message answered (`purpose` `chat`): the calls that only ask for a search (`chat_search`), the searches and the links don't count.
- **The month** is the calendar month in São Paulo, whatever the plan: 10 used on Free leaves 90 after buying Plus.

## Reminders

- **The bell is worked out in the browser** from `GET /calendar` and the jobs, for every plan: an interview tomorrow, any other date today, and the jobs in `follow_ups`. Nothing is stored but `preferences.bell_seen_at`.
- **Emails are for Plus and Pro**, to a confirmed address, while `preferences.reminder_emails` is on. The dispatcher sends them (`reminders.py`) between 9:00 and noon in São Paulo, because the API may be asleep. At most one a day, and only when something is due. Quiet jobs wait for Monday or Thursday, and each is named once.
- **Unsubscribing needs no sign-in:** `POST /reminders/unsubscribe/{token}`, from the page the email links to or the mail app's own button (RFC 8058). A `GET` would let a link scanner do it.

## Sign-in

- **Access token:** a JWT of about 15 minutes, kept in memory only. It carries its session (`sid`) and dies with it.
- **Refresh cookie:** `<session id>.<secret>`, `HttpOnly`, `Path=/auth`. Each refresh changes the secret. The previous one still works, because its answer may have been lost; an older one looks stolen and ends the session.
- **One refresh at a time per browser:** `frontend/lib/auth.ts` queues tabs behind a Web Lock. The extension can't share that lock, which is the other reason the previous secret works.
- **The site and the API must be on the same site** (`rayume.com`, `api.rayume.com`), or the `SameSite=Lax` cookie is never sent.
- **LinkedIn gets no PKCE.** Its web flow answers `401 invalid_client` when PKCE fields are added. GitHub and Google keep it; `state` protects all three.
- **A provider's email that already has an account** never signs in to it silently. The user signs in the old way and links the provider.
- **Two-step sign-in** is off until turned on in Settings (`PUT /auth/two-step`). While it's on, `POST /auth/login` answers a right password with `403 code_needed` and emails a code; the same body with `code` signs in. Only a password sign-in asks: a provider has its own second step, and a password reset already went through the inbox.
- **Passkeys** (`/auth/passkeys`) are a pair of calls each way: `options` gives what the browser signs, and its answer goes back as `JSON.stringify(credential)`. After any other sign-in, the site goes by `/passkey`, which offers one.
- An unconfirmed email blocks nothing but turning two-step sign-in on.
- Deleting an account disables it, and signing in within 30 days brings it back. Then it's erased.

## Resumes

- **Every change is a new version.** Restoring copies an old version to the top. Saving takes the version you started from, and answers `409 version_conflict` if there's a newer one.
- **Tailoring** (`resume_tailor.py`) lets the model choose and order entries and rewrite their lines, and nothing else. `grounded()` drops a line with a number, name or claim its own entry doesn't have. For a job it takes three steps: one call plans (entries, bullets by number, skills, summary), one small call per entry words its bullets without seeing the posting (`rewrite.py`), and a last one checks each rewrite. A failed or refused rewrite keeps the user's line. They share one `ai_calls` row.
- **Bold** in a tailored bullet is the plan's choice, kept by `bolded()` only on a number or a tool the bullet says word for word. A bullet the user marked up stays as it is.
- **A summary is the person's choice:** an import keeps one only when the CV has the paragraph, and an empty one in the profile means resumes without it.
- **What a tailoring did** is kept in the version's content: `rewrites` (the new line, or the lines a long one became, the user's own lines it replaced, the job's need it answers, and in `implied` what it names that the person never wrote) and `left_out`. They never print. A translation empties both. A client that saves a version sends them back.
- **Language:** the job's, else the Master Resume's. The Master Resume is put in that language first (`translate.py`), and tailoring then works in one language. If the translation loses a number or a tool, the original language is used.
- **A change asked for in words** copies the facts from the database again, so a title or date edited by hand on that resume goes back to the Master Resume's.
- Changing template drops hand-written LaTeX, and keeps the font, size and margins.
- Sections always print in the same order.
