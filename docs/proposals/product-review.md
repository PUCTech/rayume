# Product review: the signed-in app, an MCP server, icons and the look

> Status: **proposal, waiting for approval** (2026-12-14). Built so far on this branch: the MCP server, both steps (part 2). Everything else waits for your yes. Each part ends with what it needs from you.
> Branch: `feat/product-review`. Screens were walked on the local stack as the seeded demo user, desktop (1440 px) and phone (390 px).

Four parts:

1. [What the signed-in app is missing](#1-what-the-signed-in-app-is-missing) next to a typical product's internal pages.
2. [An MCP server](#2-an-mcp-server-so-any-ai-can-use-rayume) so Claude, ChatGPT, Cursor or any other AI client can work with a user's Rayume.
3. [Icon libraries](#3-icon-libraries) to replace Lucide and the hand-drawn SVGs.
4. [UI references](#4-ui-references-26-products) from 26 products, each with its signed-in screen, why ours reads as boring, and a direction.

At the end: [the order I'd build it in](#5-order-of-work) and [the decisions that are yours](#6-what-needs-your-approval).

---

## 1. What the signed-in app is missing

What exists today: `/resumes` (jobs without a resume, then the resume grid), `/jobs` (activity, up next, three lanes), `/settings/experience`, `/settings/profile`, the editor, and an account menu with **Help and legal** and **Sign out**. Every gap below was checked in the code, not only on screen.

### Broken or misleading now (fix first)

| # | Gap | What a user sees today | What a typical product has | Size |
|---|-----|------------------------|----------------------------|------|
| 1 | **Resume cards show someone else** | Every card is the template's sample page ("Lucas Mendes"), so four resumes look identical and none looks like yours | Thumbnails of the real document (Notion, Google Docs, Figma, Pitch) | M: the `preview` render kind exists in the API; cards need it (already "Next" in `PROJECT.md`) |
| 2 | **Your public page doesn't exist** | Personal information says "Your public page will be at /u/demo-user", but there's no `/u/[username]` route | A public profile, or no promise of one | S: drop the line, or build the page on `GET /users/{username}` |
| 3 | **No 404 or error page** | No `not-found.tsx` or `error.tsx` anywhere: a bad link or a crash shows Next's default page | A branded 404 and a "something broke, try again" page | S |
| 4 | **No version history** | The API keeps every version (`/versions`, `/restore`) but the editor has no way to see or restore one; "this version stays in its history" points at nothing | A history panel with restore (Google Docs, Notion, Figma) | M |
| 5 | **No feedback after an action** | Saves and deletes say nothing unless they fail; only Mark as applied has Undo | A toast with Undo for every destructive or background action | S: one toast component, used everywhere |
| 6 | **Profile picture can't be set** | `PUT /me/picture` answers `501`; there's no upload anywhere | Avatar upload | M: needs storage (R2 is already there) |

### Account and settings (a typical product has all of these)

| # | Gap | Today | Size |
|---|-----|-------|------|
| 7 | **Change password** while signed in | Only "forgot password" by email | S, plus an API route |
| 8 | **Delete my account** | `DELETE /me` exists, no button | S |
| 9 | **Connected accounts** (GitHub, Google, LinkedIn) | `POST /auth/{provider}/link` exists, no settings page; linking only happens when sign-in collides | S |
| 10 | **Signed-in devices**, sign out everywhere | Refresh-token families exist; no list, no "sign out other devices" | M |
| 11 | **Export my data** | The privacy page promises a copy and an export on request; nothing self-serve | S: one JSON download from what the API already returns |
| 12 | **Connected apps and API access** | Built on this branch with part 2 (`/settings/apps`) | Done |
| 13 | **Language** | Stored, but there's no pt-BR copy, so the setting does nothing | L (all copy) |
| 14 | **Theme** | Dark mode exists behind a developer flag; no toggle | S once the flag is lifted |

### Getting around and getting help

| # | Gap | Today | Size |
|---|-----|-------|------|
| 15 | **Command menu (⌘K) and shortcuts** | None (the editor has ⌘J and undo shortcuts only) | M: jump to a resume or job, New resume, Save a job |
| 16 | **Help inside the app** | "Help and legal" goes to legal pages; no FAQ, no "report a problem", no "what's new" | S |
| 17 | **The extension** | Nothing in the app says it exists or how to install it | S: a card in Jobs and a menu item |
| 18 | **Limits you can see** | AI routes are rate-limited, and you only find out from a `429` | S: "3 tailorings left today" where it matters |

### Pages that could work harder

| # | Gap | Today | Size |
|---|-----|-------|------|
| 19 | **Phone home** | The phone `/resumes` opens on three tall job cards; your resumes start below the second screen | S: resumes first, jobs as one row |
| 20 | **Jobs on day one** | With no applications, "0 applications sent" and an empty 13-week grid take the top third | S: hide the activity until there's activity |
| 21 | **Duplicate a resume**, copy to start a new one | Only New resume (AI) and Delete | S |
| 22 | **Notes on a job** (who you talked to, the interview day) | Not stored | S, but check scope first: it's notebook data, not recruiting, so I think it's in scope |

Things a typical product has that we should **not** add (out of scope in `PROJECT.md`): plans and billing, job alerts, scoring a resume against a job, auto-apply.

**Needs from you:** which rows to do, and whether #2 means building the public page or removing the promise.

---

## 2. An MCP server, so any AI can use Rayume

**Both steps are built on this branch:** API tokens, the `/mcp` server with the 14 tools below (13 planned plus `get_job`), Settings → Connected apps, and Connect Rayume (OAuth with self-registration, the consent page at `/connect`). Docs: [`mcp.md`](../backend/endpoints/mcp.md). The client-document fetch below was **not** built: apps register themselves, so the API never fetches a client's URL.

### What it lets someone do

From Claude, ChatGPT, Cursor or any MCP client: "save this job and tailor my resume to it", "what did I send to Nubank?", "make the summary shorter on my Stripe resume", "give me the PDF". The AI calls Rayume's tools; the writing still goes through our own Gemini calls and guards, so a resume made from Claude is the same as one made on the site.

### Tools (v1)

Each tool calls the same code the matching route uses. Where that code sits inside a route handler today, it moves into a plain function that both call.

| Tool | Does | Same as | Scope |
|------|------|---------|-------|
| `get_profile` | Name, profession, contact, links | `GET /me` | `profile:read` |
| `update_profile` | Partial update | `PATCH /me` | `profile:write` |
| `list_experiences` | The Master Resume entries | `GET /experiences` | `profile:read` |
| `add_experience` | An entry from text the user wrote; the AI structures it | `POST /experiences` | `profile:write`, `ai` |
| `list_jobs` | Saved jobs with status | `GET /job-postings` | `jobs:read` |
| `save_job` | Title, company, description, optional URL; the AI pulls keywords | `POST /job-postings` | `jobs:write`, `ai` |
| `mark_applied` | Day and resume sent | `PATCH /job-postings/{id}` | `jobs:write` |
| `list_resumes` | Current versions | `GET /resumes` | `resumes:read` |
| `get_resume` | One resume's content | `GET /resumes/{id}` | `resumes:read` |
| `create_resume` | From the Master Resume, tailored when given a job | `POST /resumes` | `resumes:write`, `ai` |
| `change_resume` | A change asked for in words | `POST /resumes/{id}/changes` | `resumes:write`, `ai` |
| `get_resume_pdf` | Queues the render, waits up to ~30 s, returns the signed 5-minute URL | `/renders/pdf` | `resumes:read` |
| `list_templates` | The gallery | `GET /templates` | none |

No delete tools in v1: deleting stays on the site. Writing tools carry MCP's `destructiveHint`/`idempotentHint` annotations so clients ask before running them.

### How it runs

- **Where:** `https://api.rayume.com/mcp`, inside the API (no new service), mounted into FastAPI with the official Python SDK (`mcp`, its `MCPServer` with the streamable HTTP transport, stateless so Render can run more than one instance). The SDK's own docs warn that the host app must start the SDK's session manager in its lifespan; FastAPI's lifespan does that.
- **Why the SDK is allowed:** the rule against libraries covers auth. The SDK only speaks the protocol; the token check stays ours (we hand it our own verifier).

### Signing in: two steps

**Step 1, API tokens (ships first, works with Claude Code, Cursor and anything that takes a header).** Settings → Connected apps → Create token: pick the scopes, see it once, copy it. Stored like refresh tokens (SHA-256 only), with a name, scopes, last used, and Revoke. One new table, `api_tokens`.

**Step 2, "Connect Rayume" with OAuth (for Claude.ai, ChatGPT and other apps that connect by URL).** The MCP spec (2026-07-28) asks for:

- **Protected resource metadata** (RFC 9728) at `/.well-known/oauth-protected-resource`, pointing at our authorization server. The API itself is that server.
- **Authorization server metadata** (RFC 8414): an authorize endpoint (a consent page on `rayume.com`: "Claude wants to read your resumes and write new ones"), a token endpoint, OAuth 2.1 with PKCE (S256 only), and refresh tokens with the rotation and reuse detection we already have.
- **Tokens bound to us** (RFC 8707 resource indicators): every token's audience is `https://api.rayume.com/mcp`, checked on every call; no token passthrough.
- **How an app identifies itself:** the spec now prefers *Client ID Metadata Documents* (the app's `client_id` is an HTTPS URL to a JSON file we fetch) and keeps dynamic registration only for older clients. **Fetching a URL a client gives us clashes with our SSRF rule** ("no fetching of user URLs"). Proposal: fetch only `https` URLs, through a hardened fetcher (public IPs only after DNS resolution, no redirects, 5 KB cap, 3 s timeout, cached), with Claude's and ChatGPT's client documents pre-registered so they never need a fetch. This needs a security review before it ships.

New tables for step 2: `oauth_clients`, `oauth_codes` (hashed, 60 s, single use), and grants (which app has which scopes, shown and revocable in Connected apps).

### Safety

- **Prompt injection both ways:** job text arriving through `save_job` is as untrusted as the extension's. The same delimiters, caps and stripping of new URLs, emails and phones apply. Tool results that contain a job's description are marked as data for the calling model.
- **Rate limits:** the AI tools share the user's existing AI limits, so the site and the MCP draw from one budget.
- **Logs:** an `mcp.call` row (tool, user, client, status, time) with no content, like `ai.call`. Tokens never logged.
- **Scopes:** an app gets only what it was granted; `ai` is its own scope because it spends model calls.

### Docs and tests it brings

`docs/backend/endpoints/mcp.md` (new), the OAuth routes in `auth.md`, the new tables in `docs/database/README.md`, an MCP section in `docs/security/README.md`, the client setup in a short guide, pytest for every tool (ownership, 404 on others' data, scopes) and a test with the MCP Inspector. Postman can't speak MCP, so the OAuth routes get Postman requests and the tools get pytest.

**Needs from you:** keep both steps as built (or change the tools), and whether we ever want client-document fetching (I'd say no).

---

## 3. Icon libraries

**Today:** `lucide-react` in 23 files, plus about 45 hand-drawn `<svg>`s in `app/` (search, the master pin, chevrons, the back arrow) with their own stroke widths, so icons don't match each other. Lucide is the default every shadcn app ships, which is part of why it looks generic.

| Library | Size (free) | Styles | Licence | React package | Notes |
|---------|-------------|--------|---------|---------------|-------|
| **Phosphor** | ~1,500 icons | 6 weights each: thin, light, regular, bold, fill, duotone | MIT | `@phosphor-icons/react` | Soft, friendly, has character. Duotone and fill give real active and empty states. **My pick.** |
| **Hugeicons** (free) | ~6,000 | Stroke rounded only (more styles are paid) | MIT for the free set | `@hugeicons/react` + `@hugeicons/core-free-icons` | Huge and rounded; one style in free means no fill for active states |
| **Central Icon System** | 2,000+ | ~30 variants (corner radius, stroke, filled/outlined) | Paid licence, key in env | `@central-icons-react/*` | The most refined; used by premium apps. Price not public in what I found |
| **Tabler** | ~5,000+ | Outline and filled | MIT | `@tabler/icons-react` | Biggest free set, but even more "default" than Lucide |
| **Iconoir** | ~1,500 | Regular and solid | MIT | `iconoir-react` | Clean, slightly geometric; good second choice |
| **Untitled UI** | ~1,100 | Line (4 styles paid) | Free set MIT per its docs; its licence page also forbids use in competing products, so read before use | `@untitledui/icons` | Very neutral SaaS look |
| **Remix Icon** | ~3,000 | Line and fill | Own licence, free for commercial use (Iconify lists Apache 2.0; the sources disagree) | `@remixicon/react` | Broad, a little busy |
| **Streamline** (free sets) | ~18,000 across sets | Many families | Free with a link back (CC BY 4.0) | Via SVG or Iconify | Attribution on every page that uses them |
| **Heroicons** | ~316 | Outline, solid, mini, micro | MIT | `@heroicons/react` | Too small a set for an editor |
| **Material Symbols** | ~3,000+ | Variable font (weight, fill, grade) | Apache 2.0 | Font or SVG | Reads as Google |
| **Radix Icons** | ~300 | 15 px only | MIT | `@radix-ui/react-icons` | Too small |
| **Lucide** (now) | ~1,600+ | Stroke | ISC | `lucide-react` | Status quo |

Counts vary between sources and versions; check the package before adopting.

**Proposal:** Phosphor, `regular` weight at 1.5 stroke in the UI, `fill` for the current nav item and toggled tools, `duotone` (ink plus a 20% accent tint) for empty states and onboarding. One `components/icons.ts` that re-exports the icons we use under our own names, so swapping later is one file. Replace Lucide and the hand-drawn SVGs page by page. Keep the logo and the master pin custom. If budget exists, Central is the step up.

**Needs from you:** Phosphor, or Central (paid), or Hugeicons.

---

## 4. UI references (26 products)

### Why ours reads as boring

Looking at the screenshots side by side:

- **Everything is the same paper-on-paper card.** Jobs, resumes and settings rows all use one white card on beige with a thin ring; nothing has weight, so nothing leads.
- **No pictures of your own work.** Four identical sample pages (gap #1) make the home look like a template shop, not your desk.
- **Colour only on buttons.** The accent appears on "Tailor a resume" ×3 and nowhere else, so the brightest thing on every page is a call to action, not your content.
- **Letters for logos.** Grey squares with "A", "P", "S" for most companies.
- **No "now".** Nothing says what to do today, what changed since last time, or what's going well.
- **Settings are a long form.** No sections, no side navigation, no sense of the account as a place.

### The 26

Each row links the product's own page where its signed-in screens are shown (a product page, its docs or its changelog), and every one was opened and screenshotted on 2026-12-14 (contact sheet sent with this proposal; screenshots aren't committed, they're the vendors' images). Galleries with more signed-in screens: [Mobbin](https://mobbin.com), [SaaSUI](https://www.saasui.design/best-saas-dashboard-ui-inspiration), [SaaSFrame](https://www.saasframe.io/blog/the-anatomy-of-high-performance-saas-dashboard-design-2026-trends-patterns).

**Our own category: resume builders and job trackers**

| # | Product | What its signed-in screen shows | Take for Rayume |
|---|---------|---------------------------------|-----------------|
| 1 | [Teal](https://www.tealhq.com/tools/job-tracker) | A job tracker table on a deep green panel: status per job, excitement stars, a job's details in a side card | One job's page as a hub: resume, notes, dates together; colour blocks behind the app chrome |
| 2 | [Huntr](https://huntr.co/product/job-tracker) | A kanban: Wishlist, Applied, Interview columns with job counts, each card with company logo and date | Our lanes are right; their cards are lighter: logo, title, date, nothing else |
| 3 | [Simplify](https://simplify.jobs/job-application-tracker) | "My Job Tracker": stages across the top with counts, rows with real company logos | Real logos everywhere instead of grey initials |
| 4 | [Reactive Resume](https://docs.rxresu.me/getting-started) | The editor: form on the left, the rendered page on the right, Write / Design / Check / Share tabs, Download PDF | The same split as our editor; their section list (with show/hide and counts) is clearer than our accordion |
| 5 | [Rezi](https://www.rezi.ai) | The editor with a score gauge beside it and a phone view | Inline suggestions next to the page (we skip the score: out of scope) |
| 6 | [Enhancv](https://enhancv.com) | A resume rendered big with the edit controls floating over it | Show the user's own resume large on the home, not a sample |
| 7 | [Kickresume](https://www.kickresume.com) | A dashboard of tools as tiles (Build resume, Optimise for ATS, Interview) above a big colourful resume | A "what's next" row of tiles |

**Documents and editors**

| # | Product | What its signed-in screen shows | Take for Rayume |
|---|---------|---------------------------------|-----------------|
| 8 | [Notion](https://www.notion.com/product/docs) | A doc with a slim sidebar of pages and a home of recently visited pages as cards | Recents as big real previews; ⌘K |
| 9 | [Google Docs](https://workspace.google.com/products/docs/) | A doc with smart chips and a table, the "@" insert menu | The history panel (gap #4) and an insert menu in the editor |
| 10 | [Figma](https://www.figma.com/design/) | The canvas with layers left and properties right, colour everywhere in the content | Content carries the colour; chrome stays grey |
| 11 | [Pitch](https://pitch.com) | The slide editor: a toolbar of big friendly controls (Headline, size, B, I) over a colourful canvas | A bolder editor toolbar |
| 12 | [Craft](https://www.craft.do) | Notes and tasks as soft coloured cards over a sky illustration | Warm and bookish can still be lively: coloured cards, a scene behind the app |
| 13 | [Framer](https://www.framer.com) | A dark editor with an AI agent panel beside the canvas | Our chat panel could look like a peer of the canvas, not an add-on |

**Calm, fast productivity**

| # | Product | What its signed-in screen shows | Take for Rayume |
|---|---------|---------------------------------|-----------------|
| 14 | [Linear](https://linear.app) | A dark app: sidebar of views, dense issue rows with status icons, a summary card | Jobs as a dense, keyboardable list view next to the lanes |
| 15 | [Things 3](https://culturedcode.com/things/) | "Today" on Mac, iPhone and Watch: one list, generous spacing, a single blue accent | A "Today" block: one next step per job |
| 16 | [Superhuman](https://superhuman.com) | Mail and docs panels with an AI assistant, very little chrome | Fewer borders; let type and spacing separate things |
| 17 | [Granola](https://www.granola.ai) | Meeting notes as a calm notebook, a small floating window over the meeting | Jobs grouped by day saved, like a notebook (our own word for /jobs) |
| 18 | [Notion Calendar](https://www.notion.com/product/calendar) | A week calendar with coloured events on Mac and iPhone | Interview days on a small calendar |
| 19 | [Todoist](https://www.todoist.com) | Inbox and Today lists, quick add, karma and streaks for done tasks | A weekly streak of applications sent, a small moment when one is sent |

**Dashboards and settings**

| # | Product | What its signed-in screen shows | Take for Rayume |
|---|---------|---------------------------------|-----------------|
| 20 | [Vercel](https://vercel.com/docs/observability) | Observability: invocation charts by status, error and timeout figures, routes ranked with bars in the table | Bars inside table cells; one figure with its context |
| 21 | [Stripe](https://docs.stripe.com/invoicing/dashboard) | Invoices: status tabs (Draft, Outstanding, Past due, Paid), coloured status pills, a row menu with Download PDF and Duplicate | Status tabs and pills on /jobs; Duplicate on a resume's menu (gap #21) |
| 22 | [Resend](https://resend.com/docs/dashboard/api-keys/introduction) | API keys: name, permission, last used, and the dashboard's dark tables | The Connected apps page (built in part 2) |
| 23 | [Raycast](https://www.raycast.com) | The command bar: search on top, results with coloured icon tiles, actions at the bottom | ⌘K with coloured icon tiles (gap #15) |
| 24 | [Attio](https://attio.com) | A record list and an agent chat beside it, compact and quiet | A job as a record with a side panel instead of a dialog |
| 25 | [Mercury](https://mercury.com) | Accounts with balances, a calm dark list, big numbers with context | The activity block with confidence: one big number and a line of context |
| 26 | [Cal.com](https://cal.com) | The booking page: profile, durations, a month grid and time slots | Clean pill choices and a calendar grid for applied days |

### A direction, inside our design system

Keep the paper, ink and ultramarine; change how they're used:

1. **Your resumes are the picture.** Real previews on every card, large, like Google Docs and Figma (gap #1).
2. **A "Today" block on `/resumes`.** One line per job that needs you ("Tailor a resume for Nubank, saved 3 days ago"), the way Things and Linear do it, replacing the three tall job cards.
3. **Colour on content, not only buttons.** Company logos everywhere (fall back to a coloured monogram from the accent family, not grey), status pills tinted by stage, the sidebar's current item in accent.
4. **Hierarchy.** One big number and one sentence (Mercury) where the activity is; the serif bigger; fewer cards, more lists.
5. **Feedback.** Toasts with Undo, a small moment when a job is marked applied, and skeletons (done) for every wait.
6. **Settings as a place.** A left tree: Profile, Account (password, devices, delete), Connected apps (MCP), Data (export).
7. **Phosphor icons** (part 3) in fill for the current item and duotone for empty states.

Points 3 and 4 touch the accepted design system (`docs/design/README.md`): monogram tints and logo colours would be the first colour outside the tokens, so they need your yes, and the doc changes with them.

**Needs from you:** this direction, or a different one, before any mock-ups.

---

## 5. Order of work

1. Quick fixes from part 1: 404 and error pages, toasts, the `/u/` promise, phone home order, the empty activity block, Delete account, Connected accounts, Change password.
2. Real resume previews on cards (gap #1) and version history (gap #4).
3. Icons (part 3), page by page.
4. ~~MCP step 1 (API tokens and the tools) with the Connected apps page.~~ Built on this branch.
5. The new look (part 4): `/resumes` first, then `/jobs`, then settings.
6. ~~MCP step 2 (OAuth).~~ Built on this branch, without client-document fetching.

## 6. What needs your approval

- [ ] Part 1: which rows, and the `/u/` page: build it or drop the promise
- [ ] Part 2: both steps as built; client-document fetching stays off
- [ ] Part 3: Phosphor, Central or Hugeicons
- [ ] Part 4: the direction, and colour outside the tokens for logos and status
- [ ] The order in part 5
