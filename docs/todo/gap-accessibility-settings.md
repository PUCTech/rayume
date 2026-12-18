# Accessibility settings on the Appearance page: each following the device (the audits left)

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
   - **Colour-blind mode: yes (changed later on 2026-12-16, Raul asked for one),** alongside the colour-only audit: Color-blind friendly colors, a switch (off by default) that swaps the status tokens to a red-green safe set. Status still never relies on colour alone.
   - **Zoom / text size: later.** First check the browser's own zoom at 200% reflows with no sideways scroll (WCAG 1.4.4, 1.4.10). A text size setting waits for the `text-[Npx]` → `rem` sweep (227 uses).
   - **Blind mode: no.** Blind people use their own screen reader (VoiceOver, NVDA, TalkBack); no product ships a mode for it. Instead: a screen reader pass (plan, step 6).
2. **Kept on the device**, like Appearance: `localStorage`, applied before the first paint, no backend.
3. **Signed in only:** they live in Settings.
4. **Contrast debt first:** yes, and it's done: muted text is `ink/65` at the faintest.
5. **They live under Appearance:** an Accessibility row on the Appearance page opens `/settings/appearance/accessibility`, as Account and data's topics.

## Plan

0. **Done 2026-12-16:** Increase contrast (grounds too), Underline links and Reduce motion (steps 1–4), switches on Settings → Appearance → Accessibility ([`design/README.md`](../design/README.md), Appearance). Left: the zoom check (step 5) onwards.
1. A Reduce motion switch on the Accessibility page (`/settings/appearance/accessibility`), like the others: it follows the device until flipped.
2. The root layout's first-paint script (already setting `data-theme`, `data-contrast`, `data-links`) also sets `data-motion="reduce"` from `rayume:motion`, falling back to `prefers-reduced-motion`.
3. `globals.css`: redefine Tailwind's `motion-reduce` variant to also match `[data-motion="reduce"]`, so the files using it need no change. Pause the ocean and the demos the same way.
4. Copy in both languages; docs: `design/README.md` (Appearance, Accessibility), `PROJECT.md`.
5. Afterwards: the 200% zoom check. **The colour-only audit is done (2026-12-16):** status colours all carry an icon or words; the jobs chart's Tailored is now striped (it matched Saved's lightness in dark mode, 1.02:1); onboarding's failed step shows a cross. Color-blind friendly colors shipped the same day (see Decided).
6. **Screen reader pass** with VoiceOver over sign-up, onboarding, the editor and tailoring, fixing what it finds. Likely gaps: the editor writes on the real PDF (can every field be reached and edited, or is Code mode the way?); AI waits and the working animations need an `aria-live` start and finish; the chat should read new replies; dialogs, onboarding steps and the jobs notebook must keep focus where you expect it.
7. **Out from behind the flag:** the Appearance page and the first-paint script exist only while dark mode is flagged on (`lib/flags.ts`). When dark mode ships they ship with it, or split them out first if Accessibility should go live sooner.
8. **Tests:** the e2e build runs with the flag off, so nothing covers the switches. Once they're out from behind it: each switch sets its attribute on `<html>` and survives a reload; Increase contrast passes axe's `color-contrast`; both languages, 390 and 1440 px.
9. **The extension** keeps 9 muted classes below `ink/65` (`extension/src`); raise them with a version bump.

## Effort

Reduce motion: about a day. Colour-only audit and zoom check: half a day. Screen reader pass: 1–2 days, more if the editor needs another way in. Text size: 2–3 days for the `px` → `rem` sweep.
