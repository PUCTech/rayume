# Resources: writing guides and blog posts

> Status: **current**. How to add a guide or a post to `/resources`, with care. Code: [`frontend/app/[lang]/resources/`](../../frontend/app/[lang]/resources/).
> Read with [`SYSTEM.md`](../design/SYSTEM.md) (Voice and copy, Typography, Motion) and [`../PROJECT.md`](../PROJECT.md).

A guide or a post is **data**: an `Article` object whose sections are JSX in plain elements plus the parts in `parts.tsx`. The pages decide how it looks. The writing never sets a class.

## Where things live

| File | What it holds |
|------|---------------|
| `content.ts` | The `Article` and `Section` types: the contract |
| `parts.tsx` | `Example`, `Note`, `Takeaways`, `Steps`, `DoDont`, `Checklist`, `Cite`. Each has its case in `markdown.ts` |
| `markdown.ts` | A guide or post as Markdown, for AI tools (`/resources/<slug>.md`). An element it doesn't know fails the build |
| `checklist.tsx` | How a `Checklist` ticks and remembers (localStorage) |
| `articles/<slug>.tsx`, `articles/pt-BR/<slug>.tsx`, `articles/index.ts` | One file per guide and its Portuguese version; `guides`, per language, in job-hunt order |
| `<slug>/page.tsx` | One static route folder per guide |
| `guide.tsx` | Builds a guide's page and metadata from its slug, links its neighbours |
| `posts/<slug>.tsx`, `posts/pt-BR/<slug>.tsx`, `posts/index.ts` | One file per post and its Portuguese version; `posts`, per language, newest first |
| `blog/[slug]/page.tsx` | One dynamic route for every post (static params from `posts`) |
| `page.tsx`, `path.tsx` | The index. `Path`: every guide as one numbered row, with what the reader has at the end, how much of its checklist is ticked, and one scene beside the list. Then `Phrases`, the five newest posts and the closing call |
| `phrases.tsx` | Messages to copy, with blanks in `[brackets]`. Each comes from a guide's section and links to it: change both together |
| `checks.ts` | Finds each guide's `Checklist`s, for the index. Every guide has at least one, the same in both languages (`checks.test.ts`) |
| `blog/page.tsx` | The blog: words only, every post by date with its line (`List`) |
| `cover.tsx` | The covers of the guides and the blog: its colour and its scene (`docs/design/SYSTEM.md`). Posts have none |
| `scenes.tsx` | The small loop on each cover, per language. Its figures come from the guide, so they change together |
| `article.tsx` | The one page every guide and post renders through. A guide (`art`) opens on its cover has its contents beside the text and ends on the next guide's cover; a post is one column of words |

## Guide or post?

| | Guide | Post |
|---|---|---|
| Purpose | The reference for one stage of the job hunt. Complete, sourced, kept up to date | One idea, one mistake, one opinion. Can be Rayume's own view or a finding |
| Length | 6 to 10 min, 1,300 to 2,300 words, 6 to 11 sections | 3 to 5 min, 500 to 950 words, 4 or 5 sections (more for a numbered list) |
| Tone | Calm and complete. Ends on something to do (often a `Checklist`) | Sharper, more opinion. Links back to the guide that goes deeper |
| Lives at | `/resources/{slug}` | `/resources/blog/{slug}` |
| Listed on | The index (all); the previous and next guide links | The blog page (all); the index (the five newest); the older and newer post links |

Guides are read in order. `guides` in `articles/index.ts` is that order: the index lists them in it, and each guide's "Next guide" link follows it; the last one hands over to the blog. Put a new guide where it falls in the job hunt (write, send, land).

A guide also needs its line in `path.tsx` (`ends`, both languages): what the reader has when they finish, not a summary.

## Add a guide

1. **Write `articles/<slug>.tsx`.** Export `article` (guides export `article`, posts export `post`).

   ```tsx
   import Link from "next/link";
   import type { Article } from "../content";
   import { Checklist, Cite, Example, Note } from "../parts";

   export const article: Article = {
     slug: "salary-research",
     title: "How to find out what a junior role pays",
     description: "Where real salary numbers for interns and juniors come from in Brazil and the US, and how to read them before an offer arrives.",
     updated: "2026-11-20",
     minutes: 7,
     author: "The Rayume team",
     sections: [
       {
         id: "why-know",
         title: "Know the number before they say it",
         body: (
           <>
             <p>
               A claim that needs a source, then its mark.
               <Cite n={1} />
             </p>
           </>
         ),
       },
       // ...
     ],
     sources: [{ title: "Page title as published", publisher: "Publisher", url: "https://example.org/the-page" }],
   };
   ```

2. **Add it to `articles/index.ts`** at its place in the hunt, not at the end by default:

   ```ts
   import { article as salaryResearch } from "./salary-research";
   import { article as salaryResearchPt } from "./pt-BR/salary-research";

   export const guides: Record<Lang, Article[]> = {
     en: [resumeGuide, githubProfile, atsChecklist, applications, interviewPrep, salaryResearch, firstOffer],
     "pt-BR": [resumeGuidePt, githubProfilePt, atsChecklistPt, applicationsPt, interviewPrepPt, salaryResearchPt, firstOfferPt],
   };
   ```

   Both lists hold the same slugs in the same order: see [Both languages](#both-languages).

3. **Add the route folder** `salary-research/page.tsx`, a copy of `resume-guide/page.tsx` with the slug changed. The slug in both lines must match the article's, or the build throws `No guide with slug "…" in articles/index.ts`.

   ```tsx
   import { Guide, guideMeta } from "../guide";

   export const metadata = guideMeta("salary-research");

   export default function Page() {
     return <Guide slug="salary-research" />;
   }
   ```

5. Optional: the footer's Resources column (`app/[lang]/footer.tsx`) lists three hand-picked guides (resume guide, ATS checklist, interview prep) and the blog. Change it only on purpose.

## Add a post

1. **Write `posts/<slug>.tsx`.** Same shape, exported as `post`:

   ```tsx
   import Link from "next/link";
   import type { Article } from "../content";
   import { Cite, Example } from "../parts";

   export const post: Article = {
     slug: "readme-before-resume",
     title: "Write the README before the resume line",
     description: "If you can’t explain a project in its README, the bullet about it won’t hold up in the interview either. A short case for writing them in that order.",
     updated: "2026-11-20",
     minutes: 3,
     author: "The Rayume team",
     sections: [
       // ...
     ],
     sources: [],
   };
   ```

   With no sources, leave `sources` out rather than passing `[]`; both render nothing.

2. **Add it to `posts/index.ts`, newest first** (the list's order is the order on the blog, and its first entry is the index's lead post):

   ```ts
   import { post as readmeFirst } from "./readme-before-resume";

   export const posts: Record<Lang, Article[]> = {
     en: [readmeFirst, englishResume, verbs, whyLatex, juniorMistakes, tailoring, firstResume],
     "pt-BR": [readmeFirstPt, englishResumePt, verbsPt, whyLatexPt, juniorMistakesPt, tailoringPt, firstResumePt],
   };
   ```

   No route folder: `blog/[slug]/page.tsx` prerenders every slug in `posts.en`. Add the Portuguese version too ([Both languages](#both-languages)).

3. **No cover.** Posts are words only. A new **guide** needs one: add its slug to `looks` in `cover.tsx`, with the colour of its hills, the colour of its sky and the ray that lives there.

## The Article fields

| Field | Rule |
|---|---|
| `slug` | Lowercase kebab-case, English, no dates, no stop-word padding: `first-offer`, `resume-verbs`. It's the URL, the key in `guides`/`posts`, and for guides the route folder and cover names. Never rename a published one: links break |
| `title` | Sentence case, no final full stop, no exclamation mark. It's the `h1`, the index card, and the tab and link-preview title (`{title} · Rayume`, or `· Rayume blog` for posts). See [one-word lines](#voice-and-copy) for wrapping |
| `description` | One or two sentences, **110 to 160 characters**. It's the lede under the title, the card text on the index and blog, and the meta description (search results cut around 155 to 160). Says what the reader gets, concretely. No "In this guide, we…" |
| `updated` | `YYYY-MM-DD`, read as a calendar day in UTC (`day()` in `article.tsx`), shown as "November 20, 2026". Bump it for a real content change, not a typo. On a post it's also the date the lists show, so if you bump it, move the post in `posts/index.ts` to keep newest first |
| `minutes` | Words in the sections divided by 200, rounded. The existing pieces sit at 180 to 230 words a minute. Count with the command below |
| `author` | As the byline shows it after "By". Every piece uses `"The Rayume team"`; keep it unless a named author is agreed |
| `sections` | `{ id, title, body }`. See below |
| `sources` | Optional. `{ title, publisher, url }`, in citation order. See [Sources](#sources-and-citations) |

```bash
# words in a piece's sections, roughly (tags stripped); divide by 200
sed -n '/sections:/,/sources:/p' frontend/app/[lang]/resources/articles/<slug>.tsx | sed 's/<[^>]*>//g' | wc -w
```

**Section `id`**: lowercase kebab-case, short, stable (people share `#anchors`; the `#` link beside each heading hands them out). Unique within the piece. Don't use `sources` (the Sources block takes it) or anything ending in `-h` (each heading gets `{id}-h`). Name it after the idea, not the position: `xyz`, not `section-5`.

**Section `title`**: sentence case, and it doubles as the contents entry, in a 14rem sidebar on desktop and a folded "On this page" list on phones. Keep it under about 50 characters so the contents reads as a list of the piece's argument. A numbered listicle post may number its titles (`"1. Misspelled tech names"`).

## Elements and parts

Articles render through Tailwind Typography (`prose prose-rayume`, coloured from the tokens in `globals.css`), the same plain document look as the legal pages. The parts below follow it: ruled with hairlines, never cards, fills or coloured side bars.

**Plain elements**, as listed in `content.ts`: `p`, `h3`, `ul`, `ol`, `li`, `strong`, `em`, `a`, `blockquote`, `table` (with `thead`, `tbody`, `tr`, `th`, `td`), `code`. The section title is the `h2`; inside a body, use `h3` only (the prose styles nothing deeper). Wrap a body in a fragment `<>…</>`.

- **Never set `className` or `style`** in the writing. If something needs a new look, it needs a new part, which is a design change, not a writing one.
- **Links inside the site use `next/link`**: `<Link href="/resources/ats-checklist">ATS checklist</Link>`. Lint fails on a plain `<a>` to a site page (`@next/next/no-html-link-for-pages`). Link guides and posts to each other wherever one goes deeper; the house pattern is a short phrase as the link text, never "click here".
- **External links** go in `sources` with a `<Cite>`, not inline `<a>`. If an inline external link is truly needed, `https://` only, to the page itself (no shorteners, no tracking parameters).
- `strong` for the label at the start of a list item (`<strong>Photo:</strong> out.`); `em` for one word of stress, rarely; `code` for file names, repo names, commands and things a reader would type (`Firstname-Lastname-Resume.pdf`, `jakegut/resume`).
- `blockquote` for a quote long enough to stand alone, with its `<Cite>` inside.
- `table` for real comparisons with two or more columns of data (the CLT vs PJ table in `first-offer`). It scrolls sideways inside itself on phones; keep it to three or four short columns.
- In JSX text, use `’` and `“ ”` (typographic quotes), as every piece does. A plain `'` in JSX text is a lint error.

**The parts** (`import { … } from "../parts"`). Their looks belong to the design pass; their props stay.

## Sources and citations

- **Only real URLs you have opened** and read, that say what you claim. Never a URL from memory, a search snippet or a model's suggestion. If you can't open it, it isn't a source.
- Prefer the primary source: the law on Planalto, the company's own docs (GitHub Docs, Greenhouse Support), the survey's publisher (NACE). A secondary report is fine when the original isn't public; name both (`"LinkedIn, copy hosted by Cal State LA"`).
- `title` is the page's own title; `publisher` the organization. Each URL appears once in `sources` (the list is keyed by URL).
- **Numbering**: `n` is the source's 1-based position in `sources`, and the mark links to `#source-{n}`. Number in order of first citation, and reuse a number when you cite the same source again. Re-number everything if you insert a source in the middle.
- **What needs a source**: every number, percentage, date, law, quote, and every claim about how a named product or company behaves (an ATS, a job site, an employer). Quote the exact words, translated in the text if needed, Portuguese kept when the wording matters.
- **What doesn't**: advice and judgment ("Cut the weakest bullet. Don't shrink the font."), and examples the piece made up, which must read as examples.
- **Unsourced claims are softened**: "usually", "in our experience", "most recruiters we've read". Never invent a statistic, and never pass off a guess as a finding.
- When a popular claim is shaky, say so and why, as the 7.4-seconds section in `resume-guide` does. That candour is the voice.

## Voice and copy

From [`SYSTEM.md`](../design/SYSTEM.md), applied to long form:

- **English first, then pt-BR**, written for a Gen Z student or junior dev hunting a first tech job. Brazilian terms (estágio, CLT, PJ, monitoria) stay in Portuguese and are explained once in the English version.
- **Plain and direct.** Second person, short sentences, the advice first. "Put education first while you're still in school." Not "It is generally recommended that…".
- **A little sassy about competitors and bad advice, never about the reader.** "Plenty of blogs garble it." Fine. Mocking someone for a 30-item skills list is not.
- **No exclamation marks. No filler lines** ("Let's dive in", "In today's competitive market", "Great question"). Every paragraph either teaches, proves or tells the reader what to do.
- **Specific beats adjective.** "From 900 ms to 180 ms", "2nd of 48 teams". Examples use believable, specific details (a PUC-SP course project, a São Paulo fintech estágio).
- **Sentence case** for titles, section titles, `h3`, labels.
- **Brazil and the US** wherever the answer differs (photos, documents, contracts, file formats, Gupy vs Greenhouse). Say which country each rule is for.
- **No one-word lines.** `globals.css` balances headings and sets `pretty` on text; don't fight it. When a title wraps, the **shorter phrase goes on top**. If balance leaves the top line longer, glue the words that must stay together with a non-breaking space so the break falls at the phrase boundary. In a title string, ` `, as `first-offer` does:

  ```ts
  title: "Your first offer: read it, then negotiate it",
  ```

  In JSX text, write `{" "}` between the words. Check the result at both 1440 and 375.
- **Rayume only as it is.** Try the feature before writing a sentence about it. What is shipped is fact; anything else is never written as something the reader can use today. One mention of Rayume per piece, where it's relevant (a comparison of tools has more); every page already ends with the call to try it.

## Both languages

Every guide and post ships in English and Portuguese: `/resources/x` reads the same slug in either language (`?lang=pt-br`, the cookie or the browser picks) from `guides[lang]` or `posts[lang]`, and a missing translation breaks the page. The Portuguese file sits in `pt-BR/` under the same name, spreads the English one and overrides only the words:

```tsx
import { article as en } from "../salary-research";

export const article: Article = { ...en, title: "…", description: "…", author: "Time do Rayume", sections: [ /* same ids, translated */ ] };
```

- `slug`, `updated`, `minutes` and `sources` come from the English file, so a date bump or a new source lands in both. Keep each section's `id` and every `Checklist` item's `id` (a reader's ticks are stored under them).
- Internal links go to `/resources/…`, the same as in English: the reader stays in their language. Sources stay as they are, in their own language; the parts' labels (Antes, Depois, Dica, Fonte) translate themselves.
- Write it as a Brazilian would say it, not word for word: gender-neutral about the reader ("quem lê", "a pessoa"), and no article before a company name ("a Gupy" is how people say it; "o Google" too). Lines a reader would paste into an English resume stay in English.
- A content change to one language changes the other in the same PR.

## Scope guardrails

Rayume is candidate-only (see [`direction.md`](../direction.md#decisions)). A piece can *explain* how applicant tracking systems or job sites work; it never presents Rayume as doing what's out of scope:

- no job board or job listings, no "jobs we found for you";
- no ATS scoring or "your resume scores 87%", ours or anyone's offered as a product;
- no auto-apply, no scrapers or job alerts;
- no pricing, plans or "free for now". The one exception is a comparison of tools (`resume-tailoring-tools`): other companies' prices come from their own pages, opened that day and dated in the text, Rayume's own price is only a link to `/pricing`, and the piece says we make Rayume and when to pick something else;
- no recruiter-side tools.

If a topic heads there, flag it to the team instead of writing it.

## Before you open a PR

From `frontend/`:

- [ ] `npx tsc --noEmit` passes.
- [ ] `npm run lint` has no errors (CI fails only on errors), and `npm run build` succeeds (CI runs both; the build also catches a missing guide slug).
- [ ] Viewed at **1440 px and 375 px** in `npm run dev`: the title, every section title and the index card have no one-word lines; tables don't push the page sideways.
- [ ] The contents (sidebar and the phone's "On this page") read as a list of the argument, in order.
- [ ] Every `Checklist` `id` is unique site-wide; ticking, Start over and a reload all work.
- [ ] Every in-site `Link` lands on a real page; every source URL opens and says what it's cited for; every `Cite n` points at the right source.
- [ ] With reduced motion on (macOS: Accessibility, Display, Reduce motion), `Example`s and checklists show their finished state.
- [ ] The piece shows where it should: the guide in its place in the `/resources` list and in the next/previous chain; the post first on `/resources/blog`.
- [ ] `description` is 110 to 160 characters; `minutes` matches the word count; `updated` is today.
- [ ] No claim about an unbuilt Rayume feature; nothing out of scope.

Then open a pull request ([how we work](../PROJECT.md#how-we-work)): `feat(resources): add the salary research guide`.
