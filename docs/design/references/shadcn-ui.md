# Ui — Style Reference
> clinical blueprint on frosted paper

> Saved as a reference for Rayume's clean pass (see [`README.md`](README.md)). Not our tokens: we keep paper, ink, ultramarine and Geist.

**Theme:** light

Source measurements are normalized; roles and recommendations are interpreted. Font summary lists are independent, not paired by position. HTML examples are reconstructions, not source components.

shadcn/ui is a monochromatic design-system workshop: pure white canvas, soft warm-gray surfaces, and large-radius cards floating on hairline borders. The interface is almost entirely achromatic — black text, white surfaces, gray secondary tones — with a single destructive red reserved for error states and nothing else. Typography leans on Geist's geometric neutrality with tight letter-spacing on display sizes, creating a quiet, code-adjacent feel that reads as developer infrastructure rather than consumer product.

## Tokens — Colors

| Name | Value | Token | Role |
|------|-------|-------|------|
| Canvas | `#f5f5f5` | `--color-canvas` | Page background, muted surface fills, secondary buttons |
| Paper | `#ffffff` | `--color-paper` | Card surfaces, popover backgrounds, primary button fills |
| Surface Alt | `#fafafa` | `--color-surface-alt` | Sidebar background, subtle card variant, input resting state |
| Ink | `#0a0a0a` | `--color-ink` | Primary text, headings, button labels, icon strokes |
| Ink Soft | `#171717` | `--color-ink-soft` | Filled button backgrounds, secondary text on light surfaces |
| Mid Gray | `#737373` | `--color-mid-gray` | Muted body text, placeholder text, helper labels, icon fills at rest |
| Hairline | `#e5e5e5` | `--color-hairline` | Borders, input outlines, card edges, badge outlines |
| Ember | `#e7000b` | `--color-ember` | Red decorative accent for icons, marks, and small graphic details. Use as a supporting accent, not as a status color |

## Tokens — Typography

### Geist — All interface text — body at 14px/400, headings ranging 24–48px/600, buttons at 13–14px/500. Geist's geometric letterforms and uniform stroke width create a developer-tool neutrality; weight 600 at 48px with -0.05em tracking produces tight, confident display headlines that feel engineered rather than editorial. · `--font-geist`
- **Substitute:** Inter
- **Weights:** 400, 500, 600
- **Sizes:** 12, 13, 14, 16, 18, 24, 30, 36, 48
- **Line height:** 1.10, 1.11, 1.20, 1.33, 1.43, 1.50, 1.56, 1.63, 2.00
- **Letter spacing:** -0.0500em at display (48px), -0.0250em at subheading (24–30px), 0.0500em at caption (12px uppercase). Tracking tightens aggressively at large sizes and loosens slightly at small uppercase labels.
- **OpenType features:** `"ss01" on, "cv11" on`

### Type Scale

| Role | Family | Weight | Size | Line Height | Letter Spacing | Token |
|------|--------|--------|------|-------------|----------------|-------|
| caption | — | — | 12px | 1.33 | 0.6px | `--text-caption` |
| body | — | — | 14px | 1.43 | — | `--text-body` |
| body-lg | — | — | 16px | 1.5 | — | `--text-body-lg` |
| subheading | — | — | 18px | 1.56 | — | `--text-subheading` |
| heading-sm | — | — | 24px | 1.33 | -0.6px | `--text-heading-sm` |
| heading | — | — | 30px | 1.2 | -0.75px | `--text-heading` |
| heading-lg | — | — | 36px | 1.11 | -0.9px | `--text-heading-lg` |
| display | — | — | 48px | 1.1 | -2.4px | `--text-display` |

## Tokens — Spacing & Shapes

**Base unit:** 4px · **Density:** compact

Spacing: 4, 8, 12, 16, 20, 24, 48 px.

| Element | Radius |
|---------|-------|
| cards | 24px |
| small | 6px |
| badges | 18px |
| inputs | 18px |
| nested | 10px |
| buttons | 18px |

Shadows: `subtle` = `oklab(0.145 0 0 / 0.05) 0 0 0 1px, rgba(0,0,0,0.1) 0 1px 3px 0, rgba(0,0,0,0.1) 0 1px 2px -1px`.

Layout: page max-width 1280px, section gap 48–80px, card padding 20px, element gap 8px.

## Components

- **Primary filled button:** background #0a0a0a, text #fafafa, no border, radius 18px, padding 0 12px (compact) or 8px 16px, 14px/500, height 36–40px. Tonal contrast, no shadow.
- **Secondary ghost button:** background #f5f5f5, text #0a0a0a, no border, same shape. A tonal sibling of the primary.
- **Outline button:** transparent, 1px #e5e5e5 border, same shape. Preferred inside cards or next to filled controls.
- **Card:** #ffffff, radius 24px, 1px #e5e5e5 border, shadow `0 0 0 1px rgba(23,23,23,0.05), 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)`, padding 20px. Raised but flat.
- **Nested card header/footer:** asymmetric radius (24px top on header, bottom on footer), 20px horizontal padding, transparent.
- **Input:** #f5f5f5 at rest (or transparent inline), no border at rest, 1px ring on focus, radius 18px, padding 8px 10px, 14px/400.
- **Badges:** solid (#171717 on #fafafa), soft (#f5f5f5), outline (transparent). Radius 18px, padding 2px 8px, 12px/500.
- **Sidebar:** #fafafa, one tonal step off the canvas, no divider line.
- **Breadcrumb:** 14px/400, #737373 separators, #0a0a0a current segment. Purely typographic.
- **Stat block:** 12–14px uppercase #737373 label, 30–48px/600 value with tight tracking. No card chrome.
- **Search trigger:** #f5f5f5, #737373 text, radius 18px, ⌘K hint right-aligned.
- **Destructive:** #e7000b text or icon; the only hue, only for destructive actions.

## Do's and Don'ts

### Do
- Use #0a0a0a on #ffffff for filled buttons — the dark inversion is the only primary action treatment.
- Maintain 18px radius on all buttons, inputs, and badges for perfect pill geometry; use 24px radius only on cards.
- Set display headlines at 48px/600 with -0.05em tracking.
- Reserve #e7000b exclusively for destructive states.
- Stack card shadows as 1px hairline + 1px + 2px offset — barely-perceptible elevation.
- Use #f5f5f5 for secondary surfaces and inputs, #fafafa for sidebar: the three-tone surface stack (canvas → soft → paper) creates layering without borders.

### Don't
- Introduce chromatic brand colors beyond #e7000b.
- Use radii other than 18px (interactive) or 24px (containers).
- Skip the 1px hairline border on cards — the shadow alone does not define the edge.
- Set body text below 14px.
- Apply gradients, colored shadows, or accent fills — every surface is a solid tone.
- Use letter-spacing wider than 0.05em or tighter than -0.05em.

## Surfaces

| Level | Name | Value | Purpose |
|-------|------|-------|---------|
| 0 | Canvas | `#f5f5f5` | Page background |
| 1 | Sidebar | `#fafafa` | Navigation surface |
| 2 | Card | `#ffffff` | Content container |
| 3 | Input Fill | `#f5f5f5` | Resting input |

## Elevation

- **Card:** `0 0 0 1px rgba(23,23,23,0.05), 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)`
- **Button (filled):** none — tonal contrast only
- **Input (focus):** 1px ring, no offset shadow

## Imagery

Minimal: the UI components are the imagery. Thin-stroke icons (1.5–2px) in ink or mid gray, used sparingly.

## Design Philosophy

(1) Achromatic by default — color is absence, not expression; (2) radius defines hierarchy — 18px interactive, 24px containers; (3) elevation is whisper-quiet — 1px hairlines and tonal contrast rather than drop shadows.
