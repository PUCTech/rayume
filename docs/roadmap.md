# Roadmap

> Status: **current** (2026-12-24). The order of work, and why it's this order. The decisions behind it: [`direction.md`](direction.md). Delete a step when it ships and keep the other numbers; git keeps the history.

Rules: one step at a time, each its own PR. A step is done when its "Done when" is true, not when the code is written. A new idea goes under [Later](#later) unless it replaces a step.

## The launch

Free, in January 2027, then the campaign. Plus and Pro go on sale once people we don't know use it ([how](services/README.md#selling-plus-and-pro)).

Before it, in this order: steps 3, 4, 6, 9, 10 and 11. The rest waits. No new feature gets in unless a step needs it.

**Only Raul can do:** the real CVs (step 3), the paid hosting and the lawyer (step 11), and finding the ten people.

## Phase 1: make the core good

### 3. Fix tailoring
The biggest problem in the product. Measure first, then change.
1. **Real cases:** at least 5 real CVs, most of them thin, against 10 real LinkedIn jobs. **Needs Raul:** the CVs, with their owners' consent. They stay out of git, in an ignored folder.
2. **Measure on the production model.** The last numbers (15 of 70 bullets rewritten, on five pairs) came from a stand-in. Run a larger model too: this tells a prompt problem from a model problem.
3. **A strong CV** can come back with no line changed. Decide whether that's right, and say so when it happens.

**Done when:** Raul, reading them without knowing which pipeline wrote each, would send 8 of 10 with no more than small edits, and none has an invented fact.

### 4. The diff
Tailoring opens on what changed. `resumes/diff.ts` and Compare already work out the differences.
- Only changed lines, each with a short reason (which requirement it answers), Undo, and a mark on anything implied. Entries left out can come back.
- Everything starts accepted, so a good result takes one glance.
- The extension already shows it; the site is what's left.

**Done when:** someone who has never seen it can say what changed, and undo one line, on a phone and on a desktop.

## Phase 2: find what they didn't think counted

### 5. Sections with any name
Before the interview, because a hackathon or an award has no home today: there are five fixed types.
- An optional section name per entry, and a general layout. The AI picks both; the user can rename.

**Done when:** a CV with hackathons, awards and leadership imports and prints under its own headings, in all the templates Rayume fills.

### 6. The hidden-experience interview
What the landing page promises. Ask about what is **not** on the CV: class projects, bots, events, tutoring, helping a family business.
- The home chat asks, as a conversation: the model picks the question from the person's experience and jobs, and the code only checks what it writes. Left: voice (the mic button is there: test it, then extend it).
- Left: in onboarding, and after a tailoring when one answer would make it stronger.

**Done when:** a student with a nearly empty CV ends with at least three true entries they hadn't listed.

### 7. GitHub import
- Reads the user's public repositories, picks the ones worth showing, and writes them as project entries in recruiters' words.
- Adds to what's there and never duplicates it. The user sees the changes first, in the same diff.
- A README is untrusted text, handled like a job posting.

**Done when:** connecting an account with real projects gives entries Raul would keep, and importing twice changes nothing.

### 8. One master document
- The master, as a page, becomes the one place to edit experience. Chat, CV and GitHub feed it. The forms page goes.
- A new fact written in a tailored resume offers "Save this to your master too?"

**Done when:** the forms page is gone and nothing it could do is lost.

## Phase 3: ready for strangers

### 9. Prove the ATS claim
Extract the text of every template Rayume fills and check that names, dates, sections and bullets survive, in order, accents included. Fix or remove the ones that fail. Run it in CI.

### 10. Make the landing page true
Go through every promise, in both languages: each one works in the product, or it goes. Demos use real output.

### 11. Launch checks
- The load test, and what one active person costs in AI calls.
- Paid hosting: Render's free plan sleeps after 15 minutes, and Vercel's Hobby plan isn't for commercial use. Backups of the database, restored once to prove they work.
- The open items in issue #218.
- The legal pages, read by a lawyer, and the licences of the templates we copied.
- The current extension on the Chrome Web Store.

**Phase 3 is done when:** Raul uses only Rayume for their own applications, and then ten people Raul doesn't know use it for theirs.

## Phase 4: track without typing

12. **LinkedIn onboarding** from its "Save to PDF" file: tested on real ones, with steps that show how.
13. **A better MCP server.** People who pay for Claude or ChatGPT can have that model write the resume, at no model cost to us. Same truth rules, same diff.
14. **Interviews and progress from email,** through the user's own assistant and the MCP server, into the calendar.
15. **What worked:** which resumes got interviews. Needs real applications first.
16. **The application queue:** many jobs prepared at once, each approved by the user.

## Later

ORCID and Google Scholar, a CLI, openings from companies' public job boards, cover letters, filling in application forms, spoken interview practice, switching on Plus and Pro ([built, off](services/README.md#selling-plus-and-pro)).

Of what `/pricing` lists as planned, the two for Plus come first: a reminder to follow up, and which resumes got interviews (step 15). Pro's three come after.

## Not doing

Scraping LinkedIn, and applying in the background without the user reading what is sent. Why: [`direction.md`](direction.md#decisions).
