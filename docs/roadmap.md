# Roadmap

> Status: **current** (2026-12-22). The order of work, and why it's this order. The decisions behind it: [`direction.md`](direction.md). Delete a step when it ships; git keeps the history.

Rules: one step at a time, each its own PR. A step is done when its "Done when" is true, not when the code is written. A new idea goes under [Later](#later) unless it replaces a step.

## Phase 1: make the core good

### 1. Cut the docs
First, so nothing below is built on a contradiction.
- Keep: a one-page product doc, this file, `direction.md`, database, security, design (`SYSTEM.md`), deploy and services, backend rules, and the API rules the code can't show.
- Remove: session reports, finished proposals and plans, the superseded design doc, and descriptions of what the UI does. Open to-dos become GitHub issues (security ones without exploit details: the repo is public).
- Change the rule that causes the bloat: a PR updates a doc only when a rule, a contract or a decision changes. Slim `CLAUDE.md` and the `/docs-check` and `/session-end` commands to match. Fix the README.

**Done when:** docs are around 15,000 words (from about 132,000), no two of them disagree, and no link is broken.

### 2. Keep the exact resume that was sent
Small, and it's half of the promise. The database stores the version sent, but the site drops the number (`frontend/app/[lang]/resumes/store.ts`) and shows the newest one.
- The job opens the version that was sent, read-only, with its PDF.
- Deleting a resume never deletes a version that was sent; only erasing the account does.

**Done when:** a test edits, then deletes, a sent resume, and the job still shows what was sent.

### 3. Fix tailoring
The biggest problem in the product. Measure first, then change.
1. **Real cases:** at least 5 real CVs, most of them thin, against 10 real LinkedIn jobs. **Needs Raul:** the CVs, with their owners' consent. They stay out of git, in an ignored folder.
2. **Baseline:** run today's pipeline, the staged one (PR #212, never run on the real model) and one larger model. This tells a prompt problem from a model problem.
3. **Stop throwing good lines away:** allow what the experience clearly implies, record what it was implied from, and never fall back to the master in silence. Update the security doc in the same PR.
4. **Fit one page:** check the typeset page count, and cut the least relevant lines until it fits.
5. Ship the winner and remove the loser.

**Done when:** Raul, reading them without knowing which pipeline wrote each, would send 8 of 10 with no more than small edits, and none has an invented fact.

### 4. The diff
Tailoring opens on what changed. `resumes/diff.ts` and Compare already work out the differences.
- Only changed lines, each with a short reason (which requirement it answers), Undo, and a mark on anything implied. Entries left out can come back.
- Everything starts accepted, so a good result takes one glance.
- The extension shows the same thing, smaller.

**Done when:** someone who has never seen it can say what changed, and undo one line, on a phone and on a desktop.

## Phase 2: find what they didn't think counted

### 5. Sections with any name
Before the interview, because a hackathon or an award has no home today: there are five fixed types.
- An optional section name per entry, and a general layout. The AI picks both; the user can rename.

**Done when:** a CV with hackathons, awards and leadership imports and prints under its own headings, in all the templates Rayume fills.

### 6. The hidden-experience interview
What the landing page promises. Ask about what is **not** on the CV: class projects, bots, events, tutoring, helping a family business.
- The code decides what to ask; the AI words it. One question at a time, always skippable, by voice too (the home chat already has a mic button: test it, then extend it).
- In onboarding, on the home page, and after a tailoring when one answer would make it stronger.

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
The load test, a server that doesn't fall asleep, the remaining security to-dos, the legal pages (they still need a lawyer), the licences of the templates we copied, and the Chrome Web Store.

**Phase 3 is done when:** Raul uses only Rayume for their own applications, and then ten people Raul doesn't know use it for theirs.

## Phase 4: track without typing

12. **LinkedIn onboarding** from its "Save to PDF" file: tested on real ones, with steps that show how.
13. **A better MCP server.** People who pay for Claude or ChatGPT can have that model write the resume, at no model cost to us. Same truth rules, same diff.
14. **Interviews and progress from email,** through the user's own assistant and the MCP server, then a calendar.
15. **What worked:** which resumes got interviews. Needs real applications first.
16. **The application queue:** many jobs prepared at once, each approved by the user.

## Later

ORCID and Google Scholar, a CLI, openings from companies' public job boards, cover letters, filling in application forms, paid plans.

## Not doing

Scraping LinkedIn, and applying in the background without the user reading what is sent. Why: [`direction.md`](direction.md#decisions).
