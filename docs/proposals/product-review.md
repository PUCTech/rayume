# Product review: the signed-in app, an MCP server, icons and the look

> Status: **approved and mostly built** (2026-12-14). Built on this branch: the MCP server (part 2), Phosphor icons (part 3), and the dashboard overhaul (parts 1 and 4: see the struck-through gaps and [the design doc](../design/README.md#dashboard-references-20-unicorns)). Still open: gaps 13 (pt-BR copy: every string on the site, its own project) and 18 (limits: today there's only a 10-a-minute burst cap, nothing daily to show).
> Branch: `feat/product-review`. Screens were walked on the local stack as the seeded demo user, desktop (1440 px) and phone (390 px).

Four parts:

1. [What the signed-in app is missing](#1-what-the-signed-in-app-is-missing) next to a typical product's internal pages.
2. [An MCP server](#2-an-mcp-server-so-any-ai-can-use-rayume) so Claude, ChatGPT, Cursor or any other AI client can work with a user's Rayume.
3. [Icon libraries](#3-icon-libraries) to replace Lucide and the hand-drawn SVGs.
4. [UI references](#4-ui-references-31-products) from 31 products (15 from their help and docs, 10 from their product pages, 6 marketing only), why ours reads as boring, and a direction.

At the end: [the order I'd build it in](#5-order-of-work) and [the decisions that are yours](#6-what-needs-your-approval).

---

## 1. What the signed-in app is missing

What exists today: `/resumes` (jobs without a resume, then the resume grid), `/jobs` (activity, up next, three lanes), `/settings/experience`, `/settings/profile`, the editor, and an account menu with **Help and legal** and **Sign out**. Every gap below was checked in the code, not only on screen.

### Broken or misleading now (fix first)

| # | Gap | What a user sees today | What a typical product has | Size |
|---|-----|------------------------|----------------------------|------|
| 1 | ~~**Resume cards show someone else**~~ Done: each card draws its own content (`sheet.tsx`) | Every card is the template's sample page ("Lucas Mendes"), so four resumes look identical and none looks like yours | Thumbnails of the real document (Notion, Google Docs, Figma, Pitch) | M: the `preview` render kind exists in the API; cards need it (already "Next" in `PROJECT.md`) |
| 2 | ~~**Your public page doesn't exist**~~ Done: the promise is gone | Personal information says "Your public page will be at /u/demo-user", but there's no `/u/[username]` route | A public profile, or no promise of one | S: drop the line, or build the page on `GET /users/{username}` |
| 3 | ~~**No 404 or error page**~~ Done | No `not-found.tsx` or `error.tsx` anywhere: a bad link or a crash shows Next's default page | A branded 404 and a "something broke, try again" page | S |
| 4 | ~~**No version history**~~ Done: a panel from a resume's menu, with Restore | The API keeps every version (`/versions`, `/restore`) but the editor has no way to see or restore one; "this version stays in its history" points at nothing | A history panel with restore (Google Docs, Notion, Figma) | M |
| 5 | ~~**No feedback after an action**~~ Done: toasts | Saves and deletes say nothing unless they fail; only Mark as applied has Undo | A toast with Undo for every destructive or background action | S: one toast component, used everywhere |
| 6 | ~~**Profile picture can't be set**~~ Done (Personal information; stored as a clean WebP) | `PUT /me/picture` answers `501`; there's no upload anywhere | Avatar upload | M: needs storage (R2 is already there) |

### Account and settings (a typical product has all of these)

| # | Gap | Today | Size |
|---|-----|-------|------|
| 7 | ~~**Change password** while signed in~~ Done (Account and data; `POST /auth/password/change`) | Only "forgot password" by email | S, plus an API route |
| 8 | ~~**Delete my account**~~ Done (Account and data) | `DELETE /me` exists, no button | S |
| 9 | ~~**Connected accounts** (GitHub, Google, LinkedIn)~~ Done (Sign-in methods) | `POST /auth/{provider}/link` exists, no settings page; linking only happens when sign-in collides | S |
| 10 | ~~**Signed-in devices**, sign out everywhere~~ Done (`/auth/sessions`) | Refresh-token families exist; no list, no "sign out other devices" | M |
| 11 | ~~**Export my data**~~ Done (Account and data) | The privacy page promises a copy and an export on request; nothing self-serve | S: one JSON download from what the API already returns |
| 12 | **Connected apps and API access** | Built on this branch with part 2 (`/settings/apps`) | Done |
| 13 | **Language** | Stored, but there's no pt-BR copy, so the setting does nothing | L (all copy) |
| 14 | ~~**Theme**~~ Done behind the dark-mode flag (Account and data, Appearance) | Dark mode exists behind a developer flag; no toggle | S once the flag is lifted |

### Getting around and getting help

| # | Gap | Today | Size |
|---|-----|-------|------|
| 15 | ~~**Command menu (⌘K) and shortcuts**~~ Done | None (the editor has ⌘J and undo shortcuts only) | M: jump to a resume or job, New resume, Save a job |
| 16 | ~~**Help inside the app**~~ Done: Help menu and shortcuts | "Help and legal" goes to legal pages; no FAQ, no "report a problem", no "what's new" | S |
| 17 | ~~**The extension**~~ Done: a card in the sidebar and a Help item | Nothing in the app says it exists or how to install it | S: a card in Jobs and a menu item |
| 18 | **Limits you can see** | AI routes are rate-limited, and you only find out from a `429` | S: "3 tailorings left today" where it matters |

### Pages that could work harder

| # | Gap | Today | Size |
|---|-----|-------|------|
| 19 | ~~**Phone home**~~ Done | The phone `/resumes` opens on three tall job cards; your resumes start below the second screen | S: resumes first, jobs as one row |
| 20 | ~~**Jobs on day one**~~ Done | With no applications, "0 applications sent" and an empty 13-week grid take the top third | S: hide the activity until there's activity |
| 21 | ~~**Duplicate a resume**~~ Done (`POST /resumes/{id}/duplicate`) | Only New resume (AI) and Delete | S |
| 22 | ~~**Notes on a job**~~ Done (`job_postings.notes`) | Not stored | S, but check scope first: it's notebook data, not recruiting, so I think it's in scope |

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

## 4. UI references (31 products)

### Why ours reads as boring

Looking at the screenshots side by side:

- **Everything is the same paper-on-paper card.** Jobs, resumes and settings rows all use one white card on beige with a thin ring; nothing has weight, so nothing leads.
- **No pictures of your own work.** Four identical sample pages (gap #1) make the home look like a template shop, not your desk.
- **Colour only on buttons.** The accent appears on "Tailor a resume" ×3 and nowhere else, so the brightest thing on every page is a call to action, not your content.
- **Letters for logos.** Grey squares with "A", "P", "S" for most companies.
- **No "now".** Nothing says what to do today, what changed since last time, or what's going well.
- **Settings are a long form.** No sections, no side navigation, no sense of the account as a place.

### The 31

I have no accounts on these products, so none of this is from a session of my own. The screens come from where each company shows its own app, and the table says which kind each is: **Help/docs** (a screenshot of the signed-in app inside the vendor's help centre, docs or academy: the closest to the real thing), **Product page** (an app screenshot the vendor shows on a product or home page, which can be polished) or **Marketing only**. To go further we'd need accounts or a gallery subscription such as Mobbin. Every page below was opened and screenshotted on 2026-12-14 (contact sheet sent with this proposal; not committed, they're the vendors' images). The descriptions say only what those screenshots show.

**10 from help centres and docs, 10 from product pages**

| # | Product | Source (kind) | What the screen shows | Take for Rayume |
|---|---------|---------------|-----------------------|-----------------|
| 1 | Teal | [job tracker page](https://www.tealhq.com/tools/job-tracker) (product page) | The tracker: a table of jobs with status columns and an excitement rating, on a deep green panel | Colour behind the app chrome; a job's status as a column you can scan |
| 2 | Huntr | [job tracker page](https://huntr.co/product/job-tracker) (product page) | A board with Wishlist and Applied columns, job counts per column, light cards with company and date | Our lanes are right; their cards are lighter: company, title, date |
| 3 | Simplify | [job tracker page](https://simplify.jobs/job-application-tracker) (product page) | "My Job Tracker": stages across the top with counts, rows with real company logos | Real logos instead of grey initials |
| 4 | Reactive Resume | [docs, getting started](https://docs.rxresu.me/getting-started) (help/docs) | The editor: form on the left, rendered page on the right, Write / Design / Check / Share tabs, Download PDF, a section list with show/hide | The same split as ours; a clearer section list than our accordion |
| 5 | Notion | [help, the sidebar](https://www.notion.com/help/guides/navigating-with-the-sidebar) (product page: a video still) | The workspace sidebar and a page, as the still of an Academy video | A quiet sidebar where your pages are the content |
| 6 | Google Docs | [product page](https://workspace.google.com/products/docs/) (product page) | A document with a status table and the "@" building-blocks menu | An insert menu in the editor; tables of status in a document |
| 7 | Pitch | [product page](https://pitch.com) (product page) | The slide editor's toolbar: big rounded controls (Headline, size, colour, B, I) over the canvas | A bolder, friendlier editor toolbar |
| 8 | Craft | [help, slash menu](https://support.craft.do/en/introduction/slash-menu) (help/docs) | A document with the slash menu open | Commands inside the page instead of in a toolbar |
| 9 | Framer | [Academy](https://www.framer.com/academy/) (help/docs) | The dark editor with the AI agent panel beside the canvas | Our chat panel as a peer of the page, not an add-on |
| 10 | Linear | [docs, dashboards](https://linear.app/docs/dashboards) (help/docs) | A dark dashboard with a chart card and filters | One chart card with a clear title, not a wall of numbers |
| 11 | Things 3 | [product page](https://culturedcode.com/things/) (product page) | "Today" on Mac, iPhone and Watch: one list, generous spacing, one blue accent | A "Today" block: one next step per job |
| 12 | Notion Calendar | [help, getting started](https://www.notion.com/help/guides/getting-started-with-notion-calendar) (help/docs) | The week view with coloured events and the month on the side | Interview days on a small calendar |
| 13 | Cal.com | [home, booking page](https://cal.com) (product page) | The booking page: profile, duration pills, a month grid, time slots | Pill choices and a calendar grid for applied days |
| 14 | Vercel | [docs, observability](https://vercel.com/docs/observability) (help/docs) | Invocation charts by status, error and timeout figures, routes ranked with bars inside the table | Bars inside table cells; one figure with its context |
| 15 | Stripe | [docs, invoices](https://docs.stripe.com/invoicing/dashboard) (help/docs) | Invoices: status tabs (Draft, Outstanding, Past due, Paid), green status pills, a row menu with Download PDF and Duplicate | Status tabs and pills on /jobs; Duplicate on a resume's menu (gap #21) |
| 16 | Resend | [docs, API keys](https://resend.com/docs/dashboard/api-keys/introduction) (help/docs) | The dashboard's dark logs table with filters | Dense, readable tables for the jobs list view |
| 17 | Raycast | [manual](https://manual.raycast.com/ai/dictation) (help/docs) | A command window: a form with a prompt, settings rows and actions at the bottom | ⌘K as a real window with its actions listed (gap #15) |
| 18 | Attio | [startup CRM page](https://attio.com/solutions/startup-crm) (product page) | A record table with coloured status chips, a sidebar of lists, view tabs | A job list as a table view with coloured stage chips |
| 19 | Mercury | [home](https://mercury.com) (product page) | Accounts as a calm dark list with balances | One big number with a line of context for the activity block |
| 20 | Todoist | [help, reminders](https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU) (help/docs) | A task's reminder popover: date and time, before the task, people | Small popovers for a job's dates (interview, follow-up) |

**5 more from help centres and docs** (added after a second search; these are the vendors' own screenshots of the signed-in app)

| # | Product | Source (kind) | What the screen shows | Take for Rayume |
|---|---------|---------------|-----------------------|-----------------|
| 27 | GitHub Projects | [docs, layouts](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/changing-the-layout-of-a-view) (help/docs) | A project as a table: status, assignee and labels as columns, the same data switchable to a board | One jobs dataset with Table and Board views |
| 28 | PostHog | [docs, dashboards](https://posthog.com/docs/product-analytics/dashboards) (help/docs) | A dashboard of cards: a big number, bar charts and a table, each card titled | The jobs activity as a few titled cards, one figure each |
| 29 | Sentry | [docs, issues](https://docs.sentry.io/product/issues/) (help/docs) | The issues feed: dense rows with counts, a sparkline per row, filters on top | A sparkline per job (activity over time) in the list view |
| 30 | Plausible | [docs, top pages](https://plausible.io/docs/top-pages) (help/docs) | One dashboard: headline numbers across the top, a single line chart, two ranked lists | The calmest analytics layout: a few numbers, one chart, ranked lists |
| 31 | Slack | [help, quick start](https://slack.com/help/articles/360059928654-How-to-use-Slack--your-quick-start-guide) (help/docs) | The app's sidebar with numbered parts: workspace, sections, channels, DMs | A sidebar whose sections teach the app's structure |

**6 where I found only marketing images of the app** (kept for what they suggest, not as evidence of their signed-in screens)

| # | Product | Source | What the image shows | Take for Rayume |
|---|---------|--------|----------------------|-----------------|
| 21 | Rezi | [home](https://www.rezi.ai) | An editor with a score gauge and a phone app | Suggestions next to the page (no score: out of scope) |
| 22 | Figma | [Figma Design](https://www.figma.com/design/) | The canvas with layers and properties, colour in the content | Content carries the colour; chrome stays neutral |
| 23 | Superhuman | [home](https://superhuman.com) | Mail and docs panels with an assistant | Fewer borders; let type and spacing separate things |
| 24 | Granola | [home](https://www.granola.ai) | A small notes window floating over a meeting | Jobs grouped by day saved, like a notebook |
| 25 | Enhancv | [home](https://enhancv.com) | A resume shown big with edit controls over it | The user's own resume large on the home |
| 26 | Kickresume | [home](https://www.kickresume.com) | Tool tiles (Build resume, Optimise for ATS, Interview) above a colourful resume | A "what's next" row of tiles |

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
