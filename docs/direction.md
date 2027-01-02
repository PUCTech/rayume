# Direction: what Rayume is for

> Status: **current** (2026-12-22). From a long question-and-answer session between Raul and Claude. Where this and [`PROJECT.md`](PROJECT.md) disagree, this wins. What gets built, in order: [`roadmap.md`](roadmap.md).

**Rayume helps juniors survive a job hunt of 100+ applications.** It finds the experience they didn't think counted, tailors it to each job, and remembers everything they sent. Tailoring and tracking matter equally.

## Decisions

"Raul" means Raul said it. "Proposed" means Claude proposed it and Raul saw it without objecting: easier to reopen.

| Topic | Decision | From |
|---|---|---|
| Goal | A real product. It started as a course project and a portfolio piece; that cycle is over | Raul |
| Audience | Brazilian software engineers at the start of their career. Mid level and other fields wait | Raul, narrowed by Claude |
| Where they apply | LinkedIn first | Raul |
| Thin CVs | The main case, not an excuse. A weak result from a thin CV is our bug | Raul |
| Tailoring quality | Judged on real CVs, never on the landing page's demo | Proposed |
| Truth | A bullet may say what the experience clearly implies (Supabase, so PostgreSQL), marked in the diff. Never an invented number, tool or job. The test: could the user defend it in an interview? | Raul agreed |
| Changes | Always explicit. After tailoring, show only what changed, like GitHub, easy to scan, with undo per change | Raul |
| Length | One page for anyone not experienced and for any internship, from the first resume on: smaller margins and type first, then a tailored resume leaves lines out. The Master Resume is never cut | Raul |
| Resumes | One Master Resume, with a fixed name. Every other resume is made from it | Raul |
| Order | Newest first, always. For an internship, Education opens the resume | Raul |
| Rewriting | A line is rewritten only when the job gives a reason, and a second AI call must find it honest and better. Otherwise the user's own words stay | Raul |
| Voice | Portuguese resumes are in the first person: Configurei, never Configurou | Raul |
| Language | A chat answers in the language the person types, English or Portuguese, whatever the site or the resume is in. A resume is written in its job's language, either way. Spanish waits (2026-12-24) | Raul |
| Experience | The master and the experience behind it can't disagree, and each keeps its page. Sections can have any name. As little typing as possible: files, taps, voice and connections before fields | Raul |
| Fit score | Stays, on purpose. It's a model's opinion of the match, so it's called "fit", never an ATS score | Raul; the name is proposed |
| Code mode | Stays, for transparency, in Advanced mode. No new work on it | Raul; "no new work" is proposed |
| Money | Free, with limits. Plus and Pro are on sale since 2026-12-25, without waiting for the launch or a company ([how](services/README.md#selling-plus-and-pro)). Free and paid differ in two monthly limits, resumes tailored and messages in the home chat, which searches the web freely. Paid means more of both and new features, one payment for 1 to 6 months, never a feature that is free today. Prices follow the visitor's region: reais in Brazil, euros in Europe, US dollars elsewhere. Using your own AI (MCP) is on every plan and never counts. Campus is the "enterprise" plan: for schools and student groups, by e-mail | Raul decided to sell now, and to price by region (2027-01-02); Claude proposed the numbers |
| License | AGPL-3.0 for the code: open source, and nobody can run a closed copy. The name, the logo and other people's templates are outside it | Claude proposed, Raul decided |
| Current users | All people Raul knows, so breaking changes are fine | Raul |
| Home | Opens on what each job needs next (an interview, a resume to send, a company gone quiet, a job to tailor), one action a line, with the chat under it | Proposed, Raul agreed |
| Landing page | Raul wants the product to do what it promises. Until it does, a promise is built or removed | Raul; removing is proposed |
| LinkedIn scraping | No: against their terms, and it could cost users their accounts. Openings can come from companies' public job boards | Proposed |
| Applying in the background | No: nobody should send a CV they haven't read. A queue of prepared applications, approved one by one, instead | Proposed |
| Email | Through the user's own AI assistant and our MCP server ([News](backend/mcp.md#news)), so Rayume never holds access to an inbox | Proposed, Raul agreed |
| AI apps | Everything the site does that isn't about the account can be done from Claude or ChatGPT, with the resume and the job search drawn in the chat. Only deleting stays on the site | Raul asked for it all; deleting is proposed |

## Questions and answers

Lightly edited: shortened, spelling fixed, and private details about people left out, because this repository is public.

**What is this once the course project ends?**
It started as portfolio, but I want to make it a product. We're taking the steps towards it.

**Who is it for?**
I don't really know. I keep subconsciously aiming at software engineers, though it might be better for all entry-level people. Right now: Brazilian software engineers, entry to mid level.

**How many of the accounts are strangers?**
None. They're all people I know, so don't worry about hard changes.

**What must Rayume do better than ChatGPT?**
Excel at ATS (LaTeX), remember the CVs you sent, and keep track of jobs automatically. I once went into a last round not remembering the CV I had submitted. The grand plan is automatic: an interview invite reaches your calendar and Rayume, with what worked and what didn't. In a distant future, users never type the same thing again into a thousand different sites.

*Claude answered that this is a different product from the resume writer on the landing page. Raul corrected that:* the main thing is both, keeping track and tailoring to that specific job. We're helping juniors survive a brutal market where every job hunt is 100+ applications, and tailoring raises their odds with robots, HR and interviews.

**The docs say we never score, and the app shows a score. Drift, or a choice?**
A choice. It's our "ATS". Access to a real one would be great too.

**Should people approve the AI's changes?**
Yes, this is what I want. People want to see what is being changed.

**There are five places to add experience. Which is the front door?**
All of them have their place, but there's a better solution and I don't know how it connects. I'd love to get rid of manual input, though some is necessary. There are countless ways to name an experience and we don't bridge that gap: a CV is very dynamic and we are not. If someone changes the master, their experience should change too. A Google Docs-like experience sounds very hard.

*Checked: the master and the experience already share the same data. What's missing is free section names and fewer doors.*

**Does the user ever see LaTeX?**
I like transparency, and it shows what makes us different. It feels redundant, but it needs to stay.

**Is this still a three-person project?**
It's me now, and the others know I'm making it a product. It's past the course project. I continue because I enjoy building it.

**Who are the docs for?**
The team, and Claude. They worked very well at first (schema, endpoints, rules), but every new feature bloats them. Maybe a new file system or a refactor.

**Would you use Rayume for your own job hunt?**
Soon I'll need to, but not in its current state. It's undercooked, it's missing a lot I want to add, and the tailoring is bad right now.

**How is the tailoring bad: too few changes, wrong picks, sounds like AI?**
All of them. It doesn't work like our demos, at least not with my CV or my friends'. I was told low experience causes this, but the low-experience person is the main audience. And we never do what the landing page says: we aren't asking about the hidden student experience. I want to do those things.

*Checked: onboarding only asks about blanks in what the CV already lists (dates, a description, a number). Nothing asks what's missing from it.*

**How far can tailoring stretch the truth?**
Agreed: what the experience clearly implies is fine, marked in the diff. We are too rigid.

**How long should one application take?**
Make the changes explicit. I wouldn't hand over a CV without knowing what's written on it. With great UI, people glance over the lines and see if it's right: like GitHub, only what changed. And a new grad's CV won't pass one page.

**Where will you apply?**
LinkedIn, for now.

**What will you pay for quality?**
Better models would need charging, and I can't charge with no users. I really don't want to open a company for it.

**What do you want to add?**
- Mic support.
- Connections that get what people couldn't see in their own projects, one of our core values: GitHub (read the projects, extract the good parts, put them in recruiters' words), LinkedIn onboarding, ORCID, Google Scholar.
- A really good MCP server; today's feels like an MVP.
- Email connection, for interviews and progress in each process.
- Someday: a CLI for the nerds, mass application, LinkedIn job openings, applying in the background, niche sites included.

**When do you start applying?**
It doesn't matter. The product will be ready before then.
