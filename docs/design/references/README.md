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
