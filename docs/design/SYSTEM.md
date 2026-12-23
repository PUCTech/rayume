# Rayume design system

> Status: **current**. Every page follows this file. Tokens live in `frontend/app/globals.css`; what a page does lives in its code.

**In one line:** a calm, editorial product in a felt world. Warm paper, ink, Geist Serif titles, Geist Sans text, 1px hairlines, white cards, one ultramarine used only where something happens, and one kind of picture: felt hills, cotton clouds and plush rays.

## 0. One style

The site has one look. A new page is made from these parts and adds none:

| A page that | Opens on |
|---|---|
| Sells (`/`, `/pricing`) | The felt world across the window, the title in its sky |
| Teaches (a guide, the blog) | One cover: a felt place in a `rounded-[32px]` box, the title in its sky, one ray |
| Lists or states (resources, templates, docs, contact, legal, a post) | Paper, with `pageTitle` |
| Lets you in (sign in, sign up, reset, verify, forgot password) | The felt world, with the form on one white card (on paper beside it for sign up on desktop) |

- **No other kind of picture**: no metal, smoke, water, photos, blobs, glows, big pixels, black covers or solid ultramarine panels. The one exception is the About letter with its stamp, which is a real letter.
- **One title size**: `pageTitle` from `components/site`. Only the landing's hero is larger.
- A page that needs something not in this file changes this file first, in the same PR, with Raul's yes.

## 1. Tokens (all in `frontend/app/globals.css`, never raw hex)

| Role | Token / class | Notes |
|---|---|---|
| Page | `bg-paper` (#F4F0EA) | Every page, light only. Dark mode is opt-in from Settings; design light first. |
| Card, input, panel | `bg-surface` (white) + `shadow-card` | `shadow-card` is a 1px hairline plus a whisper shadow. Never add a `ring-1` next to it. |
| Floating (menu, dialog, toast, product window) | `bg-surface` + `shadow-float` | |
| Wells, quiet fills, chips | `bg-mist` or `bg-ink/[0.04]` | |
| Hairline rules and dividers | `border-ink/10` (`divide-ink/10`) | |
| Text | `text-ink`, muted `text-ink/70` | **Never under `/65` on paper** (AA). Placeholders are `/50`. |
| Accent | `bg-accent-deep text-white` (buttons), `text-accent-text` (links and small accent text), `bg-accent/10` (soft highlight) | One accent per view, where the action is. Never as decoration or a background wash. |
| Status | `error`/`warning`/`success` + their `-text` shade | The word goes in `-text`, always with an icon or word, never colour alone. |

### Colour, subtly (added 2026-12-18)

More colour, never louder. Use the tints mixed from our own accent and success colours, not new hues:

| Token | Use |
|---|---|
| `bg-wash` | A section band on paper (every other landing section, with `border-y border-ink/[0.06]`), the hero's top fade, quiet page heads. |
| `bg-tint` | Chips, icon tiles, the selected row or filter, a highlighted card, a keyword mark (`bg-tint text-accent-text`). |
| `bg-sky` | A stronger mark: an active filter's fill, a focused field's halo, a progress track. |
| `bg-mint` + `text-success-text` | Positive facts: metrics, "Applied", "Ready to send". |

Company and app logos keep their **real brand colours** (Nubank purple, iFood red, Stripe indigo, the AI apps), which is colour taken from the material. Keep ink text on every tint (AA).

The signed-in app has no pictures: its chrome is neutral (the sidebar's current item is an ink wash), and a resume page lies on `bg-shallows` in the editor and the template drawer, on an ink wash beside the chat.

### The felt world

`app/[lang]/plush.ts` holds the rays and the hills, clouds and sun. `app/[lang]/(home)/sewn.tsx` puts them in a box: `<Place hills sky>` is the scenery and `<Plush who>` one ray.

- Every box has its own two colours, so the page never turns one blue. The auth pages share the landing's blue. Hills take the job's brand or the template's colour when there is one. At night all boxes share one sky.
- The dither is only fine shading on lit, sewn objects. Never put a dot pattern on a flat panel.
- One ray to a box, never over text. On phones, leave it room or leave it out.
- All boxes share one WebGL context (`sewn-stage.ts`). Never open one per box.
- Words on a place are ink, sit at its top left and set `words`, which keeps the clouds, and the sun on phones, from behind them.
- Not in the signed-in app, docs or legal pages.
- Resumes on the landing have round corners (`rounded-[24px]`), a hemmed header in the job's colour and the pixel face (`<Face />`). A page image from `public/resumes/` stays exactly as typeset; only its corners are rounded.

## 2. Type

| Use | Classes |
|---|---|
| Page title `h1` | `pageTitle` from `components/site` |
| Section `h2` | `font-heading text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em]` |
| Card or panel title `h3` | `font-heading text-[22px] leading-tight tracking-[-0.01em]` (or Geist Sans `text-[15px] font-medium` inside dense UI) |
| Page title in the app | `font-heading text-[30px] leading-tight sm:text-[34px]` |
| Lead | `text-[17px] leading-[1.6] text-ink/70 sm:text-[18px]` |
| Body | `text-[15px] leading-relaxed` |
| UI and small | `text-[14px]`, captions `text-[13px] text-ink/70`, never under 12px |

- `font-heading` is Geist Serif (one weight, no italic). Emphasis comes from size, never from bold, italic or a coloured word.
- Sentence case. **No eyebrows, no uppercase or tracked labels, no mono labels, no 01/02 numbering** (except a real sequence shown as a list), no `→` appended to links, no emoji.

### Line breaks (non-negotiable)

- Headings already get `text-wrap: balance` and paragraphs `pretty` from `globals.css`. Don't override them.
- Every heading and lead gets a **width in `ch`**: titles `max-w-[18ch]` to `max-w-[22ch]`, leads `max-w-[52ch]`, card text `max-w-[44ch]`. Set the width first, then check.
- **Check every heading at 390, 768, 1024 and 1440 px in English *and* pt-BR** (pt-BR runs about 20% longer). No line may hold a single word. The shorter phrase goes on top. Never break inside a name, a number and its unit, or a brand ("Rayume", "Nubank", "3.8 s", "1 page"): join them with ` `.
- Buttons and chips never wrap (`whitespace-nowrap`). Make the label shorter if it would.

## 3. Layout

- Container: `mx-auto max-w-7xl px-5 sm:px-8` (`<Container>`), 80rem: use the width. The nav pill matches it (`--page-w`, 76rem).
- Section rhythm: `py-16 lg:py-24` (`<Section>`). The hero has its own spacing. Dense beats sparse: a screen should show more content than paper.
- Section head (`<SectionHead>`): left-aligned. Title on the left (`lg:col-span-7`), an optional lead on the right (`lg:col-span-4 lg:col-start-9`, aligned to the title's baseline with `lg:self-end`). Content goes below it at `mt-10 lg:mt-12`. Everything is left-aligned. Only the closing call may centre.
- Grids start at `grid-cols-1`. Cards in a row are **not** three identical cards. Vary their span (bento) or turn the row into a list.
- Radii: controls `rounded-full` (pills), cards `rounded-2xl` (16px), large panels and product windows `rounded-[20px]`, thumbnails and chips inside cards `rounded-lg`. The landing and the covers are rounder: product windows, wells and covers `rounded-[32px]`, pages `rounded-[24px]`.

## 4. Components (`frontend/components/site/`; use them, don't fork them)

`Container`, `Section`, `SectionHead`, `pageTitle`, `Button` (variants `primary`, `secondary`, `ghost`; sizes `md`, `lg`; a link when given `href`), `Card`, `Reveal`, `Stagger`/`StaggerItem`, `Counter`, `useStill`. Read `components/site/index.ts`. If a page needs a new shared piece, build it inside your own area and report it, don't edit `components/site` yourself.

Buttons: primary `bg-accent-deep` for the one main action, secondary white with a hairline, ghost text-only. Labels are 1–3 word verbs ("Build my resume", "Save job"). Touch targets are at least 44px.

## 5. Motion (one vocabulary, `components/site/motion.tsx`)

- Curve: `[0.22, 1, 0.36, 1]`. Durations: hover and press 150–200ms, reveals 600–800ms, the hero entrance in by about 900ms.
- **Hero entrance:** the picture or window settles (fades in, rises 40px or scales from 1.03), then the headline word by word, then the rest in reading order, with the last part starting by 300ms.
- **Reveals:** fade plus 14px rise, once, 70–90ms apart, on **only a third to a half of the sections**. Headings arrive the same way on every page (fade-up). Pictures don't move on scroll.
- **One big moment per page.** On the landing it's the hero's world (below). Other pages get at most one considered moment, such as the editor's live retypeset or the jobs board's drag.
- **Motion that answers the user** is welcome and expected: press (`active:scale-[0.98]`), hover lift (`hover:-translate-y-px`), menus and dialogs opening from their trigger (scale 0.96 to 1 plus fade), list items entering and leaving, toasts, a skeleton turning into content (crossfade, not a jump), number counters when a value changes.
- **Reduced motion** goes straight to the finished state. Use `useStill()` and *always render the same element* with `transition={{ duration: 0 }}`. Never swap a `motion.div` for a `div`, or the server's hidden first frame sticks.
- Pause anything looping while it's off screen (`useInView`).
- **The landing's demos loop.** Each one (the tailoring tour, Experience, the AI chat, the Editor, Proof) plays, rests about 4 s on its finished frame (`REST` in `app/[lang]/(home)/loop.ts`), then plays again, only while on screen. A click that takes over (a job, a state, a note's dot) stops the loop.

## 6. Continuity: one thing travels

The landing (and the app's empty states and examples) follows one person and one job: **Lucas Mendes**, a computer science student at PUC-SP, and a **Backend Engineer** job at **Nubank**. They come back in a new state in each section: his rough notes, then the Master Resume, the Nubank version, the job saved from LinkedIn, the version asked for from Claude, the PDF and ATS parse, the templates showing his data, and "Applied" in the job notebook at the close. Use the same name, the same bullets and the same numbers everywhere (`app/[lang]/(home)/story.ts` holds them). Never invent outcomes ("he got the job"), fake metrics or testimonials.

Read the headings in order: each joins the one before with *so*, *but* or *then*, never *and also*.

## 7. Copy

Plain and direct, a little sassy about competitors and never about the user. No exclamation marks. One short paragraph at most per block. Every page ships in English and pt-BR (`copy({ en, "pt-BR" })`) and you can switch between them on the page.

## 8. Done means

- Typecheck and lint have no errors in your files. 390 and 1440 px screenshots in English and pt-BR are reviewed by eye. No sideways scroll. Headings checked for single-word lines. Reduced motion shows the final state. Skeletons match the loaded layout. Focus is visible (2px `accent-text`). axe stays clean (`e2e/a11y.e2e.ts`).

### The hero's world

`app/[lang]/(home)/hero/`: `world.ts` is a three.js scene drawn very small, then dithered with the felt's grain: cells of 1.5 px or less and close steps, never big pixels; `world-canvas.tsx` loads it as a section's background. Resumes with faces, one per company in the story, stand on hills under the headline. The closing panel shows the same world at night.

`app/[lang]/pricing/rays.ts` is the sewn world with all six rays: cells of 1.5 px or less and ramps of many close steps, so the dots read as texture. Each ray has a name, an accessory and a way of moving; keep them the same wherever they appear.

- **It never holds the page.** No pinned scroll, no scroll-driven animation: people should reach the next section by scrolling once.
- **It answers people:** the resumes watch the pointer and hop when it touches them; a click folds one into a paper plane (a new one drops in); a click on the sky throws a plane; clouds move aside.
- **It is only decoration:** `aria-hidden`, no pointer events, and it listens on its section so links and buttons work as usual.
- **Fallback:** reduced motion and WebGL drawn on the CPU (as in CI) hold one still frame; without WebGL the sky's gradient stays.
- It loads three.js only when its section is near, and stops off screen.
- At night the words are light, so the moon and clouds stay away from them.
- To see it in Playwright with a graphics card, launch with `channel: "chromium"` and `--use-angle=metal` (macOS).

## 9. Pages beyond the landing (added 2026-12-19)

### The page's edges (Safari)
- Safari 26 on iPhone ignores `theme-color`. It paints the status bar by the island and the toolbar at the bottom in the page's own background, read live from `<html>` and `<body>`. The same colour shows in the overscroll gap (the rubber-band bounce past the top or bottom).
- A page whose top isn't paper names its edge with `<Edge name="…" />` (`app/[lang]/edge.tsx`). This sets `<html data-edge>`, and `globals.css` colours the root for it, per breakpoint where the page changes:
  - `water`: the landing, `/pricing`, sign in, reset, verify and forgot password. `--color-water-top` is the flat colour at the top of the hero's sky, and the footer ends on the same colour (`--footer-end`).
  - `signup`: the sky on phones, paper on desktop.
- One colour serves both ends, so it matches the top. Paper pages keep paper, even though the footer ends on the pool.
- Check a new edge by measuring: the root's colour must equal the screenshot's top rows, light and dark, at 390 and 1440.
- Use `<Edge>`, never a `:has()` stylesheet: Next keeps visited routes mounted but hidden, and `<Edge>`'s cleanup runs when a page hides.
- Safari can tint from a fixed element near an edge, so no floating fixed badges near the bottom (the Next.js dev badge is off).

### Phones get their own version of a demo
- When a desktop demo would be screens tall on a phone, build a phone version (`lg:hidden`) instead of stacking the desktop one:
  - Experience plays one note at a time in one card, with dots to pick a note.
  - Sign up opens on the hills with one white card.
- Same story, same copy, same tokens.

### Auth (`app/[lang]/(auth)/frame.tsx`)
- **Sign up** keeps the split:
  - desktop: the form on paper beside the story on the hills (`story.tsx`, Lucas's page with the Nubank terms falling in);
  - phones: the whole page on the hills, a line and the job's terms rising, then the form in one `bg-surface` card, the three providers side by side.
- **Sign in, reset, verify and forgot password** are one quiet card (`Quiet`) on the hills.

### The editor demo (landing)
- Five Rayume cursors, each labelled with its job ("Nubank terms", "Number first", "Shorter", "Stronger verb", "ATS keywords"), take turns:
  - one glides to a line, selects it and retypesets it every 0.7 s;
  - every round they swap lines, so the order keeps changing;
  - desktop stacks the latest four changes beside the page.
- Rewrites keep the facts already on the page: no new numbers.

### Resources covers
- Each guide has its own hills, sky and ray (`looks` in `resources/cover.tsx`), the same on the index, its header and the link to it from the guide before. The blog has one too. Posts are words only.
- The six rays are taken, so a seventh guide shares a ray with new colours.
- Nothing on these pages is pinned or drifts as you scroll, except a guide's contents.

### Extension
- The popup and side panel use the landing's pool banner (`extension/src/pool.jpg`) and the site's buttons, cards and shadows, with tokens copied from `globals.css` (`docs/extension/README.md`).

## 10. Status colours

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

- A status colour only ever means its status. Never decoration, never a brand moment, never a chart series.
- Colour is never the only signal: every status comes with an icon or words (and `sr-only` text where an icon stands alone).
- One pattern for a message: a tint of the base (`/15` on paper or mist, `/12` on white) with the `-text` shade for the words and the base for the icon. No border needed. **Never go past `/20` under text**: `error-text` on `error/25` over mist is 4.49:1.
- An inline field error is `error-text` text under the field and a 2px `error` ring on the field in place of the focus ring's colour.
- Solid fills with white text: `error` (a destructive confirm) and `success` only. A warning is never a solid fill.
- Info is ultramarine, so a page should rarely show info next to a primary button; prefer plain `ink/65` text for low-stakes hints.

## 11. Portuguese (pt-BR)

- **Same shape as the English.** Portuguese runs about 20% longer, and the compositions have no slack: the phone hero must still fit the first screen (its title is two lines, *Sua caça a vagas, todo dia.*), the About letter must still fit its Letter page, and buttons and pills keep their width. Measure the pt-BR page at the same sizes as the English, and cut words before you change a layout.
- **No gendered words about the person.** Write around them: "Candidatura enviada" rather than "Candidatado", "Sair dos outros não tira você daqui" rather than "mantém você conectado". The team's roles on About are worded the same way ("Estágio em…", "Diretoria Comercial").
- **No article before a company's name** (we can't know whether it's "a Stripe" or "o Nubank"): "Adapte um currículo: Nubank", "Para Nubank · Backend Engineer".
- **Job titles stay as people write them on a tech resume in Brazil**, which is usually in English ("Backend Engineer").
- **The resume isn't the interface.** Its section names, months and what the AI writes keep the resume's language; the editor's chat and panels speak the interface's. The form names a resume's sections as the PDF does.
- **The language suggestion** is a full-width ink bar above the nav, led by the Brazilian flag (the pattern Apple and Shopify use): the first thing on the page, pushing it down rather than covering it. It's written in the language it offers: *Ver o Rayume em português?* with Mudar para português (`accent-deep`), Continuar em inglês and a close button. It opens by growing in and isn't a redirect. Either answer is remembered, so it asks once.
- **The switch** (US flag + English | Brazilian flag + Português, each in its own language) sits in the footer and on the sign-in pages, not in the app's sidebar (Settings and ⌘K have it). Flags are SVG icons in the iOS emoji style (`components/flags.tsx`), never emoji, which look different or show as letters on Windows and some Androids.

## 12. Accessibility

- Contrast: every pairing in Colour is AA; don't introduce new ones without checking. Muted text is `ink/65` at the faintest (`/75` over a tinted glow); lower opacities are for icons, separators and placeholders only. axe gates it in `frontend/e2e/a11y.e2e.ts`.
- A control's name starts from what it shows: no `aria-label` that drops visible text (WCAG 2.5.3). A link over a picture with words in it (the resume cards) lies on top of it, empty, with its own label.
- Status never relies on colour alone: an error, warning or success always has an icon or words, and an icon on its own has `sr-only` text.
- Charts don't either: series in one hue must also differ in lightness by a clear step in every theme, or carry a pattern. The jobs chart stripes Tailored, which has Saved's lightness in dark mode (`jobs/charts.tsx`). Audited 2026-12-16: every status colour in `app/` and `components/` comes with an icon or words; onboarding's failed step got a cross.
- Focus: a global `:focus-visible` ring, 2 px `accent-text`, offset 3 px (`globals.css`, `@layer base`).
- Motion: everything animated checks reduced motion: `motion-safe:` / `motion-reduce:` in classes, `reducedMotion()` (`lib/motion.ts`) in JS, never `matchMedia` directly, so Settings' Reduce motion reaches it.
- Semantics: landmarks (`header`, `nav`, `section` with `aria-labelledby`, `footer`), table headers with `scope`, decorative SVGs `aria-hidden`.
- Overscroll: `html` and `body` are `paper`, so macOS rubber-banding never flashes black.
- A resume sheet is paper in every mode: `ResumeSheet` (and the Master pill on it) carry `data-theme="light"`, so dark mode and Increase contrast never turn its ink white on white.

## 13. Loading skeletons (`app/[lang]/skeletons.tsx`)

Every page has a skeleton with its real frame and spacing, so nothing jumps when the content lands: text and pictures become `mist` bones (`Skeleton`, `components/ui/skeleton.tsx`), pills for lines and buttons, `rounded-xl` letter sheets for resumes. The pulse stops under `prefers-reduced-motion`. Each skeleton is one `role="status"` that says "Loading"; the bones are hidden from screen readers.

- **Signed-in pages** show theirs while the session is checked (`app/[lang]/gate.tsx`): signed out, they go to `/login` with a soft `replace` and never draw. Inside the page, a list still loading (resumes, jobs, experience, the profile form) shows its own bones, not "Loading…" text.
- **`loading.tsx`** in each route group shows the same skeletons on a navigation whose page isn't ready. The static pages arrive complete from their prefetch, so this is mostly for the dynamic ones (`/templates/[id]`, the editor).
- **Links:** every link to another page on the site is `next/link`; a plain `<a>` is only for other sites, `#section` jumps, files and the API's sign-in.

## 14. Gotchas we hit

- A pinned (`sticky`) table column needs an opaque background, and that background paints over neighbouring rows' shadows: the highlighted row's glow lost a rectangle. Pin nothing that sits next to a shadow; on phones, rebuild the table instead.
- Fixed `max-width` transitions finish early when the guess is bigger than the content. Animate `grid-template-columns: 0fr → 1fr` (or rows) to reach the real size.
- In `next dev`, edits to `globals.css` sometimes never reach the browser. If a new token or keyframe is missing, restart the dev server and delete `.next/dev`.
