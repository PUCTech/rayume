# Vercel — Style Reference
> Typeset terminal on white paper

> Saved as a reference for Rayume's clean pass (see [`README.md`](README.md)). Not our tokens: we keep paper, ink, ultramarine and Geist.

**Theme:** light

Disciplined monochrome: a near-white canvas (#fafafa), black typography, hairline borders, no decorative colour. Geist Sans whispers at hero scale with weight 400–450 and -0.06em tracking, while Geist Mono stamps labels, metadata and code in 11–13px caps. Buttons are 6px-radius rectangles or pills in black-on-white or white-on-black. Surfaces stack as #fafafa → #ebebeb → #171717: depth through tonal value, not shadow or colour. 4px grid, compact density.

## Tokens — Colors

| Name | Value | Role |
|------|-------|------|
| Paper White | `#fafafa` | Page canvas |
| Pure White | `#ffffff` | Elevated cards, inputs |
| Hairline | `#ebebeb` | 1px borders on buttons, links, cards |
| Ash | `#c9c9c9` | Disabled text |
| Smoke | `#a8a8a8` | Tertiary text, placeholders |
| Graphite | `#8f8f8f` | Footer micro-copy |
| Slate | `#7d7d7d` | Logo strips |
| Stone | `#666666` | Muted captions, helper text |
| Charcoal | `#4d4d4d` | Body paragraphs, card descriptions |
| Obsidian | `#171717` | Headings, filled buttons |
| Carbon | `#000000` | Icons and the ▲ mark only |
| Terminal Green | `#297a3a` | ✓ confirmations, small accents |
| Spectrum / Solar gradients | — | Marketing hero accents only |

## Tokens — Typography

- **Geist Sans** (400, 450, 500): sizes 14, 16, 30, 56, 64. -3.84px at 64px, -3.36px at 56px, -1.5px at 30px, normal at body. Line height 1.0 at display.
- **Geist Mono** (400–600): sizes 8–14, uppercase eyebrows at 11–12px with +0.071em tracking.

| Role | Size | Line Height | Letter Spacing |
|------|------|-------------|----------------|
| eyebrow | 11px | 1.5 | +0.071em (mono, uppercase) |
| caption | 13px | 1.54 | — |
| body | 16px | 1.5 | — |
| heading | 30px | 1.1 | -1.5px |
| heading-lg | 56px | 1 | -3.36px |
| display | 64px | 1 | -3.84px |

## Tokens — Spacing & Shapes

Compact. Spacing 4–44px plus 208. Radii: nav 2px, cards 6px, buttons 6px, pills 9999px. Shadows: `0 0 0 1px rgba(0,0,0,0.08), 0 0 0 1px #fafafa` (card ring), `0 0 0 1px #ebebeb` (ghost button). Page max-width 1280px, section gap 96–128px, card padding 16px, element gap 12px.

## Components

- **Filled black button:** #171717, white text, 6px radius, 12px horizontal padding, 14px/400. The strongest weight on the page.
- **Ghost outline button:** transparent, #4d4d4d text, 1px #ebebeb ring (box-shadow), 6px radius.
- **Pill button:** 9999px radius, for dense chrome like the nav.
- **Text link:** no background or border.
- **Bordered card:** white, 6px radius, double-ring box-shadow border, 16px padding. Depth from hairline, never shadow.
- **Inverted card:** #171717, white text — used sparingly to break an all-light grid.
- **CLI output panel:** mono 12–13px, ▲ before commands, ✓ in green before confirmations.
- **Logo strip:** 7+ grayscale logos with 24–32px gaps.
- **Eyebrow label:** mono 11px uppercase, +0.071em, 12px gap before its heading.
- **Top nav:** 64px, sticky, #fafafa with backdrop blur, no bottom border.
- **Hero:** oversized headline left, brand glyph centre, eyebrow stack right. No background image.
- **Feature card grid:** 2-up bordered cards, 30px title, 14–16px #4d4d4d description, small product mockup inside.

## Do's and Don'ts

### Do
- #171717 for text and filled buttons, not pure black.
- One small radius on cards and buttons; full pill only for nav actions.
- Headlines at 400–450 with tight tracking at large sizes.
- Depth with hairline rings, never drop shadows.
- Space sections 96–128px with no background shifts or dividers.

### Don't
- Add colour outside the green confirmation and the marketing gradients.
- Use drop shadows for elevation.
- Use light or bold weights for headlines.
- Set display line-height above 1.0.

## Surfaces

| Level | Value | Purpose |
|-------|-------|---------|
| 0 | `#fafafa` | Page canvas |
| 1 | `#ffffff` | Cards (hairline, not shadow) |
| 2 | `#171717` | Inverted panels |

## Imagery and layout

Sparse and functional: the ▲ mark, grayscale customer logos, light-mode product mockups in bordered cards. No photography or illustration. Max-width 1280px, alternating bands (logo strip, two-column heading + mockup, three-up feature grid) separated by space alone. Body 14–16px at 1.43–1.5; values shift #171717 → #4d4d4d → #666666, never a tint.
