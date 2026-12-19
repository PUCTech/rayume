# Hero references (2026-12-19)

Notes for the landing hero (`frontend/app/[lang]/(home)/hero/`). Read from each live homepage (HTML and markup,
fetched 2026-12-19). Reference data only.

## What each one does

| Site | Headline | How it leads | How the product shows |
|---|---|---|---|
| **Granola** | "The AI notepad for back-to-back meetings" | The biggest type of the set: a serif at `clamp(68px,6vw,110px)`, `leading-[0.93]`, `max-w-[10ch]`. Two short lines of pitch, one button. | A real meeting note ("Q3 GTM sync") with a My notes / Enhanced toggle: the product's one idea (rough notes become good notes) shown as a before/after you can flip. |
| **Linear** | "Where your teams plan, build, and review software" | Each word is its own span with `--delay` stepping 0.03s from 0.2s: the headline arrives word by word, with a hard `<br>` where it should break. Two buttons. | The real app (sidebar, issues, an agent working on "Trip summary") under the headline, built in HTML, not a screenshot. |
| **Resend** | "Email for / developers" | Serif display (Domaine) at `6rem`, `leading-[100%]`, a forced break, left-aligned on desktop. One sentence of pitch, "Get started" plus "Copy agent prompt". | The headline itself is the hero; the product (code tabs per language) waits for the next section. |
| **Clerk** | "Auth infrastructure for humans and agents" | Hand-set breaks: `<br/>` then `<span class="whitespace-nowrap">` per phrase, so the lines never orphan at any width. | Product below the fold. |
| **Vercel** | "Agentic Infrastructure" | `text-heading-64`, `text-balance`, two words. The pitch is three short clauses that each expand into a line of detail. | Diagram of the deploy loop, not a screenshot. |
| **Notion** | "A shared brain for your team and agents." | One headline, one line, two buttons. | A desktop with a "New page" window, plus a launcher that opens the visitor's own AI (Claude, ChatGPT) with a prompt. |
| **Stripe** | "Financial infrastructure to grow your revenue." | A live counter ("Global GDP running on Stripe") above the headline, animated wave behind. | No product in the hero; proof is the number and the logo marquee. |
| **Supabase** | "Build in a weekend / Scale to millions" | Two `block` spans, the second in the accent: a before/after in the headline itself. | Below the fold. |

## Patterns worth taking

1. **Type leads, by a lot.** The strongest heroes (Granola, Resend) set the headline two to three times larger than
   anything else on screen, with tight leading (0.93 to 1.0). The product picture is quieter than the words.
2. **Breaks are set by hand.** Linear, Clerk and Supabase all force their line breaks (`<br>`, `block`, `whitespace-nowrap`
   per phrase) instead of trusting the browser.
3. **Word-by-word entrance**, short steps (30 to 50ms), starting around 0.2s.
4. **Show the one idea as a state change you can see.** Granola's My notes / Enhanced toggle is the best one: the
   product's whole promise in a before/after control. Linear shows the real app, not an illustration.
5. **One pitch line, one or two buttons.** Nobody stacks feature bullets in the hero.

## What Rayume takes

- A headline set much larger than before (Granola/Resend scale), serif, three hand-set lines per language, word by word
  (Linear), and one sentence of pitch.
- The product moment is Granola's toggle turned into ours: **one resume page and a switcher of jobs**. Master Resume,
  Nubank, iFood, Stripe: picking one rewrites the same facts for that job in place, bullets reorder and reflow, and the
  job's keywords are marked. It plays on its own (Master to Nubank first, the landing's story), and any visitor can
  take over. Every version uses only Lucas's facts from `story.ts`: the AI rewords and reorders, it never invents.
- The page is a real typeset sheet, rising from the bottom edge of the first screen like paper coming out of the
  fold, so it reads as a document, not a dashboard window, and never competes with the headline.
