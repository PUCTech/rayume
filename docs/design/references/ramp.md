# Ramp — Style Reference
> Editorial finance desk, black-and-white pages with a single neon highlighter.

> Saved as a reference for Rayume's clean pass (see [`README.md`](README.md)). Not our tokens: we keep paper, ink, ultramarine and Geist.

**Theme:** light

Ramp operates as a black-and-white editorial system punctuated by a single highlighter-yellow accent. The interface stays nearly monochrome: warm off-white canvas, white cards, hairline gray borders, and deep near-black text. That one vivid chartreuse (#e4f222) appears only where money moves — CTAs, live counters, active states. Typography is a single-weight neo-grotesque (lausanne) at 400, used at large display sizes with tight leading (~1.0 at 64px) and positive tracking on small uppercase labels. Components are flat, hairline-bordered and shadow-free: cards rest on borders, not shadows, with 12–16px radii; buttons are 6px-radius rectangles. Density is comfortable, rhythm is 8/12/16/24px, motion is moderate and utility-focused.

## Tokens — Colors

| Name | Value | Role |
|------|-------|------|
| Highlighter Yellow | `#e4f222` | Primary action fill, live counters, active states — the only accent |
| Ink | `#0c0a08` | Primary text, headings |
| Obsidian | `#1a1919` | Dark panels, inverted sections |
| Paper | `#ffffff` | Cards, modals |
| Bone | `#f4f2f0` | Page canvas, subtle washes, hover backgrounds |
| Ash | `#6d6c6b` | Secondary text, captions |
| Hairline | `#e5e7eb` | Card borders, dividers — hairlines replace shadows |
| Smoke | `#d3d3d3` | Subtle borders, skeleton states |

## Tokens — Typography

lausanne, weight 400 only (substitute Inter / Söhne), `"ss01" on`. Hierarchy comes from size and tracking, never weight.

| Role | Size | Line Height |
|------|------|-------------|
| caption | 10px (uppercase, +0.018em) | 2.2 |
| body | 16px | 1.5 |
| subheading | 20px | 1.3 |
| heading-sm | 24px | 1.17 |
| heading | 28px | 1.14 |
| heading-lg | 40px | 1.05 |
| display | 64px | 1 |

## Tokens — Spacing & Shapes

Base 4px, comfortable density. Spacing 4 → 156px. Radii: tags 6px, buttons 6px, inputs 10px, wash cards 12px, cards 16px. One shadow only: `rgba(255,255,255,0.6) 0 0 2px inset` on the nav. Page max-width 1200px, section gap 64–128px, card padding 20–24px, element gap 8px.

## Components

- **Primary button:** 6px radius, #e4f222 fill, ink text, no border, 20px horizontal padding, ~44px tall. The only chromatic button.
- **Outlined button:** transparent, 1px ink border, ink text.
- **Ghost / link button:** transparent, no border; hover fills with Bone.
- **Square icon button:** 16px padding, Bone fill, 12px radius.
- **Content card:** 16px radius, white, 1px #e5e7eb border, no shadow, 20px padding. The dominant card.
- **Wash card:** 12px radius, Bone fill, no border. Muted callouts.
- **Email input:** 10px radius, transparent, 1px rgba(33,33,33,0.1) border, sits flush beside the primary button.
- **Testimonial card:** content card with a logo badge, name, title, quote.
- **Live counter ticker:** full-width Obsidian band, 10px uppercase Ash labels, white 14px values.
- **Sticky nav:** white, 1px bottom border, frosted inset highlight, 40px announcement bar above.
- **Hero product screenshot:** browser-chrome frame, shadow-free white panels.
- **Logo grid:** hairline grid cells, grayscale logos, one dark pull-quote cell breaks the rhythm.

## Do's and Don'ts

### Do
- One weight; hierarchy through size and tracking.
- Use the accent only for primary actions, live counters and active states — never as a wash or decoration.
- Express card elevation with 1px borders on white fills.
- Set display headlines at 64/48/40px with line-height ≤ 1.05.
- Small positive tracking on tiny uppercase labels.

### Don't
- Add a second chromatic accent.
- Put box-shadow on cards, modals or panels.
- Use the darkest ink as a large background fill.
- Center body text or headlines — left-aligned in centered containers.
- Add decorative gradients, illustrations or stock photos — typography, product screenshots and grayscale logos only.

## Surfaces

| Level | Name | Value | Purpose |
|-------|------|-------|---------|
| 1 | Canvas | `#f4f2f0` | Page background, paper-like |
| 2 | Card | `#ffffff` | Content surface |
| 3 | Wash | `#f4f2f0` | Secondary surface, hover |
| 4 | Inverted | `#1a1919` | Dark panels, footer |
| 5 | Action | `#e4f222` | Active states, high-emphasis fills |

## Elevation

Entirely hairline 1px borders and tonal shifts (Bone → White → Inverted). No drop shadows.

## Layout

Max-width ~1200px, left-aligned. Hero: 64px headline + 24px sub + input+button, over a product screenshot that bleeds right. Light editorial bands (64–128px padding) with one full-bleed dark band. Two-column text/visual feature blocks. Generous whitespace, tight typographic columns, rhythmic full-bleed interruptions rather than card grids.

## Motion

0.3–0.4s ease-out on color, background, border — not transform theatrics. Motion signals state change only. Backdrop blur on the sticky nav and overlays.

## Signature choices

1. Single-weight type; 64px headlines at line-height 1.0 read as pull-quotes.
2. One accent rule: it only appears where something happens.
3. Hairlines over shadows.
4. Tight display, airy micro-labels.
