# Rayume Design System

> Status: **superseded in part.** The current look is the editorial system in [`SYSTEM.md`](SYSTEM.md) (December 2026), which wins wherever the two disagree: colours in use, glass, the hero, motion and components. This file still holds the rules on behaviour, accessibility, i18n, voice and the history of earlier passes. It will be rewritten from SYSTEM.md.
> Stack: Next.js 16, Tailwind CSS 4, Geist Sans + Geist Serif. Product context: [`../PROJECT.md`](../PROJECT.md).

![The landing page hero: serif headline on cream, vermilion button, a glass-bezel resume with the lens](images/hero.png)

**The idea in one line:** warm paper, navy ink and one loud ultramarine, with Apple-style liquid glass where there is colour behind it to bend. Sophisticated enough to trust with your career, modern enough for a Gen Z job hunter.

## Contents

1. [Principles](#principles)
2. [Colour](#colour)
3. [Typography](#typography)
4. [Layout](#layout)
5. [Responsive](#responsive)
6. [Surfaces: liquid glass](#surfaces-liquid-glass)
7. [Shape and depth](#shape-and-depth)
8. [Components](#components)
9. [Motion](#motion)
10. [Voice and copy](#voice-and-copy)
11. [Accessibility](#accessibility)
12. [Assets](#assets)
13. [How it is built](#how-it-is-built)
14. [Do and don't](#do-and-dont)

---

## Principles

| | Principle | In practice |
|---|---|---|
| 1 | **Paper first** | The page is cream paper (`paper`). Navy (`ink`) does the talking. Ultramarine is a highlighter, not a wallpaper, except in the one band built to show it off. |
| 2 | **One loud thing per screen** | Each section has a single star: the lens in the hero, the glass cards in the band, the PDF in the steps. Everything around it stays quiet. |
| 3 | **Glass needs something to bend** | Liquid glass only goes over colour or content (the nav while scrolling, cards on ultramarine). Glass on flat cream is just a grey box. |
| 4 | **Show the real thing** | Resumes are real LaTeX renders of a real (fictional) person, never lorem ipsum or grey bars. |
| 5 | **Alive, but calm** | Motion answers the user (the lens follows the cursor, the nav reacts to scrolling, demos play when they scroll into view). The only ambient loop is the ocean in the ultramarine band: slow, low contrast, behind glass (and the deep water on `/connect`, the page that links an AI app, where the words sit straight on the water). |
| 6 | **Accessible by default** | Every text pairing passes WCAG AA. Every effect has a reduced-motion fallback. |

---

## Colour

![The six brand colour tokens and the six status tokens, with their contrast ratios](images/palette.svg)

All colours are Tailwind theme tokens in `frontend/app/globals.css` (`@theme`): six brand tokens and six [status tokens](#status-colours). Use the token names, never raw hex: `bg-paper`, `text-ink`, `bg-mist`, `bg-accent`, `bg-accent-deep`, `text-accent-text`, and for status only `error`, `error-text`, `warning`, `warning-text`, `success`, `success-text`. Opacity modifiers work as usual (`text-ink/65`, `bg-accent/15`); text never goes below `ink/65`, which is AA on paper, mist and surface.

The accent is **ultramarine**, picked in November 2026 over vermilion, cobalt, violet, emerald and magenta. It replaced vermilion, so older screenshots in this doc still show the vermilion version; the layout and rules are the same.

| Token | Hex | Use it for | Never use it for |
|---|---|---|---|
| `paper` | `#F4F0EA` | Page background, light text on `ink` | Cards on paper (no contrast) |
| `ink` | `#161B22` | All body text, headings, dark panels, ticks, secondary buttons | Large decorative fields, text on `accent` (2.6:1 fails) |
| `mist` | `#E9E3D9` | Alternate sections (templates), step cards | Text |
| `accent` | `#4338F5` | The accent band, glows, the lens, large numerals, outlines | Navy text on top (2.6:1 fails); use white |
| `accent-deep` | `#271BF4` | Primary buttons, badges, accent ticks, anything with **white text on it** | Large areas (looks heavy) |
| `accent-text` | `#180BEA` | Small accent text on paper (labels, links, skill names), focus rings | Backgrounds |

The ocean in the band reads four shades derived from these tokens (`--ocean-deep`, `--ocean-shade`, `--ocean-mid`, `--ocean-light` in `globals.css`), so changing the three hex values above recolours the whole site.

### Why three ultramarines

The base shade is the brand. The two deeper ones keep contrast for small text and for white text on solid fills:

| Pair | Ratio | Passes AA for |
|---|---|---|
| `ink` on `paper` | 15.2 : 1 | All text |
| `ink` on `mist` | 13.6 : 1 | All text |
| white on `accent` | 6.7 : 1 | All text (that is why the accent band uses white text) |
| `ink` on `accent` | 2.6 : 1 | Fails, never use |
| white on `accent-deep` | 8.2 : 1 | All text (buttons) |
| `accent-text` on `paper` | 8.1 : 1 | All text |
| `accent` on `paper` | 5.9 : 1 | All text |
| white on dark glass over `accent` | 5.9 : 1 | All text (the band's cards) |

### Status colours

Errors, warnings and successes get two shades each, the same split the accent has: a base for fills, icons, rings, borders and tints, and a deeper `-text` shade for words. Tints are opacity on the base (`bg-error/15`), never separate tokens. Info adds no colour: it is the ultramarine.

| Token | Hex | Use it for |
|---|---|---|
| `error` | `#C2362B` | Destructive buttons (white text on it), error icons, field rings and borders, tints (`bg-error/15`) |
| `error-text` | `#9A1F1A` | Error messages and labels on paper, mist, white, or on an error tint |
| `warning` | `#B26A00` | Warning icons, borders, tints (`bg-warning/15`). **Never under white text** |
| `warning-text` | `#7A4700` | Warning text on paper, mist, white, or on a warning tint |
| `success` | `#1E7B52` | Success icons, ticks, borders, tints (`bg-success/15`), solid fills with white text |
| `success-text` | `#135C3C` | Success text on paper, mist, white, or on a success tint |
| info | `accent` / `accent-text` | Neutral notices and tips: `bg-accent/10` with `accent-text` |

Brick red, ochre and pine are the warm, slightly muted relatives of paper and navy. None is as saturated as the ultramarine, so the accent stays the one loud thing, and the red is deeper and browner than the old vermilion accent so it doesn't read as brand.

Contrast (WCAG ratio, tints composited over the surface named):

| Pair | Ratio | Verdict |
|---|---|---|
| white on `error` / `success` | 5.45 / 5.24 : 1 | All text (solid fills) |
| white on `warning` | 4.24 : 1 | **Fails** for text, hence never under white |
| `error` / `warning` / `success` on paper | 4.80 / 3.73 / 4.61 : 1 | Icons and borders (3:1) |
| `error` / `warning` / `success` on mist | 4.27 / 3.32 / 4.10 : 1 | Icons and borders (3:1) |
| `error-text` on paper / mist / white | 7.16 / 6.37 / 8.12 : 1 | All text |
| `warning-text` on paper / mist / white | 6.78 / 6.03 / 7.70 : 1 | All text |
| `success-text` on paper / mist / white | 7.05 / 6.27 / 8.00 : 1 | All text |
| `error-text` on `error/15` over paper / mist · `/12` over white | 5.75 / 5.17 · 6.79 : 1 | All text (the message pattern) |
| `warning-text` on `warning/15` over paper / mist · `/12` over white | 5.70 / 5.14 · 6.64 : 1 | All text |
| `success-text` on `success/15` over paper / mist · `/12` over white | 5.79 / 5.21 · 6.80 : 1 | All text |
| `error-text` on `error/20` over paper / mist / white | 5.35 / 4.80 / 5.99 : 1 | All text |
| `warning-text` on `warning/20` over paper / mist / white | 5.36 / 4.86 / 5.99 : 1 | All text |
| `success-text` on `success/20` over paper / mist / white | 5.44 / 4.88 / 6.09 : 1 | All text |
| `error-text` on `error/25` over paper / mist / white | 4.97 / **4.49** / 5.53 : 1 | Fails on mist |
| `warning-text` on `warning/25` over paper / mist / white | 5.04 / 4.59 / 5.62 : 1 | All text, barely on mist |
| `success-text` on `success/25` over paper / mist / white | 5.07 / 4.58 / 5.65 : 1 | All text, barely on mist |
| `ink` on `error/15` / `warning/15` / `success/15` over paper | 12.25 / 12.82 / 12.51 : 1 | All text |

Rules:
- A status colour only ever means its status. Never decoration, never a brand moment, never a chart series.
- Colour is never the only signal: every status comes with an icon or words (and `sr-only` text where an icon stands alone).
- One pattern for a message: a tint of the base (`/15` on paper or mist, `/12` on white) with the `-text` shade for the words and the base for the icon. No border needed. **Never go past `/20` under text**: `error-text` on `error/25` over mist is 4.49:1.
- An inline field error is `error-text` text under the field and a 2px `error` ring on the field in place of the focus ring's colour.
- Solid fills with white text: `error` (a destructive confirm) and `success` only. A warning is never a solid fill.
- Info is ultramarine, so a page should rarely show info next to a primary button; prefer plain `ink/65` text for low-stakes hints.
- Status never uses glass, and status shadows stay navy.
- Status colour is absent from a calm screen. It does not join the 60/30/10 split below.

### Dark mode (flagged)

Off unless `NEXT_PUBLIC_FLAG_DARK_MODE=true` (read only in `frontend/lib/flags.ts`, listed in `frontend/.env.example`). With it off nothing renders differently. With it on, the site follows the system (`prefers-color-scheme`); there is no toggle, since this is a developer flag. An inline script in `app/[lang]/layout.tsx` sets `data-theme` on `<html>` before the first paint and follows system changes. To check dark without changing your OS, emulate the colour scheme in DevTools (Rendering → `prefers-color-scheme: dark`).

Components adapt through the tokens: `[data-theme="dark"]` in `globals.css` redefines them, so no `dark:` classes. Two tokens exist for this and are white in light mode: `surface` (cards, inputs, menus: use it instead of `bg-white`) and `on-ink` (text on an `ink` fill: use it instead of `text-white` there). `bg-white` stays only for real sheets of paper (resume thumbnails, the PDF pages). A part that must keep its light look in dark mode (the lens, the closing ink panel, the scrim on the auth photo) carries `data-theme="light"`, which puts the light tokens (and the light band and glass variables) back for its subtree.

Dark is designed for dark, not inverted from light: the ground is a near-neutral charcoal with a trace of the paper's warmth (the greys the OS uses for its own dark windows), text is a neutral off-white rather than cream, the ultramarine is a little softer, and the accent band becomes night water instead of the brightest thing on the page.

| Token | Light | Dark | Note |
|---|---|---|---|
| `paper` | `#F4F0EA` | `#171615` | Warm-neutral charcoal, not navy |
| `ink` | `#161B22` | `#EDEBE8` | Neutral off-white; an `ink` fill becomes a light pill |
| `mist` | `#E9E3D9` | `#201F1D` | Raised a step |
| `surface` | `#FFFFFF` | `#2A2927` | Raised two steps |
| `on-ink` | `#FFFFFF` | `#171615` | Text on `ink` |
| `accent` | `#4338F5` | `#655EFF` | Lifted for 3:1 on the ground; white on it 4.57 : 1 |
| `accent-deep` | `#271BF4` | `#4A42F0` | Softer so buttons don't buzz on dark; white on it 6.3 : 1 |
| `accent-text` | `#180BEA` | `#AAA5FF` | Also the focus ring |
| `error` / `error-text` | `#C2362B` / `#9A1F1A` | `#D0443A` / `#FF9C92` | |
| `warning` / `warning-text` | `#B26A00` / `#7A4700` | same / `#F2BC63` | |
| `success` / `success-text` | `#1E7B52` / `#135C3C` | `#228457` / `#6FD3A2` | |

Not tokens, but they follow the theme in `globals.css`:

- **The band** paints `--ocean-sea` (the `accent` in light, `#2A23A6` in dark), and its ocean shades drop with it. White text on it is 11 : 1.
- **Glass** drops its tint to white 6% (`--glass-tint`), scales its white rims and inner glow by `--glass-edge` (1 in light, 0.3 in dark), and lowers its backdrop saturation (`--glass-sat`, 115% in dark) so it doesn't turn neon over the band.
- Shadows stay navy. With the flag on, the phone browser bar follows the system (`themeColor` in `app/[lang]/layout.tsx`).

Checked pairs, all passing: `ink` on paper / mist / surface 15.2 / 13.8 / 12.2; `ink/65`, the faintest text allowed, on them 5.1 / 4.9 / 5.4 (dark mode: 7.0 / 6.6 / 6.1); `accent-text` 8.2 / 7.5 / 6.6; `accent` (large text, UI) 4.0 / 3.6 / 3.2; the `-text` shades at least 7.2 on any surface and 5.9 on their `/15` and `/20` tints; status bases at least 3.1 on any surface; white on `error` 4.60 and `success` 4.66; `on-ink` on `ink` 15.2.

### Proportions

```mermaid
pie showData
  title Rough share of the screen
  "paper (background)" : 60
  "ink + mist (text, panels, sections)" : 30
  "ultramarine (accents, one band)" : 10
```

---

## Typography

Two families from Vercel's [Geist](https://vercel.com/font), installed from the `geist` npm package (Geist Serif is not on Google Fonts yet):

| Role | Family | Import | Where |
|---|---|---|---|
| Display | **Geist Serif Regular** | `import { GeistSerifRegular } from "geist/font/serif/regular"` | `h1`, `h2`, the wordmark, large numerals, the glass card quotes |
| Text | **Geist Sans** | `next/font/google` in `layout.tsx`, exposed as `font-sans` | Everything else |

Geist Serif ships one weight (400) and no italic. Emphasis comes from **size and colour, never from fake bold or slanted text**.

### Scale

| Name | Class | Size | Line height | Tracking |
|---|---|---|---|---|
| Display (hero `h1`) | `text-display` | 40 to 84 px | 0.96 | `-0.035em` |
| Section (`h2`, page `h1`, the closing panel) | `text-section` | 34 to 52 px | 1.02 | `-0.03em` |
| Title (auth, onboarding, smaller page titles) | `text-title` | 28 to 36 px | 1.08 | `-0.02em` |

The three heading sizes are tokens in `globals.css` (`--text-display`, `--text-section`, `--text-title`), each with its line height and tracking. Never write a new `text-[clamp(...)]` for a heading: pick one of the three.
| Card quote | `text-[22px] sm:text-2xl` (serif) | 22 to 24 px | `leading-snug` | default |
| Lead | `text-[19px]` / `text-lg` | 18 to 19 px | `leading-[1.55]` | default |
| Body | `text-[15px]` | 15 px | `leading-relaxed` | default |
| Small | `text-sm` / `text-[13px]` | 13 to 14 px | default | default |

Rules:
- Headings are **sentence case**. No all-caps labels, no tracked-out eyebrows.
- Do **not** colour or italicise a single word in a headline. The headline is set in one colour.
- Keep lines under ~75 characters: `max-w-[34rem]` for lead paragraphs, `max-w-xl` for section intros.
- **No one-word lines.** A heading or paragraph must never wrap onto a line holding a single word. `globals.css` sets `text-wrap: balance` on headings and `pretty` on text; don't override it. When a heading wraps, the shorter phrase goes on top: if balance leaves the top line longer, break it by hand at a phrase boundary ("How to prepare / for a tech interview"), never mid-phrase.

---

## Layout

```mermaid
flowchart TB
  nav["Glass nav (sticky, floating pill)"]
  hero["Hero · paper · text left, lens right"]
  band["Ultramarine band · white text · dark glass cards over an animated ocean"]
  how["How it works · paper · heading row, three mist step cards that play when seen"]
  ed["Editor · mist · a real render with a bullet being edited and Rayume's rewrite"]
  why["Comparison · paper · table, Rayume row first"]
  cta["Closing panel · ink · ultramarine glow from below"]
  foot["Footer · paper · brand + four columns"]
  nav --> hero --> band --> how --> ed --> why --> cta --> foot

  style band fill:#4338F5,color:#FFFFFF,stroke:#4338F5
  style ed fill:#E9E3D9,color:#161B22,stroke:#E9E3D9
  style cta fill:#161B22,color:#F4F0EA,stroke:#161B22
  style hero fill:#F4F0EA,color:#161B22
  style how fill:#F4F0EA,color:#161B22
  style why fill:#F4F0EA,color:#161B22
  style foot fill:#F4F0EA,color:#161B22
  style nav fill:#FFFFFF,color:#161B22
```

| Token | Value | Notes |
|---|---|---|
| Container | `mx-auto max-w-6xl` | 72 rem (1152 px) for every section |
| Gutter | `px-4 sm:px-6` | 16 px on phones, 24 px from `sm` |
| Section rhythm | `py-28 lg:py-36` | 112 px, 144 px on desktop |
| Hero grid | `lg:grid-cols-[1.08fr_0.92fr]` | Text slightly wider than the visual |
| Section header | `grid lg:grid-cols-2 lg:items-end` | Heading left, short intro right (`lg:justify-self-end`). Content goes full width below, so no column is left empty |
| Card grids | `md:grid-cols-2`, `lg:grid-cols-3` | Grids always start at `grid-cols-1` so they shrink on phones |

Alignment is **left** everywhere except the closing panel, which is centred because it is a single call to action. Backgrounds alternate paper, ultramarine, paper, mist, paper, ink, paper, so each section reads as its own sheet.

---

## Responsive

The landing page is the reference: check it at 320, 375, 768, 1024 and 1440 px before shipping a page. The project's [`responsive-design` agent](../../.claude/agents/responsive-design.md) applies the general rules; this section is what Rayume adds on top.

| Phone hero, first screen | Mobile menu | Comparison on a phone |
|---|---|---|
| ![The phone hero: title, pitch, the chat story mid-rant, both buttons, all on the first screen](images/phone-hero.png) | ![The nav's mobile menu open under the pill](images/phone-menu.png) | ![The comparison as a compact matrix with short headings](images/phone-compare.png) |

### Rebuild for the phone, keep desktop as it is

Don't squeeze a desktop composition until it fits. When a section doesn't work on a phone, build a phone version that does the same job and keep the desktop one untouched. Render both and switch with `lg:hidden` / `max-lg:hidden`, so neither leaks into the other.

| Section | Desktop (`lg` and up) | Phones and tablets |
|---|---|---|
| Hero visual | The lens over the notes (`lens.tsx`) | A short story between the pitch and the buttons (`hero-phone.tsx`) |
| Comparison | Full table with a one-liner per tool | One compact matrix: Rayume's row outlined first, four marks per tool under short headings, no one-liners |
| Nav links | Inline in the pill | Menu button under `md`, panel under the pill (`nav.tsx`) |
| Footer | Brand plus four columns in one row | Brand on its own row, columns below (five in a row only from `lg`) |

`lg` (1024 px) is the switch for compositions; `sm` and `md` only adjust spacing and grids.

### The first screen

On a phone the hero's title, pitch, visual and both buttons must all be visible without scrolling, from 320×568 to 430×932. What makes it fit:

- Phone-sized type and spacing: the title drops to `clamp(2.5rem,…)` (two lines, not three), the pitch to 17 px, `pt-8` above it and `mt-5`/`mt-6` between blocks.
- The buttons sit side by side from 360 px (`min-[360px]:flex-row`, `flex-1`, `px-4`).
- The visual is sized from the screen height, steeply: `h-[clamp(5.5rem,41.7svh-9.3rem,14rem)]` is about 88 px on a 568 px phone, 200 px on 844 px, capped at 224 px. Use `svh`, so the browser's toolbar can't push the buttons off.
- Anything inside a shrinking box fills it and clips (`top-3 bottom-0 overflow-hidden`), with the text anchored to the bottom so the newest line stays visible.

Measure it: the hero buttons' bottom edge must sit inside the viewport at each of those sizes.

### Less text beats sideways scrolling

Nothing on a page scrolls sideways at any width. When a table or row doesn't fit, take text out on phones instead of adding a horizontal scroller: the comparison drops its one-liners and uses short headings (`ATS`, `Writes`, `Tailors`, `No code`) with the full criterion in an `<abbr title>`. Columns narrow a little below 360 px so names like "Google Docs" stay on one line.

### Touch

- Inputs and the code editor use 16 px text below `sm`: anything smaller makes iOS zoom the page on focus.
- Filter chips and pill buttons grow to 44 px tall on touch screens only (`pointer-coarse:`), so desktop keeps its tighter rhythm.
- Tailwind v4 already applies `hover:` only on devices that can hover; don't wrap it again.
- Use `dvh`/`svh` for full-height layouts, not `vh`.

### Motion on a phone: a story, not decoration

The phone hero tells the product in one loop instead of showing a static picture. Its techniques are reusable:

- **Typewriter.** Characters revealed by a timer chain (faster for a rant: four characters every 22 ms), a blinking caret while typing.
- **Turn-taking cards.** The card whose turn it is comes to the front at full size; the other sinks to `scale-[0.93]` and 75% opacity. Swap with a 500 ms transition on scale, opacity and `z-index`.
- **Text flying up.** Messages sit on the bottom edge and grow upward. Each new line would jump the stack, so a `ResizeObserver` plays the jump back as a 240 ms slide with a 1.5 px blur (FLIP); fast typing reads as a flood of text.
- **Highlights.** A `<mark>` whose background sweeps from `bg-size-[0%_100%]` to `100%` in `accent/20`. Set `bg-transparent` too, or the browser's yellow `<mark>` fill shows through.
- **Camera moves.** On a small screen zoom far in (4.6× on a name, 3.4× on a section), ease every move in and out (`cubic-bezier(0.65,0,0.35,1)`) with a hold between moves, and add a motion blur on a wrapper that peaks mid-move (3 px) and is 0 on every hold. Aim points come from the PDF (fractions of the page) and are converted to the `object-contain` box at run time. Zoom a vector (`classic.svg`), never a PNG.
- Decorative stories are `aria-hidden`, and reduced motion shows the final frame, still.

### Gotchas we hit

- A pinned (`sticky`) table column needs an opaque background, and that background paints over neighbouring rows' shadows: the highlighted row's glow lost a rectangle. Pin nothing that sits next to a shadow; on phones, rebuild the table instead.
- Fixed `max-width` transitions finish early when the guess is bigger than the content. Animate `grid-template-columns: 0fr → 1fr` (or rows) to reach the real size.
- In `next dev`, edits to `globals.css` sometimes never reach the browser. If a new token or keyframe is missing, restart the dev server and delete `.next/dev`.

---

## Surfaces: liquid glass

![Glass cards on the vermilion band over the animated ocean, with the compact nav bending the headline behind it](images/band.png)

Two Tailwind utilities, defined with `@utility` in `globals.css`:

```html
<div class="glass rounded-card p-6">…</div>        <!-- light glass, on colour or content -->
<a class="glass glass-dark rounded-full …">…</a>   <!-- on dark panels -->
```

### Anatomy

```mermaid
flowchart LR
  A["Backdrop<br/>(whatever is behind)"] --> B["blur 10px + saturate 190%"]
  B --> C["Refraction<br/>SVG displacement map<br/>(Chromium only)"]
  C --> D["Tint<br/>white 22% (dark: 7%)"]
  D --> E["Inner glow<br/>inset shadows, top highlight"]
  E --> F["Specular rim<br/>1px gradient hairline,<br/>bright top-left and bottom-right"]
  F --> G["Drop shadow<br/>soft, navy-tinted"]
```

- **Refraction** comes from `<Refraction />` in `lens.tsx`: it injects the SVG filter `#lg-refract` and sets `data-refract` on `<html>` in Chromium, where `backdrop-filter: url()` works. Safari and Firefox keep the plain blur instead of losing the backdrop.
- **Prism glass** (`glass-prism`, in `prism.css`) goes over `glass` on the nav pill and its phone menu, the four band cards, the About page's team cards, the hero's "See the templates", the lens toggle and "Get the extension": an uneven rainbow rim, pink light from the top left and cyan from the bottom right, a lighter 4px blur (bent through `#lg-refract` in Chromium) and no cursor light. Only there: everywhere it read as too much. On paper it keeps the white frosting so text stays readable.
- **Readability over busy colour:** when glass carries text over ultramarine or ink (the compact nav), raise the tint: `bg-paper/75!`.

| Use glass | Don't use glass |
|---|---|
| The nav (content scrolls under it) | Cards on flat paper (use `bg-mist` or white) |
| Cards and chips on the ultramarine band | Body text containers on paper |
| Frames around real content (the lens bezel) | Stacked glass on glass |
| Secondary buttons over colour (`glass glass-dark` on ink) | Anything that needs to be read at small size over a busy image |

---

## Shape and depth

![Corner radius scale](images/radii.svg)

The clean pass (December 2026) took what makes shadcn/ui, Ramp and Vercel feel clean, kept our colours and fonts, and turned it into a handful of tokens every page uses. The references are in [`references/`](references/README.md).

- **Everything interactive is a pill** (`rounded-full`): buttons, chips, filter tabs, the nav.
- **One container radius:** `rounded-card` (24 px) for cards, panels, dialogs and big frames. Inside them, `rounded-2xl` for nested panels and `rounded-xl` for thumbnails. No other arbitrary radius.
- **Elevation is a hairline plus a whisper**, never a drop shadow:
  - `shadow-card`: a 1 px ink hairline and a 1–2 px navy shade. Cards and controls on paper.
  - `shadow-float`: the same hairline with a soft navy lift. Menus, dialogs, drawers, the product shots.
  - Don't add `ring-1 ring-ink/…` next to them: the hairline is already in the shadow. Both follow dark mode (the hairline is mixed from `ink`).
- **Buttons are flat.** No glow under the primary; it changes tone on hover (`hover:bg-accent-hover`).
- **No decorative glows.** The big blurred accent blobs are gone. Colour lives in the ocean band, the auth photo and the `/connect` page, which is where glass stays.

---

## Components

All live in `frontend/app/`. Copy the class strings; they are the spec.

### Nav (`nav.tsx`)

| Expanded (top of page) | Compact (scrolling down) |
|---|---|
| ![Expanded nav](images/nav-expanded.png) | ![Compact nav](images/nav-compact.png) |

```mermaid
stateDiagram-v2
  [*] --> Expanded
  Expanded --> Compact: past 160 px and 32 px further down
  Compact --> Expanded: 120 px back up, or near the top
  note right of Compact
    mark only, 4 links, Start free
    glass tint bg-paper/75
    300 ms ease-out
  end note
```

The hysteresis (32 px down, 120 px up) is deliberate: small trackpad flicks never toggle it.

Signed in, the user's photo (`picture_url`, or their initials) replaces "Sign in" and "Start free" and opens `/home`; the mobile menu drops "Sign in". The app sidebar's account uses the same photo (`app/[lang]/user-photo.tsx`).

### App shell (`resumes/shared.tsx`)

The signed-in pages (`/home`, `/resumes`, `/jobs`, `/settings/experience`, `/settings/profile`, `/settings/apps`, `/settings/account`) share `AppShell`, set by their layouts. The editor and `/resumes/new` keep their own bars. Rebuilt on 2026-12-14 from the signed-in screens of 20 unicorns ([the references](#dashboard-references-20-unicorns)).

- **Frame:** the sidebar sits on paper, and the page on a raised white panel beside it (`rounded-card` and `shadow-float`), the frame Linear, Notion and Vercel use. On a phone the panel is the whole screen.
- **Sidebar, top to bottom:** the brand (linking to the landing), Search (opens the command menu, shows `⌘K`) beside a round New resume button, then Home, and Resumes, Jobs and Experience with a count each (resumes, jobs not applied to yet, experiences; [past ones](#jobs-jobsjobstsx) don't count). At the foot: one line for the browser extension, hidden for good on the device by its × (`localStorage` `rayume:extension-tip`; Help and Settings keep the link), Settings (lit on any of its pages), Help (Keyboard shortcuts, Get the browser extension, Contact us, Terms and privacy), and you (photo, name and email, opening Personal information, Account and data, Sign out). No border, no glass. The current item is a neutral `bg-ink/[0.07]` with its icon filled and `aria-current="page"`; the page's own main button stays the one loud thing.
- **Command menu (`app/[lang]/command.tsx`):** ⌘K or Ctrl+K anywhere in the app, or Search. With nothing typed it lists the actions (New resume, Save a job, dark mode, switch language), every page and every setting; typing searches resumes and jobs too. A setting is found by its name or by the words of what's in it (`settingsPages`' `words`, the same as Search settings), in either language, accents ignored. ↑ ↓ and Enter, Esc closes; it scales in over a blurred backdrop.
- **Toasts (`app/[lang]/toast.tsx`):** an ink pill at the bottom centre after an action (deleted, downloaded, restored, copied), with an icon in a lightened success or error tint, an optional action (Undo) and Dismiss; three at most, gone after 3.5 s (7 s with an action or an error). They rise in and are announced by the status region.
- **Are you sure (`app/[lang]/confirm.tsx`):** `await ask({ title, body, action })` before anything that can't be undone (remove a job, delete a chat, disconnect an app), in the app's own `AlertDialog`: the question, what goes with it, Cancel and an `error` button named after the action. Never the browser's `confirm()`. What can be undone (Mark as sent, delete a resume) happens at once, with Undo in its toast.
- **Keyboard shortcuts:** a dialog from Help listing ⌘K and the editor's keys.
- **Desktop (`lg` and up):** the sidebar is fixed at `w-64`, the panel fills the rest with an 8 px margin.
- **Phones and tablets:** a slim sticky bar with the brand, Search and your photo (its menu adds Languages and Help's links), and a tab bar at the bottom with Home, Resumes, Jobs, Experience and Settings. No hamburger: the five places are always one tap away. The shell sets `--tabbar` to the bar's height below `lg`; anything pinned to the bottom (toasts, a save bar) sits on `var(--tabbar, 0px)`.
- **Settings (`settings/frame.tsx`, `settings/layout.tsx`), laid out as X's:** from `lg`, a sticky column (`21rem`) of its pages with Search settings on top (a mist pill; it filters the rows by name and by each row's `words`, in either language, accents ignored), then a pane beside it behind a hairline. Rows are 48 px pills: a 22 px icon (on a page's rows, `SettingsRow` and the Appearance switches, it sits on the title's line, with or without a line under it), the name at 15 px, Personal information with your `@username` on the right; a line splits you and your data (Personal information, Connected apps, Account and data) from how Rayume speaks to you (Languages). The current page, or the page above the one you're on, is an ink wash with its icon filled, so the sidebar's accent pill stays the one loud thing. Each pane starts with a sticky bar (`SettingsHeader`): the page's title centred in the serif, and a back arrow on the left for a page under another (Display language under Languages). On phones it's one thing at a time: `/settings` (the sidebar's Settings) is the list under a serif "Settings", and a page fills the screen with the back arrow to it. On a wide screen `/settings` shows Personal information. A page under another is a row with its current value and a caret (Display language · English ›); a choice among a few is a radio list, each option's name in the interface's language with its own name under it when they differ, applied the moment you pick it (no Save). Each pane eases in (300 ms, rise and fade), and the gate's skeleton draws the bar too. A new settings page is one row in `settingsPages`. Experience lives under `/settings/` but is a section of its own, so it has no rail.
- **Page header (`PageHeader`):** the page's title (Geist Serif) on the left, its search and main action on the right. On phones the search drops to a full-width row under the title. Never put a page's search or action in the sidebar.

### Icons (`components/icons.ts`)

Phosphor (`@phosphor-icons/react`, MIT), chosen over Lucide in [the product review](../proposals/product-review.md#3-icon-libraries). Pages import icons from `components/icons.ts`, never from the library, so a later swap is one file.

- **Weights:** `regular` in the UI; `fill` for the current or toggled thing (the sidebar's current page, the board/list toggle, Tailor's sparkle, an applied tick); `duotone` for empty states.
- **Sizes:** `size-4` beside text, `size-[18px]` in the sidebar, `size-5` for a lone icon button. Every icon is `aria-hidden` unless it's the only thing that says what a button does, and then the button carries `aria-label`.
- The logo and the brand marks stay custom. Every signed-in page (the dashboard, the editor, `/resumes/new`, onboarding) is on Phosphor; the public pages' few icons (contact, the template viewer) and the unused `components/assistant-ui` kit still import Lucide.

### Logo tiles (`Logo` in `resumes/shared.tsx`)

A company the site has a logo for shows it (`public/logos/`). Any other gets its initial on a coloured tile, picked from its name so the same company keeps the same colour on every page. The six tiles are mixes of the accent and ink tokens (light accent, mid accent, accent-deep, ink, light ink, accent-on-ink), each with a letter that passes AA on it. They're the one place colour sits on content that isn't status: approved with the redesign (2026-12-14).

### Home (`home/home.tsx`)

Where sign-in lands. A plain chat, in the way of Claude and ChatGPT (redesigned on 2026-12-22), with the Master Resume it's writing beside it. On assistant-ui (`useExternalStoreRuntime`: the page owns the messages, its cards are `data-card` parts).

- **Neutral:** ink on the panel, no coloured band, no avatar, no face. The only accent is a card's one main button (Add to resume, Tailor resume).
- **Empty:** the greeting, one line on what to say, the box in the middle, and up to four skills under it as chips ("Add Java"). A chip starts the conversation with a question about that skill.
- **Talking:** a slim bar (Chats, the chat's name, New chat, Show resume) over a 42rem column. Rayume's words are plain Geist Serif at 17 px, arriving word by word; yours are an ink-wash bubble on the right. Under Rayume's last message, and under any on hover: Copy, Read aloud and Try again; under yours, Copy and Edit. A round button goes to the end once you scroll up.
- **The box:** `+` (Import a CV, Save a job, New resume), the message, Dictate (where the browser can) and Send, which is Stop while Rayume writes. Under it one small line says AI can be wrong; an error takes its place, and the words go back in the box.
- **The question:** the skill most of your current jobs ask for and your resume doesn't show (`home/gaps.ts`, on [`/skills`](../backend/endpoints/skills.md): tools and practices two jobs or more want, checked by meaning; never checked is unknown, not missing). "Not yet" puts the skill away on your account, with Undo; "Ask about something else" goes round the list. It comes again once a line or a job is settled.
- **The line:** a hairline card with the bullet, its skills (removable), where it goes (a menu; it opens by itself when Rayume couldn't tell), Edit and Add to resume. Rayume asks for one missing fact at a time and never fills one in (`POST /chat`). A better answer replaces the card with a newer one. Added, Undo stays on the card (no toast: it would cover the box).
- **A pasted posting:** the same box; the card has its company and title to check, then Tailor resume or Save job.
- **The panel (`home/panel.tsx`):** Resume and Jobs. Resume is the Master Resume really typeset in your template (`templates/mine.ts`), set again when a line goes in, with Download, Edit and zoom; if it can't be typeset, its words on a sheet (`home/paper.tsx`). Jobs lists the ones not applied to, those without a resume first, oldest first. From `xl` it's open beside the chat and can be closed; below, it opens over the chat.
- **Chats (`home/chats.tsx`):** a sidebar on the left, the mirror of the resume's panel: hide, New chat, Search chats, then the account's chats by day (Today, Yesterday, Last 7 days, Older), one line each, the open one washed in ink; Delete on hover (always there on touch) asks first. Rayume names a chat on its first answer (`POST /chat`'s `title`). Search looks in what was said, the lines and the jobs, ignoring accents, and shows the words around a match (`GET /chats?q=`). From `lg` it opens beside the chat and stays as you left it on that device; below, over the chat, and opening a chat closes it. Under 108rem there isn't room for both sides, so opening one closes the other. A chat opens where it was left, its lines, jobs and Undo included, without its words arriving again. It's saved as soon as something is said, and half a second after a card is edited (`PUT /chats/{id}`); when that fails, the small line under the box says so. The open chat also stays in the tab (`sessionStorage`).

### Resumes (`resumes/home.tsx`)

- **Header:** Resumes, the search and New resume, in the same `PageHeader` as every page.
- **Master Resume:** a row of its own above the others (every new resume starts from it), opening the editor, with Edit experience beside it. It's never filtered away by the tabs, and it has no menu.
- **Resumes:** the heading, then All / Tailored / General (and Past, with resumes tailored in an earlier job search), the sort and a Grid / List toggle (remembered on the device). These only show once there are two resumes; a phone keeps the tabs only.
- **Resume cards:** the top of the page, drawn from that resume's own content (`resumes/sheet.tsx`) in serif, sized in container units (`cqw`), coming out of a light tray; then the title and one line that says where it stands: Not sent yet, Sent and the day (`text-success-text`), or the day it was edited for one with no job. It's a sketch of the content, not the typeset template (that needs a preview render per card). While a card's content loads, the page shows bone lines. Cards ease in 40 ms apart and slide into place when one leaves.
- **A resume's menu:** Open, Read the job, Download PDF, Duplicate (a copy, no AI call; a toast offers to open it), Version history (a panel from the right, newest first; Restore puts an old one back on top as a new version) and Delete, at once, with Undo in its toast.
- **A new account:** the master and one nudge, for what's missing next (add experience, then save a job).
- **Recently deleted (`resumes/deleted.tsx`):** under the list, folded, with a count, only when there is something in it and nothing is being searched. Each row: title, when it was deleted, Restore. Deleting asks nothing: its toast has Undo.

### Editor (`resumes/editor.tsx`)

- **Simple by default.** One bar (back, the name and its save status, the job, Compare, Download, Rayume, •••), then the page and the chat. Undo and Redo join the bar once there's something to undo. While a bullet is being written, a small pill over the foot of the page has bold, italic, underline, symbols and Ask Rayume, and leaves with the caret.
- **••• (`Menu`)** holds everything else: Edit as a form (the content panel), Version history, Keyboard shortcuts, the font, type size and margins, and on a phone Compare. Nothing is only in advanced mode but Code.
- **Advanced mode** is the switch at the end of that menu, from `lg`, kept on the device (`localStorage` `rayume:advanced-editor`): the toolbar under the bar, the content form open and PDF / Code over the page. The Master Resume opens with its form in either mode, since it has no chat.
- **Compare (`resumes/compare.tsx`):** the resume against the Master Resume as it is now, as GitHub shows a change. A card an entry: its title, `+2 −1` with five squares, then its lines with a number for each side, red for the master's and green for the resume's, the words that changed darker inside a rewritten line. Three or more unchanged lines fold into one row. Entries left out are at the end, folded. It keeps up with edits and with the chat beside it. `+`, `−` and words said to screen readers carry it, never colour alone. The matching (`resumes/diff.ts`) is the MCP's `compare_with_master` (`backend/src/backend/resume_diff.py`): change both.
- **The job's pill** says how many of the posting's requirements the resume says; opened, it splits the rest into the ones you have but this resume doesn't say (`fit.met`) and the ones outside your experience.

### Jobs (`jobs/jobs.tsx`)

- **The jobs come first.** Header: search, Board / List (remembered on the device), Save a job.
- **Board:** five lanes, To tailor, Ready to send, Applied, Interviewing, Offer, each a light tray with its dot, name and count, in four columns from `xl` (Interviewing over Offer: both are few) and stacked below it; an empty column shrinks to its note; drag between them. The page never grows with the jobs: from `xl` a lane is at most as tall as the window and its cards scroll inside it, under its name; narrower, it shows its first four and "Show N more". A card is short so many fit: title, company, date, fit and the lane's one next step (Tailor a resume, or Mark as applied). Its requirements and resume are in its dialog.
- **Closed:** rejected and withdrawn jobs fold under the board as rows, "Closed 2"; a search opens them. Moving a job to any stage has Undo. The day moved to is today; one that skipped Applied is marked applied on the way.
- **Requirements (the job's dialog):** the ones you meet are lit (success, a check) and come first, with "You meet 8 of 14". They come from `fit.met`, which compares meanings, so "Bancos de dados" is met by PostgreSQL. A job never checked, or checked before your experience last changed, is checked again when opened.
- **A new job search:** "Start fresh" under the board moves this search's jobs to Past jobs, with Undo; nothing is deleted. After two months without a job saved, tailored or applied to, it's a question on top of the board instead, and Keep going puts it away for two more. With past jobs there's a This search / Past jobs switch; past ones are a list, with Bring them back. Resumes tailored to past jobs leave the resumes home for its Past tab, and neither counts in the sidebar or in Next up. ⌘K still finds them. It's one date on the account, `preferences.past_jobs_until`.
- **List:** a row per job sorted by stage, with its fit, date, stage pill (To tailor ink, Ready to send accent, Applied and on success, its dot deeper the further it gets, closed ink; the words always say it), the same next step and the same menu as the card.
- **A job's menu** (`jobMenu`, one function for both, a popover, so a scrolling lane never cuts it): Open resume, Open posting, Mark as applied, Edit, Remove; on an applied one, Change details, Move to (the other stages) and Move back to saved. The dialog has the same stages as a select.
- **Activity (`jobs/charts.tsx`):** under the jobs. This week's applications sent, what else was saved or tailored, and a bar a week for the last 13 weeks, stacked saved / tailored / sent in one accent ramp (`ink/20`, `accent/45`, `accent-deep`); hovering a bar says that week.

### Experience (`settings/experience/experience.tsx`)

Five sections (Experience, Education, Projects, Certifications, Volunteering) split by hairlines. From `lg` the section's name and its Add button sit on the left and its entries on the right; on a phone the button is beside the name. Entries are rows of one white card: title, organization, the years on the right. One opens at a time, into its fields, which save as you type. The status line (saving, saved, or why it didn't save) stays pinned at the top. Add opens the new entry's form over that section's list. A section with nothing in it is only its name and button.

### Personal information (`settings/profile/`)

Your photo beside the form: name, username, what you do and About you (the summary new resumes open with), with no heading of their own, Contact (email, read only; phone, city), then Links, a list like Sign-in methods: each link's mark (GitHub and LinkedIn in their colours, GitLab, Behance, Dribbble, Medium, X and YouTube from Phosphor, a globe for anything else), its name, edited in place, and its address, which opens it; the last row takes a new one, pasted whole (Enter or Add). A known site names itself (`settings/profile/links.ts`), anything else starts as Portfolio. A bare address like `github.com/you` gets `https://`; one that isn't an http(s) address with a real host, or is already on the list, is an error under the row. Under the list, Add GitHub and Add LinkedIn (while missing) start the field with `github.com/` or `linkedin.com/in/`. A link still in the field when you save is saved with the rest. Up to 10. Last, What you're going for (`career.tsx`, the same two optional questions as onboarding's review step): where you are in your career, pills that pick one or none, and the role you want. The Save bar shows only once something differs from what's saved, pinned above the phone's tabs, and a toast confirms it.

### Account and data (`settings/account/`)

Profile photo lives on Personal information (Upload, Change, Remove; the API keeps a clean 512 px WebP). Here, as X's Account page: a line on what's in it, then a row per topic (`SettingsRow`: icon, name, one line, caret), each opening its own page under the settings bar with a back arrow (`/settings/account/<topic>`, `settings/account/pages.tsx` and `account.tsx`), drawn flat on the panel, no cards:

- **Change your password** (`/password`, X's Change your password): Current password, a Forgot password? row, New password and Confirm password, a line saying a new password signs you out everywhere else (and, with connected apps, that they keep working), and Save on the right, dimmed until the fields are filled. A wrong current password is an error on its field. Forgot password? stays on this page: the current password gives way to "we'll email a 6-digit code to you", Email me a code, then the code field (Send it again under it) above the new password, and Use my current password to go back. An account with only GitHub, Google or LinkedIn gets the same page titled Set a password, starting at the code: a session alone never sets a password. Nothing here leaves Settings; `/forgot-password` is for the signed out.
- **Sign-in methods** (`/sign-in`): email and password, then GitHub, Google and LinkedIn: Connected, or a Connect button.
- **Devices** (`/devices`): every signed-in device, this one first, and Sign out everywhere else.
- **Download your data** (`/data`, X's Download an archive): what it is, a small Rayume data label, what's in it (profile, experience, jobs with their descriptions, every resume with its versions, which features you used, as one JSON file, at once), then a Rayume row with an ink Download button and a hairline.
- **Share how you use Rayume**, a switch in a card of its own under the rows: `preferences.usage_events`. Off deletes what was recorded.
- **The usage notice** (`usage.tsx`): an account that was never asked gets a small card over the sidebar's foot (on a phone, on top of every page but `/home`), with Allow and No thanks side by side at the same size. It stays until answered and never comes back.
- **Delete account** (`/delete`, X's Deactivate account): your photo, name and @username over a hairline, This will delete your account and what happens, What else you should know (sign in within 30 days and it's all back; after that it's erased, and an email to the privacy address does it sooner; to change your username, Personal information; download your data first), then Type your username to confirm and the `error` Delete account button, dimmed until it matches. `DELETE /me` closes the account and signs out everywhere. Signing in within the 30 days says "Your account is back" once, in a toast (`restored.tsx`, in the shell).

### Appearance (`settings/appearance/`)

A settings page of its own, last in the rail under Languages, only while dark mode is behind its flag (`lib/flags.ts`; without it the row is gone and `/settings/appearance` is a 404). A line on what it changes, then Dark mode, and an Accessibility row (`SettingsRow`, as Account and data's topics) opening `/settings/appearance/accessibility` with Increase contrast, Color-blind friendly colors, Underline links and Reduce motion. A setting's row is laid out as `SettingsRow` (icon, name, a line on it) with a regular-sized switch (Base UI `Switch`, 44 px to tap) in place of the caret: Moon, `CircleHalfTilt`, `Eye`, `TextUnderline`, `PersonSimpleWalk`; the Accessibility row is `PersonArmsSpread`. Each starts on what the page is in now and follows the device until flipped; flipping applies at once, no Save, and is kept on the device (`localStorage` `rayume:<key>`), which the root layout's script reads before the first paint and sets on `<html>`:

- **Dark mode** (`theme`: `light` | `dark`; `data-theme`): the thumb carries a sun when off and a moon when on.
- **Increase contrast** (`contrast`: `on` | `off`, else `prefers-contrast: more`; `data-contrast="more"`): white paper and black ink in light mode, black and white in dark (`mist` and `surface` to match); muted text to 90% ink, faint icons and placeholders to 65%, hairlines, dividers, rings and an off switch's track to 40% (the end of `globals.css`). A new `ink/N` opacity in use needs adding there.
- **Color-blind friendly colors** (`colors`: `on` | `off`, off by default; `data-colors="colorblind"`): the status tokens swap to a set red-green colour blindness tells apart, on the blue-yellow axis and apart in lightness: a dark rust error, amber warning, teal-blue success (light `#763518`/`#702e16`, `#9a6e19`/`#8f5d02`, `#1c7ca0`/`#00698f`; dark `#974f3e`/`#ea988d`, `#a16a05`/`#feae2e`, `#317ca8`/`#7ed8fc`, base/text). Chosen by simulating protanopia and deuteranopia against each other, the accent and the ink, under the same AA rules; also under a part that pins its own theme. A brighter vermillion error merges with the amber for a deuteranope, so error stays the darker one. Tritanopia still sees success near the accent; the words and icons cover it. A new status token needs a value there too.
- **Underline links** (`links`: `on` | `off`, off by default; `data-links="underline"`): every text link underlined; pills and cards (anything `rounded`) aren't.
- **Reduce motion** (`motion`: `on` | `off`, else `prefers-reduced-motion: reduce`; `data-motion="reduce"` | `"full"`): Tailwind's `motion-reduce:` and `motion-safe:` follow the attribute (redefined in `globals.css`, falling back to the media query when the script isn't there), JS asks `reducedMotion()` (`lib/motion.ts`) instead of `matchMedia`, and a reset at the end of `globals.css` makes every other CSS animation and transition jump to its end. Turned off on a reduced-motion device, the plain CSS files' own `@media` queries (letter, covers, resources motion, onboarding) still hold those still.

### Password reset (`(recover)/recover.tsx`, `/forgot-password`)

Forgot password, signed out, is one card in the middle of the screen, over the sign-up manta cropped to 1920x1080 (`public/auth/reset-bg.jpg`), blurred, at 35% and washed to paper at the edges. The brand sits above the card; under it, Remembered it? Sign in (or Back to settings when signed in, with the email already in). A bar of three segments fills as you go, and each step slides in from the right (500 ms) and focuses its first field:

1. **Email**, then Send the code. An email with no account stays here, with "There's no Rayume account with this email. Sign up" under the field.
2. **Code:** six boxes over one real numeric input (`autocomplete="one-time-code"`), so typing or pasting fills them and the sixth digit checks it. The current box has the focus ring and a blinking caret; digits pop in; a wrong code shakes the boxes red and clears them; the right one turns them green one after another before the next step. New code after 30 s, and Use another email.
3. **New password** and its confirmation, with the two live checks (8 characters, match).
4. **Done:** a tick pops in with one ring spreading from it, "You're signed out on your other devices", then Go to your resumes (and Back to settings).

Reduced motion keeps every state and drops the movement.

### Not found and errors (`app/[lang]/not-found.tsx`, `app/[lang]/error.tsx`)

Both are a centred note on paper with the mark: what happened in plain words and two ways on (your resumes, or home; Try again on an error, which re-renders the page). The error's digest shows as a reference; its message never does.

### Dashboard references (20 unicorns)

The overhaul took one idea from each of 20 companies valued at $1B or more (or bought for that much), from where each shows its own signed-in app: 18 are screenshots in their help centres or docs, Notion's is its help centre's video of the app, Mercury's an app screenshot on its product page. Captured 2026-12-14; the screenshots aren't committed (they're the vendors'). Valuations are the latest found that day, each with its source. The longer list with smaller companies is in [the proposal](../proposals/product-review.md#4-ui-references-31-products).

| Company | Their signed-in screen | Valuation (source) | What Rayume took |
|---|---|---|---|
| Stripe | [Invoices, docs](https://docs.stripe.com/invoicing/dashboard) | $159B, Feb 2026 ([TechCrunch](https://techcrunch.com/2026/02/24/stripes-valuation-soars-74-to-159-billion/)) | Stage pills, a dense list with a row menu (Download PDF, Duplicate, Version history) |
| Vercel | [Observability, docs](https://vercel.com/docs/observability) | $9.3B, Sep 2025 ([Value Add VC](https://valueaddvc.com/blog/vercel-nextjs-cloud-platform-company-deep-dive)) | The inset panel and its restraint: one accent, thin rings |
| Linear | [Dashboards, docs](https://linear.app/docs/dashboards) | $2.5B, Aug 2026 ([VC Beast](https://vcbeast.com/companies/linear)) | You at the top of the sidebar, counts beside sections, keyboard first |
| Retool | [Apps, docs](https://docs.retool.com/classic-apps/concepts/intro) | $3.2B, Jul 2022 ([TechCrunch](https://techcrunch.com/2022/07/28/retool-raises-45m-at-a-3-2b-valuation-to-make-building-custom-software-as-easy-as-buying-off-the-shelf)) | Dense list rows that stay readable (the jobs and resumes lists) |
| Postman | [Navigating Postman, docs](https://learning.postman.com/docs/getting-started/basics/navigating-postman/) | $5.6B, Aug 2021 ([Wikipedia](https://en.wikipedia.org/wiki/Postman_(software))) | Search at the top of the sidebar, Help with shortcuts at its foot |
| Plaid | [Account, docs](https://plaid.com/docs/account/) | $8B, Feb 2026 ([Wikipedia](https://en.wikipedia.org/wiki/Plaid_Inc.)) | Account and data as its own settings page; API access as Connected apps |
| GitHub | [Project layouts, docs](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/changing-the-layout-of-a-view) | Bought for $7.5B, 2018 ([Microsoft](https://news.microsoft.com/source/2018/06/04/microsoft-to-acquire-github-for-7-5-billion/)) | One dataset, several layouts: Board / List on jobs, Grid / List on resumes |
| Slack | [Quick start, help](https://slack.com/help/articles/360059928654) | Bought for $27.7B, 2020 ([TechCrunch](https://techcrunch.com/2020/12/01/salesforce-buys-slack/)) | Sidebar sections that teach the app's structure (sections, then settings) |
| Sentry | [Issues, docs](https://docs.sentry.io/product/issues/) | $3B, May 2022 ([Bloomberg](https://www.bloomberg.com/news/articles/2022-05-04/developer-software-maker-sentry-triples-valuation-to-3-billion)) | Counts beside each section and list |
| PostHog | [Dashboards, docs](https://posthog.com/docs/product-analytics/dashboards) | $1.4B, Sep 2025 ([AIM](https://aimmediahouse.com/stories/ai-startups/posthog-enters-new-growth-phase-with-75-million-series-e-at-1-4-billion-valuation)) | Titled cards with one figure each (the jobs activity) |
| Calendly | [Embed options, help](https://calendly.com/help/embed-options-overview) | $3B, Jan 2021 ([Wikipedia](https://en.wikipedia.org/wiki/Calendly)) | Pill choices and clean toggles (tabs, view switches, Appearance) |
| Grammarly | [Editor guide, support](https://support.grammarly.com/hc/en-us/articles/360003474732) | $13B, Nov 2021 ([Business Wire](https://www.businesswire.com/news/home/20211118005487/en/Grammarly-Reaches-13B-Valuation-With-New-Funding-Round-to-Accelerate-Communication-Assistance-Market-Leadership)) | Panels that slide in beside the work (version history) |
| Miro | [Sticky notes, help](https://help.miro.com/hc/en-us/articles/360017572054) | $17.5B, Jan 2022; sold for $1.36B, 2026 ([TechCrunch](https://techcrunch.com/2026/09/10/bending-spoons-to-buy-collaboration-tools-maker-miro-for-1-36b-90-less-than-its-2022-valuation/)) | Colour on content: the company tiles, the stage pills |
| Netlify | [Deploys, docs](https://docs.netlify.com/deploy/deploy-overview/) | $2B, Nov 2021 ([Bex](https://bex.co/blog/2026/09/07/vercel-netlify-revenue-gap-self-hosting)) | One row per thing, its state and one next action (Today) |
| Discord | [Beginner's guide, support](https://support.discord.com/hc/en-us/articles/360045138571) | $15B, Sep 2021 ([Bloomberg](https://www.bloomberg.com/news/articles/2021-09-15/chat-app-discord-is-worth-15-billion-after-new-funding)) | A quick switcher on Ctrl/⌘K: the command menu |
| Webflow | [Intro to Webflow, help](https://help.webflow.com/hc/en-us/articles/33961260162323) | $4B ([TechCrunch via Forbes](https://techcrunch.com/?p=2285709)) | A canvas between tool panels: the editor's form, page and chat |
| Figma | [What is Figma, help](https://help.figma.com/hc/en-us/articles/14563969806359) | $19.3B at its July 2025 IPO ([Fortune](https://fortune.com/2025/07/31/figma-ipo-stock-pop-triple-valuation-dylan-field/)) | Files as their own thumbnails: each resume card is its own page |
| Grafana Labs | [Dashboards overview, docs](https://grafana.com/docs/grafana/latest/fundamentals/dashboards-overview/) | $6B, Aug 2024 ([TechCrunch](https://techcrunch.com/2024/08/21/grafana-labs-is-now-valued-at-6b/)) | Panels that keep their frame while loading: the skeletons |
| Notion | [Creating a database, help (video of the app)](https://www.notion.com/help/guides/creating-a-database) | $11B, Jan 2026 ([NewsBytes](https://www.newsbytesapp.com/news/business/notions-valuation-hits-11b-as-ai-revenue-skyrockets/tldr)) | The page on a raised panel beside a quiet sidebar |
| Mercury | [Home (product page app screenshot)](https://mercury.com) | $5.2B, May 2026 ([Wikipedia](https://en.wikipedia.org/wiki/Mercury_Technologies)) | A calm home with the date and a greeting, the big serif heading |

### Loading skeletons (`app/[lang]/skeletons.tsx`)

Every page has a skeleton with its real frame and spacing, so nothing jumps when the content lands: text and pictures become `mist` bones (`Skeleton`, `components/ui/skeleton.tsx`), pills for lines and buttons, `rounded-xl` letter sheets for resumes. The pulse stops under `prefers-reduced-motion`. Each skeleton is one `role="status"` that says "Loading"; the bones are hidden from screen readers.

- **Signed-in pages** show theirs while the session is checked (`app/[lang]/gate.tsx`): signed out, they go to `/login` with a soft `replace` and never draw. Inside the page, a list still loading (resumes, jobs, experience, the profile form) shows its own bones, not "Loading…" text.
- **`loading.tsx`** in each route group shows the same skeletons on a navigation whose page isn't ready. The static pages arrive complete from their prefetch, so this is mostly for the dynamic ones (`/templates/[id]`, the editor).
- **Links:** every link to another page on the site is `next/link`; a plain `<a>` is only for other sites, `#section` jumps, files and the API's sign-in.

### Buttons

![Primary and dark glass buttons in the closing panel](images/cta.png)

| Variant | When | Classes |
|---|---|---|
| **Primary** | The one action per section ("Build my resume") | `btn` + `bg-accent-deep text-white hover:bg-accent-hover` |
| **Secondary** | Second action on paper | `btn` + `bg-surface text-ink shadow-card hover:bg-mist` |
| **Glass** | Secondary action on colour (photo, ultramarine) | `glass` + `btn` + `text-ink hover:bg-surface/40` |
| **Dark glass** | Secondary action on `ink` | `glass glass-dark` + `btn` + `text-white hover:bg-white/15` |
| **Ink** | Compact actions in chrome ("Start free" in the nav) | `rounded-full bg-ink px-4 py-2 font-medium text-on-ink hover:bg-ink/85` |

Base: `btn = "inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-medium transition active:scale-[0.97]"`. Labels are verbs that say what happens. No arrows appended.

```mermaid
flowchart TD
  Q{"Is it the main action<br/>of this section?"} -->|yes| P["Primary · bg-accent-deep"]
  Q -->|no| S{"What is behind it?"}
  S -->|paper| SE["Secondary · bg-surface shadow-card"]
  S -->|ultramarine or a photo| G["Glass"]
  S -->|ink panel| D["Dark glass"]
  S -->|inside the nav| I["Ink pill"]
```

### Cards

![Mist step cards with numerals and live UI previews](images/steps.png)

| Card | Classes | Use |
|---|---|---|
| **Step card** | `flex flex-col rounded-card bg-mist p-5 sm:p-6` | Numbered sequences on paper, three in a row (`lg:grid-cols-3`). A thin ultramarine bar on top fills in turn, the numeral (Geist Serif `text-3xl text-accent`) sits inline with the title, and the demo is pinned to the bottom (`mt-auto`). |
| **Glass card** | `glass glass-dark rounded-card p-6 sm:p-7` | On the accent band, white text. Serif quote, navy chips. |
| **Demo panel** | `rounded-2xl bg-white p-4 shadow-card` | Small fake UI inside a card (chat, job post, PDF row). |
| **Template card** | `rounded-xl bg-white ring-1 ring-ink/10` + navy shadow, `group-hover:-translate-y-1` | A resume thumbnail on `/templates`; "Use this template" fades in on hover (always shown on touch). |

Numbering (1, 2, 3) is only for real sequences.

### Chips and badges

- Skill chip on the accent band: `rounded-full bg-ink px-3 py-1.5 text-xs text-on-ink`
- Keyword highlight in text: `<mark class="rounded bg-accent/15 px-1 text-accent-text">`
- Status badge ("Selected", "New"): `rounded-full bg-accent-deep px-2.5 py-0.5 text-xs text-white`
- Filter tabs: a `glass rounded-full p-1` track; active tab `bg-ink text-on-ink`, others `text-ink/70 hover:bg-surface hover:text-ink`

### Hero lens (`lens.tsx`)

<img src="images/lens.png" alt="The lens magnifying the compiled resume over rough notes" width="420">

The signature piece: rough notes underneath, the real compiled resume (a vector SVG, so it stays sharp at 2x) inside a magnifying ring.

```mermaid
flowchart TB
  subgraph stage["Stage · aspect 8.5/11 · CSS vars --x --y --r --zoom"]
    N["Notes layer<br/>(aria-hidden)"]
    R["Resume layer · classic.svg<br/>scale(--zoom) around the pointer<br/>clip-path circle(--r / --zoom)"]
    L["Ring · inset highlights,<br/>no refraction (keeps text legible)"]
  end
  P["pointermove (mouse)"] -->|"sets --x, --y"| stage
  D["rAF drift until the visitor moves"] -->|"sets --x, --y"| stage
  B["Show the PDF button"] -->|"data-full: --r 900px, --zoom 1"| stage
```

### Template gallery (`/templates`)

The landing page no longer has a gallery section; the templates live on their own page (`templates/browser.tsx`). Every thumbnail is a real compile of the same person (see [Assets](#assets)): the team's Classic and Modern plus Jake's Resume, Awesome CV, AltaCV and moderncv from Overleaf.

- A one-row header with the search, then a filter bar that sticks under the nav: ATS-friendly, layout, colour, density, and sort. Four columns on wide screens, two on phones.
- A card opens the template in a drawer over the grid (`/templates/[id]` on a direct visit), with the pdf.js viewer: the page opens whole, and its picture stands in while the PDF loads. The arrows (and ← →) go through the grid as it's filtered and sorted, replacing the URL, so closing is one step back. The name and the action come first on phones, beside the page from `lg`.
- Signed in with some experience, every template Rayume fills shows your own Master Resume, on its card (typeset one at a time as cards come near the screen) and in the viewer, where Show the sample goes back (`templates/mine.ts`; nothing is saved). It also offers a new resume in it and a switch for each resume you have. An imported one it can't fill keeps its sample and offers its LaTeX; "Most popular" lists those last.
- The reveal: while a page is typeset, the sample blurs under a light that passes over it (`.typesetting`), then the new page wipes in from soft to sharp in 0.65 s (`.develop`, both in `globals.css`). Only the page being typeset shimmers, one already typeset this visit is simply there, and with reduced motion it swaps.
- Filtering animates with the View Transitions API (`document.startViewTransition`, one `view-transition-name` per card) where the browser has it; elsewhere, and with reduced motion, it switches instantly.

### Comparison table

![Comparison table with Rayume first](images/table.png)

- Rayume row first, outlined in `border-accent` on its cells (rows can't take a radius), accent ticks `bg-accent-deep`, same height as the rest.
- Competitor logos at `size-4 text-ink/70` (`brands.tsx`, Simple Icons, CC0).
- Fixed columns: `table-fixed` with a `<colgroup>`, so headers sit over their ticks.
- Ticks: yes = filled `ink` circle, partly = `ink/10` circle with `~`, no = a faint dash. Each has an `sr-only` label.
- Below `lg` it becomes the compact matrix described in [Responsive](#responsive): same ticks, Rayume's row outlined first, no one-liners.

### Docs (`/docs`)

Documentation in the shape Stripe's and Vercel's take, on the site's own paper and type: the site's nav and footer, a sidebar of pages in groups (sticky from `lg`; above the page on phones, folded under the page you're on), the page, and "On this page" from `xl` (the guides' `Toc`). Pages are Markdown, one file per page and language in `docs/content/<lang>/` (`pages.ts` lists them), rendered on `prose-rayume` with serif section headings that link to themselves and code blocks in an ink box with Copy (`docs/code.tsx`). The same files make `/llms.txt`'s links and `/llms-full.txt`. A new page is a Markdown file in both languages and a slug in `pages.ts`.

### AI apps (`#ai-apps` in `features.tsx`, `ai-demo.tsx`)

After the extension, built like it and Tailoring: heading, claim, ticked points, Connect an app (to Settings → Connected apps) and Read the docs on the left; on the right an AI app's window telling the story. The ask types out ("Switch my Nubank resume to the Modern template and show me"), Set template and Show resume spin then tick, Rayume's view (as `mcp_view.html` draws it) slides in with the real Classic render and the page turns into the real Modern one, its version line moving from 4 to 5. Each round the window wears the next app (Claude, ChatGPT, Grok, Claude Code, Codex, Cursor), which is how the section shows what it works with. It plays only while on screen and starts a fresh round when it comes back; every element holds its space from the start so nothing jumps; reduced motion shows the finished frame, still.

### Footer

![Footer with brand column and four link columns](images/footer.png)

Brand column (mark, wordmark, tagline, and a link to `status.rayume.com` that says what that page says, from `app/[lang]/status.tsx`) plus four columns. The status link is plain `ink/65` with a neutral dot while all is well ("All systems normal"), takes its status colour and words only when something is slow or down, and reads just "Service status" when the page can't be reached. It's rendered per request after the page shell, from a value cached for a minute, so it never sits in a prerendered page or the router's prefetch. Entries are plain text until their pages exist. The Company column goes to `/about` (an open letter from the team: one US Letter page at its real size, 816 × 1056 like the editor's 100%, from `xl`, and five small Letter-shaped pages numbered like a PDF below it; a postage stamp from `(company)/stamp.tsx`), `/about#team` (its signatures), `/contact` (three postcards) and the GitHub repo.

---

## Motion

| Moment | What moves | Timing | Reduced motion |
|---|---|---|---|
| Ocean (`ocean.tsx`) | Mantas glide and beat their wings, a fish school passes, god rays sway, caustics shimmer, seagrass bends, specks drift and bubbles rise | SVG + SMIL only (no per-frame JS), loops of 20 to 90 s with negative `begin` so it never visibly restarts; paused while off screen | Frozen on a calm frame |
| Deep water (`connect/sea.tsx`) | `/connect` only: a 3D underwater space under the consent words. Dark water from a still camera: the surface seen from below (Snell's window), a fan of hard god rays from a sun above the top edge over light shafts marched through the volume, a manta gliding overhead, a shark crossing the haze very slowly (~80 s) | One WebGL fragment shader at ~0.6× resolution, no library; no WebGL leaves `bg-accent`; the water is darkened behind the words so white text keeps AA | One still frame |
| AI apps (`ai-demo.tsx`) | An AI app's window: the ask types out, two tools spin then tick, Rayume's view slides in and its page turns from Classic to Modern; the next round wears the next app | Loops about every 9 s while on screen (IntersectionObserver), typing 28 ms a character; 500 ms eases on transform and opacity, a 700 ms cross-fade on the page | The finished frame, still |
| Steps (`steps.tsx`) | Progress bars fill in turn, the note types out, keywords light up, the PDF compiles and prints | Once, when the row's top passes 65% of the screen height (a stacked row on a short phone never reaches "35% visible"); CSS transitions staggered by `--d` (0.9 s per card) | Final state, no transitions |
| Phone hero (`hero-phone.tsx`) | Rayume asks, he rants (lines fly up with a blur), "thats about it", Rayume answers, his card compiles, then a camera move over his new resume and his reaction | One loop of about 24 s; timers for the typing, Web Animations for the camera (eased holds, motion blur mid-move) | Final frame: the finished resume, still |
| About letter (`(company)/letter.css`, `tilt.tsx`) | The letter slides off its pile, the stamp is pressed on, the cliché bullet is struck out and the real line highlighted; afterwards the letter's shadow and the sheets under it follow a mouse | Once on load (about 2.8 s in all), pure CSS; the pointer moves only the shadow and the sheets below, never the letter, so its text stays sharp | The finished letter, still |
| Auth slogan (`(auth)/slogan.tsx`), **removed 2026-12-19**, auth is now SYSTEM.md §9 | "Glide through the job hunt." types out, then its ending is deleted and retyped twice before landing back on it | Once per visit, about 15 s, then stops (it is not a loop); the full line is always in an `sr-only` span | The full line, still (pure CSS, so no hydration mismatch) |
| Lens drift | Lens wanders over the page until the visitor moves the mouse | `requestAnimationFrame`, slow sine path | Static |
| Onboarding (`onboarding/onboarding.css`) | One page beside Rayume's chat: it waits a little crooked and straightens when a file is dragged over the window; a band scans the CV's lines while it's read, as the reading steps stream into the chat; then it leans toward the mouse, turns over (hinged on its left edge) to another template, and inks in each new version under a sweeping band, with a note pinned beside it; the templates are a fanned hand of cards, the picked one lifted out; on save a tick pops and the page becomes the new resume's card on `/resumes` | Answers what the user did: the scan loops only while the API works; the turn is 0.75 s, the sweep 1 s, the note stays 4.2 s; the lean follows a mouse only, never touch; the morph is 0.7 s after 1.4 s of "saved" (`::view-transition-group(.resume)` in `globals.css`) | Final states: no scan, lean, turn or sweep; the note and pages appear at once, and the resume goes to `/resumes` without the morph |
| Lens toggle | Radius and zoom open to the full page | 700 ms `cubic-bezier(0.2,0.8,0.2,1)` | Instant |
| Nav compact | Width, wordmark and "Sign in" collapse | 300 ms `ease-out` | Instant (no transition needed) |
| Templates grid (`/templates`) | Grid re-flows when filtering; cards lift on hover | View Transitions; `group-hover:-translate-y-1` | Instant, no lift |
| Buttons | Press shrinks to 97% | `active:scale-[0.97]` | Kept (it is feedback) |

Rules:
- **Every new page ships in English and pt-BR, and you can reach both from it.** All its copy in `copy({ en, "pt-BR" })`, its metadata in both (`shareIn`), any email it sends in both, and a way to switch on the page itself: the footer, Settings → Languages or ⌘K in the app, or `LangSwitch` where it has neither (the auth and reset pages). Before it's done, drive it in Playwright at `/x?lang=en` and `/x?lang=pt-br` (or with the switch) and check every state reads in Portuguese, errors and empty states included.
- **Every new page or component ships with its smooth animations and its skeletons from the start, and is checked responsive before it's done.** Animations: state changes (opening, adding, removing, moving between lanes, saving) ease in 150 to 300 ms (`ease-out`, transform and opacity only), with `motion-reduce` fallbacks. Skeletons: anything that waits on the network shows the page's real frame in bones (`app/[lang]/skeletons.tsx`), never blank space or "Loading…". Responsive: drive it at 390 px and 1440 px (Playwright) before calling it done: no sideways scroll, 44 px touch targets, a phone layout of its own where desktop doesn't fit.
- Every moving thing either answers the user or tells part of the story (the ocean sets the mood of the band, the step demos explain the product). No generic fade-in-on-scroll on every section.
- Ambient motion stays in the ocean (the home band and `/connect`): monochrome ultramarine shades, low contrast, dark creatures kept to open space or behind glass so the white text stays readable.
- Everything animated checks `prefers-reduced-motion` and pauses when off screen.

---

## Voice and copy

Written for an English-speaking Gen Z developer hunting their first tech job.

- **Plain and direct.** "Build my resume", not "Get started on your journey".
- **A little sassy about the competition, never about the user.** "Exports like a ransom note."
- **Specific numbers beat adjectives.** "Used by 2,000 students a month."
- Sentence case everywhere. No exclamation marks in UI. No middots joining metadata, no "→" on buttons.
- The tagline stays as written in the banner: *Your day to day tool to jobhunt.*

### Portuguese (pt-BR)

Every screen has a pt-BR version (the mechanics are in [`../PROJECT.md`](../PROJECT.md), Languages). The voice is the same: plain, direct, `você`, a little sassy about the competition.

- **Same shape as the English.** Portuguese runs about 20% longer, and the compositions have no slack: the phone hero must still fit the first screen (its title is two lines, *Sua caça a vagas, todo dia.*), the About letter must still fit its Letter page, and buttons and pills keep their width. Measure the pt-BR page at the same sizes as the English, and cut words before you change a layout.
- **No gendered words about the person.** Write around them: "Candidatura enviada" rather than "Candidatado", "Sair dos outros não tira você daqui" rather than "mantém você conectado". The team's roles on About are worded the same way ("Estágio em…", "Diretoria Comercial").
- **No article before a company's name** (we can't know whether it's "a Stripe" or "o Nubank"): "Adapte um currículo: Nubank", "Para Nubank · Backend Engineer".
- **Job titles stay as people write them on a tech resume in Brazil**, which is usually in English ("Backend Engineer").
- **The resume isn't the interface.** Its section names, months and what the AI writes keep the resume's language; the editor's chat and panels speak the interface's. The form names a resume's sections as the PDF does.
- **The language suggestion** is a full-width ink bar above the nav, led by the Brazilian flag (the pattern Apple and Shopify use): the first thing on the page, pushing it down rather than covering it. It's written in the language it offers: *Ver o Rayume em português?* with Mudar para português (`accent-deep`), Continuar em inglês and a close button. It opens by growing in and isn't a redirect. Either answer is remembered, so it asks once.
- **The switch** (US flag + English | Brazilian flag + Português, each in its own language) sits in the footer and on the sign-in pages, not in the app's sidebar (Settings and ⌘K have it). Flags are SVG icons in the iOS emoji style (`components/flags.tsx`), never emoji, which look different or show as letters on Windows and some Androids.

---

## Accessibility

- Contrast: every pairing in [Colour](#colour) is AA; don't introduce new ones without checking. Muted text is `ink/65` at the faintest (`/75` over a tinted glow); lower opacities are for icons, separators and placeholders only. axe gates it in `frontend/e2e/a11y.e2e.ts`.
- A control's name starts from what it shows: no `aria-label` that drops visible text (WCAG 2.5.3). A link over a picture with words in it (the resume cards) lies on top of it, empty, with its own label.
- Status never relies on colour alone: an error, warning or success always has an icon or words, and an icon on its own has `sr-only` text.
- Charts don't either: series in one hue must also differ in lightness by a clear step in every theme, or carry a pattern. The jobs chart stripes Tailored, which has Saved's lightness in dark mode (`jobs/charts.tsx`). Audited 2026-12-16: every status colour in `app/` and `components/` comes with an icon or words; onboarding's failed step got a cross.
- Focus: a global `:focus-visible` ring, 2 px `accent-text`, offset 3 px (`globals.css`, `@layer base`).
- Motion: everything animated checks reduced motion: `motion-safe:` / `motion-reduce:` in classes, `reducedMotion()` (`lib/motion.ts`) in JS, never `matchMedia` directly, so Settings' Reduce motion reaches it.
- Settings → Appearance → Accessibility has Increase contrast, Color-blind friendly colors, Underline links and Reduce motion (above); the 200% zoom check is next ([`todo`](../todo/gap-accessibility-settings.md)).
- Semantics: landmarks (`header`, `nav`, `section` with `aria-labelledby`, `footer`), table headers with `scope`, decorative SVGs `aria-hidden`.
- The lens content is reachable without a mouse: the "Show the PDF" toggle (`aria-pressed`) reveals the whole page, and the image has a full `alt`.
- Overscroll: `html` and `body` are `paper`, so macOS rubber-banding never flashes black.
- A resume sheet is paper in every mode: `ResumeSheet` (and the Master pill on it) carry `data-theme="light"`, so dark mode and Increase contrast never turn its ink white on white.

---

## Assets

| Asset | Source | Notes |
|---|---|---|
| Manta mark | `logo.tsx` (`MARK_D`, `<Mark />`) | Traced from the README banner. Uses `currentColor`. Eyes are holes (`fill-rule: evenodd`). |
| Competitor marks | `brands.tsx` | Simple Icons (CC0). The Word tile is hand-drawn because Simple Icons dropped Microsoft marks. |
| Resumes | `frontend/resumes/` → `public/resumes/` | Lucas Mendes, a fictional full-stack dev. The employers on his resume (Lumen Labs, Trilha, Quintal Logística) are invented. |
| Job logos | `public/logos/*.svg` | Simple Icons 16.38 (CC0): Nubank, Stripe, Vercel, VTEX, Spotify, iFood, the companies of the demo job postings (`app/[lang]/data.ts`). The companies are real; the postings are invented demo data. One path each, filled with `ink`: they load through `<img>`, where `currentColor` can't reach, so the hex is in the file. A new demo company needs a Simple Icons mark. |
| Favicon | `app/icon.svg` | The manta mark in white on an ultramarine tile, solid so it reads at 16 px on light and dark tabs. Replaces Next's `favicon.ico`. |
| Ocean creatures | `ocean.tsx` | Drawn from scratch (mantas, fish, seagrass), not the brand mark. Manta wings are 12 precomputed path frames morphed with `<animate attributeName="d">`. |
| Ray photos (sign in, sign up), **no longer on the auth pages since 2026-12-19** (SYSTEM.md §9) | `public/auth/`, formerly picked in `(auth)/banner.tsx` | All [Unsplash License](https://unsplash.com/license) (commercial use and edits allowed, credit not required; we credit on the photo anyway). `manta-signup.jpg`: Ishan @seefromthesky, [3rSr37wFxKQ](https://unsplash.com/photos/3rSr37wFxKQ). `manta-login.jpg`: Swanson Chan, [yB1k0KaVcXE](https://unsplash.com/photos/yB1k0KaVcXE). `ray-andre-kaim.jpg`: Andre Kaim, [Syzn3nfkYE4](https://unsplash.com/photos/Syzn3nfkYE4). `ray-heidi-bruce.jpg`: Heidi Bruce, [qX_WaCWaIng](https://unsplash.com/photos/qX_WaCWaIng). `ray-ty-feague.jpg`: Ty Feague, [MFDHmnUs7Sc](https://unsplash.com/photos/MFDHmnUs7Sc). A new photo needs a calm, mid-to-dark blue lower third for the white slogan and colour behind the glass logo. |

### Resume pipeline

```mermaid
flowchart LR
  B["body.tex<br/>(shared content)"] --> C["classic.tex · modern.tex<br/>jake.tex · awesome.tex<br/>moderncv.tex · altacv.tex"]
  C --> T["tectonic<br/>(XeTeX)"]
  T --> P["public/resumes/*.pdf"]
  P --> R["render.py<br/>(PyMuPDF)"]
  R --> PNG["*.png<br/>gallery thumbnails"]
  R --> SVG["classic.svg<br/>vector, for the lens"]
  PNG --> I["next/image"]
  SVG --> I
```

Rebuild everything with `frontend/resumes/build.sh` (needs `brew install tectonic` and `uv`). Every template sets the same `body.tex` through three commands it defines in its own style (`\resheader`, `\ressection`, `\role`), so an edit in the editor reaches all of them; a new template must define them too. Third-party classes keep their licences: AltaCV ships unmodified; `rayume-awesome-cv.cls` is a renamed, modified copy of Awesome CV, as the LPPL requires.

---

## How it is built

```mermaid
flowchart TB
  subgraph css["globals.css"]
    T["@theme<br/>paper ink mist accent accent-deep accent-text"]
    U["@utility glass / glass-dark"]
    X["[data-refract] .glass<br/>@property --r --zoom<br/>:focus-visible"]
  end
  PR["prism.css<br/>.glass.glass-prism"] --> NV
  PR --> PG
  T --> TW["Tailwind classes<br/>bg-paper, text-ink/65, ring-accent …"]
  U --> TW
  TW --> PG["page.tsx · sections"]
  TW --> NV["nav.tsx · Nav"]
  TW --> LN["lens.tsx · Lens, Refraction"]
  TW --> BR["brands.tsx · BrandMark"]
  TW --> LG["logo.tsx · Mark"]
  TW --> ST["steps.tsx · Steps"]
  TW --> OC["ocean.tsx · OceanScene"]
  X --> LN
```

- **Tailwind first.** Plain CSS is only for what Tailwind can't express: the glass utilities, the Chromium refraction rule and the registered `@property` values the lens animates. CSS that belongs to one component sits next to it (`prism.css`, `templates/pdf.css`).
- **Server by default.** Client components only where there is state or effects: `nav.tsx` (scroll), `lens.tsx` (pointer), `steps.tsx` (in-view trigger), `ocean.tsx` (pause off screen and for reduced motion), `hero-phone.tsx` (the phone story's timeline), `(auth)/slogan.tsx` (the typewriter).
- New pages reuse the tokens, the `glass` utilities and the component class strings above; they don't add new colours, fonts or radii.

---

## Do and don't

| Do | Don't |
|---|---|
| Use `bg-accent-deep` for buttons with white text | Put white text on `bg-accent` |
| Put glass over colour or moving content | Put glass on flat paper |
| Set headlines in one colour, Geist Serif, tight tracking | Colour or italicise one word for emphasis |
| Use real renders and real-sounding data | Use lorem ipsum or grey placeholder bars |
| Keep one star per section | Stack glows, glass and badges in the same spot |
| Let motion respond to the user or tell the story | Loop flashy animations for attention, or add ambient motion outside the ocean band |
| Start grids at `grid-cols-1` | Let a desktop grid overflow on phones |
| Build a phone version of a section that doesn't fit, and keep desktop as it is | Shrink a desktop composition until it technically fits |
| Fit the hero's title, pitch, visual and buttons on a phone's first screen | Push the buttons below the fold |
| Drop text on phones to make room | Make a table scroll sideways |
| Set status words in the `-text` shade (`text-error-text`) | Put white text on `warning`, or status words in the base shade |
| Pair a status colour with an icon or words | Rely on colour alone to say something went wrong |
