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
