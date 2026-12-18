# Style references

Three outside systems we studied for the clean pass (December 2026). These are references, not our tokens: Rayume keeps paper, ink, mist, the ultramarine and Geist Sans + Geist Serif. What we took from them is in [`../README.md`](../README.md#shape-and-depth).

| Reference | What it's known for |
|---|---|
| [shadcn/ui](shadcn-ui.md) | Hairline-plus-whisper card shadow, one container radius, pill controls, quiet elevation |
| [Ramp](ramp.md) | Warm off-white canvas, flat white cards on borders, one accent kept for actions only |
| [Vercel](vercel.md) | Tight display tracking, a small type scale, depth from tonal value and hairline rings |

## What we took

- **Elevation:** a 1 px hairline plus a faint shade (`shadow-card`), and one lifted version for things that float (`shadow-float`). This replaced about 50 hand-written shadows.
- **Shape:** one container radius (`rounded-card`, 24 px, from shadcn), with pills kept for every control.
- **Flat actions:** no glow under the primary button, since the accent is enough (Ramp's rule).
- **A small type scale:** three heading sizes (`text-display`, `text-section`, `text-title`) instead of 21 clamps, and a smaller hero (Vercel and Ramp cap theirs at 64 px).
- **No decoration:** the blurred accent glows are gone. Colour sits only where it means something.

## What we left

- **Monochrome primaries:** our primary stays ultramarine.
- **Mono uppercase eyebrows (Vercel):** our copy rules ban tracked-out labels.
- **Small-radius rectangular buttons (Ramp, Vercel):** every control stays a pill.
- **Weight-based headings (shadcn's 600):** Geist Serif has one weight.

## Pass 1 results (2026-12-18): not enough

Pass 1 shipped the token cleanup above on `design/clean-system` (commit `46709bb`): 66 files and about 50 shadows, 7 radii and 21 heading sizes routed through shared tokens. Lint, types and the 45 unit tests passed. The landing page, `/templates`, `/login`, `/about` and `/legal` were checked at 1440 and 390 px in English and pt-BR.

The verdict was that it looked like the same site, just a little better. The layouts, the composition, the type voice and the interaction model didn't change, so the result read as a polish rather than a redesign. What we learned:

- Tokens standardize, but they don't change how the site feels. A redesign has to change composition, type and the product's flow, not only the surfaces.
- The fonts can change. The colours (paper, ink, mist, the ultramarine, the status colours) stay.

Pass 2 is a full UI/UX redesign built on top of these tokens.

## Pass 3 references (2026-12-18): free design tools

Two free MCP servers are now set up in Claude Code (user scope), so references come from real screens instead of defaults:

| Server | How it runs | What it's good for |
|---|---|---|
| **Made Good Designs** (`made-good-designs`) | Hosted at `https://madegooddesigns.com/inspiration/mcp`. No account or key. | `search_ui_screens`, `get_ui_flow` and `get_ui_screen_code`: 5,390 original screens across 272 patterns, each in 8 styles, with HTML and a DESIGN.md. Plus palettes, type scales and contrast checks. Free to adapt; credit "UI by Made Good Designs". |
| **Awwwards** (`awwwards`) | `npx -y awwwards-mcp@1.24.0`, a community MIT package, pinned and reviewed. Self-update is opt-in (`AWWWARDS_AUTO_UPDATE`) and left off. | Award-winning sites and their palettes and stacks. It leans toward agency showpieces, so it's of little use for a clean product UI. |

**The direction found:** Made Good Designs' *editorial* style ([board](https://madegooddesigns.com/inspiration/board/3gnjjeyfrymdiv)). It matches our palette almost one to one: warm paper, serif titles, ink text, 1px hairlines, small radii (6–10 px) and one accent used only for the main action. What makes it clean, compared with the pass-2 landing:

- No gradient blobs or glows. Depth is a hairline and a flat surface.
- A left-aligned hero with a dense, realistic product panel beside it, not a centred headline over colour.
- Real data everywhere: a stats band, feature cards with concrete detail, steps beside an artifact.
- One section layout: title on the left, a short line on the right, content below. The same card everywhere.
- The app follows the same grammar: a quiet sidebar, a serif page title and a greeting, stat cards, a hairline table and a board of compact cards.
