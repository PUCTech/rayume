# Accessibility settings on the Appearance page: reduce motion, more contrast and underlined links, each following the device

> Kind: `gap`. Found: 2026-12-16 in a product discussion on `feat/x-settings` (`6670be6`).
> Blocks: nothing. Decided 2026-12-16, see below; the muted-text contrast fix it waited on has landed.

## Who has it

None of the big products ship one "accessibility mode" switch. They make the site accessible by default, follow the device (`prefers-reduced-motion`, `prefers-contrast`) and offer a few specific overrides, each defaulting to "match my device":

- **X:** Settings → Accessibility: Increase color contrast, Reduce motion, image description reminders. Font size sits under Display.
- **GitHub:** Settings → Accessibility: motion (sync with system, on, off), underline links, keyboard shortcut toggles. High-contrast and colour-blind themes under Appearance.
- **Discord:** Accessibility: reduced motion synced with the computer, saturation, underline links, chat font scaling and zoom.
- **Slack:** zoom, a simpler layout for screen readers, animations on or off, how Tab moves focus.
- **Apple, Google:** mostly the device's own settings, which their web apps follow.

One switch that rewrites the page is the overlay-widget pattern (accessiBe and the like): accessibility advocates reject it, and the FTC fined accessiBe in 2025 over its claims. **Not that.**

## What we have today

- Every token pair passes AA ([`design/README.md`](../design/README.md#colour)), muted text included (`ink/65` at the faintest), and axe gates it in `e2e/a11y.e2e.ts`.
- The device's reduced-motion setting is respected: 41 files under `frontend/app` use `motion-reduce:`, and the ocean band pauses. There's no in-app override.
- A visible 2px `accent-text` focus ring.
- Appearance (a Dark mode switch that follows the device until flipped) is its own Settings page, kept on the device and read before the first paint (`settings/appearance/`, the root layout's script). It's only there while dark mode is behind its flag.
- Settings is laid out as X's (`settings/frame.tsx`); a new page is one row in `settingsPages` (`resumes/shared.tsx`).

## What the docs say

[`design/README.md`](../design/README.md), Accessibility: "every pair passes AA", the focus ring, and "always respect `prefers-reduced-motion`". Nothing about an Accessibility page in Settings.

## Decided (2026-12-16)

1. **Which settings:** Reduce motion, Increase contrast, Underline links. Each defaults to following the device.
   - **Colour-blind mode: no.** Status never relies on colour alone (design rule), so instead audit for meaning carried by colour only (the jobs chart, status dots) and make the default safe for everyone.
   - **Zoom / text size: later.** First check the browser's own zoom at 200% reflows with no sideways scroll (WCAG 1.4.4, 1.4.10). A text size setting waits for the `text-[Npx]` → `rem` sweep (227 uses).
2. **Kept on the device**, like Appearance: `localStorage`, applied before the first paint, no backend.
3. **Signed in only:** they live in Settings.
4. **Contrast debt first:** yes, and it's done: muted text is `ink/65` at the faintest.
5. **They live on the Appearance page** (`settings/appearance/`), beside Dark mode. No separate Accessibility page.

## Plan

1. Switches on the Appearance page (Reduce motion, Increase contrast, Underline links), like Dark mode: each follows the device until flipped.
2. The root layout's first-paint script sets `data-motion="reduce"`, `data-contrast="more"` and `data-links="underline"` on `<html>` from `localStorage`, falling back to the media queries.
3. `globals.css`: redefine Tailwind's `motion-reduce` variant to also match `[data-motion="reduce"]`, so the files using it need no change. Pause the ocean and the demos the same way.
4. Increase contrast: a `[data-contrast="more"]` block (light and dark) raising muted ink and hairlines (`ink/10` → `ink/25`), also under `@media (prefers-contrast: more)`.
5. Underline links: `[data-links="underline"] a { text-decoration: underline }`, except buttons styled as links.
6. Copy in both languages; docs: `design/README.md` (Appearance, Accessibility), `PROJECT.md`.
7. Afterwards: the colour-only audit and the 200% zoom check.

## Effort and tests

A: 1–2 days. B: +1 day. C: +2–3 days for the `px` → `rem` sweep. Playwright: each setting changes `<html>` and survives a reload; Reduce motion On stops an animation with the device set to allow motion; Increase contrast passes axe's `color-contrast` with the setting on; both languages, at 390 and 1440 px.
