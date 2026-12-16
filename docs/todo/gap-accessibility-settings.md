# Settings → Accessibility: reduce motion, more contrast and underlined links, each one following the device

> Kind: `gap`. Found: 2026-12-16 in a product discussion on `feat/x-settings` (`6670be6`).
> Blocks: a team decision. **Whoever picks this up asks the team the questions below first** and writes the answers here before building anything.

## Who has it

None of the big products ship one "accessibility mode" switch. They make the site accessible by default, follow the device (`prefers-reduced-motion`, `prefers-contrast`) and offer a few specific overrides, each defaulting to "match my device":

- **X:** Settings → Accessibility: Increase color contrast, Reduce motion, image description reminders. Font size sits under Display.
- **GitHub:** Settings → Accessibility: motion (sync with system, on, off), underline links, keyboard shortcut toggles. High-contrast and colour-blind themes under Appearance.
- **Discord:** Accessibility: reduced motion synced with the computer, saturation, underline links, chat font scaling and zoom.
- **Slack:** zoom, a simpler layout for screen readers, animations on or off, how Tab moves focus.
- **Apple, Google:** mostly the device's own settings, which their web apps follow.

One switch that rewrites the page is the overlay-widget pattern (accessiBe and the like): accessibility advocates reject it, and the FTC fined accessiBe in 2025 over its claims. **Not that.**

## What we have today

- Every token pair passes AA ([`design/README.md`](../design/README.md#colour)), but muted text (`text-ink/45`…`/60`) fails on many pages: [`contradiction-muted-text-contrast.md`](contradiction-muted-text-contrast.md).
- The device's reduced-motion setting is respected: 41 files under `frontend/app` use `motion-reduce:`, and the ocean band pauses. There's no in-app override.
- A visible 2px `accent-text` focus ring.
- Appearance (a Dark mode switch that follows the device until flipped) is its own Settings page, kept on the device and read before the first paint (`settings/appearance/`, the root layout's script). It's only there while dark mode is behind its flag.
- Settings is laid out as X's (`settings/frame.tsx`); a new page is one row in `settingsPages` (`resumes/shared.tsx`).

## What the docs say

[`design/README.md`](../design/README.md), Accessibility: "every pair passes AA", the focus ring, and "always respect `prefers-reduced-motion`". Nothing about an Accessibility page in Settings.

## Questions to ask first

1. **Which settings?** Proposed: Reduce motion, Increase contrast, Underline links. Also wanted: a text size slider, a dyslexia-friendly font, colour-blind-safe status colours, turning keyboard shortcuts off?
2. **Where is it kept?** On the device (like Appearance: no backend, applies before the first paint, doesn't follow you) or on the account (a `users` column, follows you everywhere, needs a migration and `PATCH /me`)?
3. **Signed out too?** Only in Settings, or also somewhere on the public pages (the footer, beside the language switch)?
4. **Fix the contrast debt first?** [`contradiction-muted-text-contrast.md`](contradiction-muted-text-contrast.md) should probably land before "Increase contrast", so the default already passes AA and the setting is a step beyond it.
5. **Does Appearance fold into this page** once dark mode ships, or stay its own page?

## Proposed change

If the answers are the defaults above (three settings, kept on the device, signed-in Settings only):

1. `/settings/accessibility`, a row in `settingsPages` with Languages under the line, laid out like X's page. Each setting is a radio list: Match my device, On, Off.
2. The root layout's first-paint script sets `data-motion="reduce"`, `data-contrast="more"` and `data-links="underline"` on `<html>` from `localStorage`, falling back to the media queries.
3. `globals.css`: redefine Tailwind's `motion-reduce` variant to also match `[data-motion="reduce"]`, so the 41 files need no change. Pause the ocean and the demos the same way.
4. Increase contrast: a `[data-contrast="more"]` block raising muted ink (`/45`…`/60` → `/75`) and hairlines (`ink/10` → `ink/25`), also under `@media (prefers-contrast: more)`.
5. Underline links: `[data-links="underline"] a { text-decoration: underline }`, except buttons styled as links.
6. Copy in both languages; docs: `design/README.md` (Settings, Accessibility), `PROJECT.md`.

## Options

- A) The three settings on the device (above). **Recommended to start.**
- B) A + kept on the account: a `users.accessibility jsonb` column validated with Pydantic, returned by `GET /me` and set by `PATCH /me`, synced to the device like the language.
- C) A + a text size slider: scale the root font size. Many sizes are fixed in pixels (`text-[15px]`), so it means moving those to `rem` first, which is a large sweep. Browser zoom already works meanwhile.

## Effort and tests

A: 1–2 days. B: +1 day. C: +2–3 days for the `px` → `rem` sweep. Playwright: each setting changes `<html>` and survives a reload; Reduce motion On stops an animation with the device set to allow motion; Increase contrast passes axe's `color-contrast` with the setting on; both languages, at 390 and 1440 px.
