# Roadmap

> Status: **current** (2026-12-24). The order of work, and why it's this order. The decisions behind it: [`direction.md`](direction.md). Delete a step when it ships and keep the other numbers; git keeps the history.

Rules: one step at a time, each its own PR. A step is done when its "Done when" is true, not when the code is written. A new idea goes under [Later](#later) unless it replaces a step.

## The launch

Free, in January 2027, then the campaign. Plus and Pro are already on sale.

Before it, in this order: steps 3, 6, 10 and 11. The rest waits. No new feature gets in unless a step needs it.

**Only Raul can do:** the real CVs (step 3), the paid hosting and the lawyer (step 11), and finding the ten people.

## Phase 1: make the core good

### 3. Fix tailoring
The biggest problem in the product. Measure first, then change.
1. **Real cases:** at least 5 real CVs, most of them thin, against 10 real LinkedIn jobs. **Needs Raul:** the CVs, with their owners' consent. They stay out of git, in an ignored folder.
2. **Measure on the production model.** The last numbers (15 of 70 bullets rewritten, on five pairs) came from a stand-in. Run a larger model too: this tells a prompt problem from a model problem.
3. **A strong CV** can come back with no line changed. Decide whether that's right, and say so when it happens.

**Done when:** Raul, reading them without knowing which pipeline wrote each, would send 8 of 10 with no more than small edits, and none has an invented fact.

## Phase 2: find what they didn't think counted

### 5. Sections with any name
Built: an entry can carry a heading of its own, picked by the import or typed, and every template Rayume fills prints it.
- Left: import a real CV with hackathons, awards and leadership on the production model, and see that it picks the headings.

**Done when:** that CV imports and prints under its own headings.

### 6. The hidden-experience interview
What the landing page promises. Ask about what is **not** on the CV: class projects, bots, events, tutoring, helping a family business.
- The home chat asks, as a conversation: the model picks the question from the person's experience and jobs, and the code only checks what it writes. Onboarding offers the places it hides, to tap, and a tailored resume asks about one thing the job wants and it doesn't show.
- Left: watch a student with a nearly empty CV go through it, talking into the mic on a real phone.

**Done when:** a student with a nearly empty CV ends with at least three true entries they hadn't listed.

### 7. GitHub import
Built: a username's public repositories, and others' they committed to, written from their own commits as project entries the user sees before adding. One already there isn't proposed again.
- Left: the same people reading what it wrote about them, and saying which entries they'd keep.

**Done when:** connecting an account with real projects gives entries Raul would keep, and importing twice changes nothing.

### 8. Experience without the typing
- Your experience stays a page of its own, beside the master (Raul, 2026-12-24). What goes is the typing: anything a tap, a file or a sentence can say is never a field, and nobody waits for the AI to answer the next question.
- Left: a new fact written in a tailored resume offers "Save this to your master too?".
- Left: real people through onboarding with the production model, watching where they stop.

**Done when:** someone new has a resume they'd send in under five minutes, on a phone.

## Phase 3: ready for strangers

### 10. Make the landing page true
The claims were checked against the code. Left: the demos show real output from the production model (after step 3), not lines written by hand.

### 11. Launch checks
- What one active person costs in AI calls, measured on ten people's real use: production has only Raul's so far.
- Paid hosting: Render's free plan sleeps after 15 minutes, and Vercel's Hobby plan isn't for commercial use. Half a core holds 60 people clicking at once and one core about 150 (`backend/scripts/load.py`). Backups of the database, restored once to prove they work.
- The open items in issue #218.
- The legal pages, read by a lawyer, and the licences of the templates we copied.
- The current extension on the Chrome Web Store.

**Phase 3 is done when:** Raul uses only Rayume for their own applications, and then ten people Raul doesn't know use it for theirs.

## Phase 4: track without typing

12. **LinkedIn onboarding** from its "Save to PDF" file: tested on real ones, with steps that show how.
13. **Rayume in Claude's and ChatGPT's app directories,** so connecting takes a click instead of an address. Raul submits it, from their own accounts. The server and [ChatGPT's package](../connectors/chatgpt/) are ready. Left: a review account with sample data, a screen recording, and both forms.
15. **What worked:** which resumes got interviews. Needs real applications first.
16. **The application queue:** many jobs prepared at once, each approved by the user.
17. **Be the answer** when someone asks an AI app or a search engine for a tool that tailors a resume to a job. On 2026-12-25 neither ChatGPT nor Claude named Rayume to someone who didn't have it connected.
    - Raul posts, once step 3 is done: TabNews, Product Hunt, the MCP registry, and the authors of "best tools" lists.
    - Every template stays indexed: 7 of the first 11 clicks from Google landed on one (Search Console, 2026-12-25). Look again once there are a few hundred.
    - Once a month, logged out, ask ChatGPT, Claude, Gemini and Perplexity the same ten questions, in both languages, and count who names Rayume.

    **Done when:** two of the four name Rayume for "adaptar currículo para vaga de dev júnior".

## Later

a Lattes CV from the XML its owner exports, ORCID, GitLab, a certificate from its public page, Google Scholar, a CLI, openings from companies' public job boards, cover letters, filling in application forms, spoken interview practice.

More templates: rewrite as many of the hidden Overleaf imports as we can so Rayume fills them ([how](../scripts/overleaf/README.md#filling-an-import)). Start with the plain layouts under a clear license; the 62 marked "Other (as stated in the work)" need their terms read first.

Of what `/pricing` lists as planned, Plus's comes first: which resumes got interviews (step 15). Pro's three come after.

## Not doing

Scraping LinkedIn, and applying in the background without the user reading what is sent. Why: [`direction.md`](direction.md#decisions).
