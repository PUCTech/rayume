# Rayume design system

> Status: **current**. Every page follows this file. Tokens live in `frontend/app/globals.css`; what a page does lives in its code.

**In one line:** white page, black type, one ultramarine, the real product as the picture, and one piece of art: a sky of colour and dots behind the head of a page. The references are Stripe, Linear, Vercel, Attio, Notion and Mercury.

## 0. One style

The site has one look. A new page is made from these parts and adds none:

| A page that | Opens on |
|---|---|
| Sells (`/`) | A full-screen sky of colour and dots that fades into the page, with the title beside a pile of real resumes that peels itself. Each page has the tab of the company it was written for |
| Sells (`/pricing`) | `pageTitle` on the sky, then one sheet: the length of the search in its header, the three plans under it. Every total is listed on the page |
| Lists (templates, resources) | `pageTitle` on the sky, with the real thing beside or right under it |
| Teaches (a guide, the blog) | One cover in that guide's colour: the title at the left, a small working scene from the guide at the right |
| States (contact, about, legal, a missing page) | `pageTitle` on the sky, the content on a white sheet |
| Explains (docs, a post) | The page, with `pageTitle` and no art |
| Lets you in (sign in, sign up, reset, verify, forgot password) | The form on one white card over the sky (on the page beside the story for sign up on desktop) |

- **Show the product.** A section's picture is a working piece of Rayume in a window. The art only stands behind it.
- **No other kind of picture**: no characters, scenery, stock photos, blobs or glows. The exceptions are the About letter with its stamp, which is a real letter, the sky, `Ground`, the eye drawn in characters that stands for the ATS, and the mantas, who appear only around paying: Stripe's page, `/pricing/payment` (its sky turns green once paid) and the banner that says a plan is on.
- **No two sections in a row share a layout.** Never "heading, paragraph, card with a coloured ground" as the default.
- **One title size**: `pageTitle` from `components/site`. Only the landing's hero is larger.
- A page that needs something not in this file changes this file first, in the same PR, with Raul's yes.

## 1. Tokens (all in `frontend/app/globals.css`, never raw hex)

| Role | Token / class | Notes |
|---|---|---|
| Page | `bg-paper` (white) | Every page, light only. Dark mode is opt-in from Settings; design light first. |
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
| `bg-wash` | A quiet panel, such as an empty state. |
| `bg-tint` | Chips, icon tiles, the selected row or filter, a highlighted card, a keyword mark (`bg-tint text-accent-text`). |
| `bg-sky` | A stronger mark: an active filter's fill, a focused field's halo, a progress track. |
| `bg-mint` + `text-success-text` | Positive facts: metrics, "Applied", "Ready to send". |

Company and app logos keep their **real brand colours** (Nubank purple, iFood red, Stripe indigo, the AI apps), which is colour taken from the material. In dark mode `brandInk` (`(home)/brand-logo.tsx`) lifts them toward the ink until they read, and a black mark turns white. Keep ink text on every tint (AA).

The signed-in app has no pictures, except the manta on the banner for a new plan: its chrome is neutral (the sidebar's current item is an ink wash), and a resume page lies on `bg-shallows` in the editor and the template drawer, on an ink wash beside the chat.

### The sky and the dots

`<PageSky>` (`app/[lang]/page-sky.tsx`) puts the landing's sky behind the head of a page and fades into white. Its parent spans the page and is `relative isolate`.

- `sky` leaves the left clear, for a title at the left. `skyWide` is for the auth pages and the missing page. `skyPlain` has no dots, for pages where the text runs over it.
- Text over the sky must still pass AA. Long text lies on a white sheet or on plain paper.
- One canvas per page head. It stops off screen, and reduced motion gets one still frame.
- Not in the signed-in app or the docs.

### Behind the landing's white sections

- `Chapter` takes `ground` (`(home)/kit.tsx`): one faint ultramarine glow and a lattice of dots, on alternating sides. It drifts on its own, never with the scroll.
- The one dark section and the footer are the only black on the page. The footer is black on every page.

## 2. Type

| Use | Classes |
|---|---|
| Page title `h1` | `pageTitle` from `components/site` |
| Section `h2` | `<SectionHead>`: the title in ink, then the lead in grey under it, smaller |
| Card or panel title `h3` | `font-heading text-[22px] leading-tight tracking-[-0.01em]` (or Geist Sans `text-[15px] font-medium` inside dense UI) |
| Page title in the app | `font-heading text-[30px] leading-tight sm:text-[34px]` |
| Lead | `text-[17px] leading-[1.6] text-ink/70 sm:text-[18px]` |
| Body | `text-[15px] leading-relaxed` |
| UI and small | `text-[14px]`, captions `text-[13px] text-ink/70`, never under 12px |

- `font-heading` is Geist Sans, medium and tight. Emphasis comes from size and from ink against grey, never from bold, italic or a coloured word. Only the wordmark and the resumes themselves are serif.
- Sentence case. **No eyebrows, no uppercase or tracked labels, no mono labels, no 01/02 numbering** (except a real sequence shown as a list), no `→` appended to links, no emoji.

### Line breaks (non-negotiable)

- Headings already get `text-wrap: balance` and paragraphs `pretty` from `globals.css`. Don't override them.
- Every heading and lead gets a **width in `ch`**: titles `max-w-[18ch]` to `max-w-[22ch]`, leads `max-w-[52ch]`, card text `max-w-[44ch]`. Set the width first, then check.
- **Check every heading at 390, 768, 1024 and 1440 px in English *and* pt-BR** (pt-BR runs about 20% longer). No line may hold a single word. The shorter phrase goes on top. Never break inside a name, a number and its unit, or a brand ("Rayume", "Nubank", "3.8 s", "1 page"): join them with ` `.
- Buttons and chips never wrap (`whitespace-nowrap`). Make the label shorter if it would.

## 3. Layout

- Container: `mx-auto max-w-7xl px-5 sm:px-8` (`<Container>`), 80rem: use the width. The nav bar matches it (`--page-w`, 76rem).
- Section rhythm: `py-16 lg:py-24` (`<Section>`). The hero has its own spacing. Dense beats sparse: a screen should show more content than paper.
- Section head (`<SectionHead>`): the title and its lead stacked at the left, content below at `mt-10 lg:mt-12`. Only the closing call may centre.
- Grids start at `grid-cols-1`. Cards in a row are **not** three identical cards. Vary their span (bento) or turn the row into a list.
- Radii: controls `rounded-full` (pills), every container `rounded-2xl` (12px), rows and small things inside `rounded-lg`.

## 4. Components (`frontend/components/site/`; use them, don't fork them)

`Container`, `Section`, `SectionHead`, `pageTitle`, `Button` (variants `primary`, `secondary`, `ghost`; sizes `md`, `lg`; a link when given `href`), `Card`, `Reveal`, `Stagger`/`StaggerItem`, `Counter`, `useStill`. Read `components/site/index.ts`. If a page needs a new shared piece, build it inside your own area and report it, don't edit `components/site` yourself.

Buttons: primary `bg-accent-deep` for the one main action, secondary white with a hairline, ghost text-only. Labels are 1–3 word verbs ("Build my resume", "Save job"). Touch targets are at least 44px.

The fit score is always `FitMark` (a card, a row) or `FitScore` (the job itself) from `app/[lang]/fit.tsx`, which the extension uses too: "72/100", never a percentage, and never red or amber for a low one.

## 5. Motion (one vocabulary, `components/site/motion.tsx`)

- Curve: `[0.22, 1, 0.36, 1]`. Durations: hover and press 150–200ms, reveals 600–800ms, the hero entrance in by about 900ms.
- **Hero entrance:** the picture or window settles (fades in, rises 40px or scales from 1.03), then the headline word by word, then the rest in reading order, with the last part starting by 300ms.
- **Reveals:** fade plus 14px rise, once, 70–90ms apart, on **only a third to a half of the sections**. Headings arrive the same way on every page (fade-up). Pictures don't move on scroll.
- **One big moment per page.** On the landing it's the peeling page; on pricing, the figures rolling when the length changes. Other pages get at most one considered moment, such as the editor's live retypeset or the jobs board's drag.
- **Motion that answers the user** is welcome and expected: press (`active:scale-[0.98]`), hover lift (`hover:-translate-y-px`), menus and dialogs opening from their trigger (scale 0.96 to 1 plus fade), list items entering and leaving, toasts, a skeleton turning into content (crossfade, not a jump), number counters when a value changes.
- **Between pages** (`app/[lang]/template.tsx`, `::view-transition` in `globals.css`): the old page fades out in 90ms, the new one in within 240ms, and what both pages share stays still. A bar or sidebar that several pages have gets its own `view-transition-name`.
- **Reduced motion** goes straight to the finished state. Use `useStill()` and *always render the same element* with `transition={{ duration: 0 }}`. Never swap a `motion.div` for a `div`, or the server's hidden first frame sticks.
- Pause anything looping while it's off screen (`useInView`).
- **Nothing follows the scroll**: no parallax, no pinned scenes.
- **The landing's demos loop** on timers (`useSteps` in `(home)/kit.tsx`): steps of 0.4 to 2.5 s, a longer rest on the finished frame, only while on screen, at a constant height. A pick stops the loop.

## 6. Continuity: one thing travels

The landing (and the app's empty states and examples) follows one person and one job: **Lucas Mendes**, a computer science student at PUC-SP, and a **Backend Engineer** job at **Nubank**. They come back in a new state in each section. Use the same name, the same bullets and the same numbers everywhere (`app/[lang]/(home)/story.ts` holds them). A resume drawn in a demo is a full page of real text (`<Paper>`), never grey bars or three lines. Never invent outcomes ("he got the job"), fake metrics or testimonials.

A claim about a named competitor (`sections/compare.tsx`) is checked on its own site or listing first, and the table says when.


## 7. Copy

Plain and direct, a little sassy about competitors and never about the user. A heading states something true about the reader's job hunt or what Rayume does with it ("Three weeks later, they call."), never the section's name ("Questions, answered"). Around a payment or an error, use the words people expect ("Pagamento confirmado"), never a clever line. No exclamation marks. One short paragraph at most per block. Every page ships in English and pt-BR (`copy({ en, "pt-BR" })`) and you can switch between them on the page.

## 8. Done means

- Typecheck and lint have no errors in your files. 390 and 1440 px screenshots in English and pt-BR are reviewed by eye. No sideways scroll. Headings checked for single-word lines. Reduced motion shows the final state. Skeletons match the loaded layout. Focus is visible (2px `accent-text`). axe stays clean (`e2e/a11y.e2e.ts`).

## 9. Pages beyond the landing

### Phones get their own version of a demo
- When a desktop demo would be screens tall on a phone, build a phone version (`lg:hidden`) instead of stacking the desktop one:
- Same story, same copy, same tokens.

### Auth (`app/[lang]/(auth)/frame.tsx`)
- **Sign up** keeps the split:
  - desktop: the form on paper beside the story (`story.tsx`, Lucas's page with the Nubank terms falling in);
  - phones: a line and the job's terms rising, then the form in one `bg-surface` card, the three providers side by side.
- **Sign in, reset, verify and forgot password** are one quiet card (`Quiet`) over the sky. No footer: the language switch is beside the logo, and sign in fits a 1280 × 720 window without scrolling.

### The landing's measures
Measured on Stripe, Linear, Vercel, Ramp, Mercury, Attio, Notion and Cursor (December 2026):

| What | Phone | Desktop |
|---|---|---|
| Section title (`Statement`) | 28px | 40px |
| Its grey second sentence, on its own lines under the title | 18px | 22px |
| Title to component | 40px | 64px |
| Between sections | 112px | 160px |
| Panel padding | 24px | 32 to 40px |
| Body, line height | 16px, 24px | the same |
| Text inside a demo | 12px or more, except on a drawn resume | the same |

- Panels are a 1px `ink/10` line with no shadow, and cells inside one are split by the same line. Only a floating window gets a shadow.
- Rewrites keep the facts already on the page: no new numbers.

### Resources covers
- Each guide has its own colour (`tones` in `resources/cover.tsx`), the same on the index, its header and the link to it from the guide before. The blog has one too. Posts are words only.
- The index is one numbered path, not a grid of cards. No filters, search or newsletter while there are this few pieces.
- A cover shows a scene (`resources/scenes.tsx`): a small loop of what the guide teaches, with figures that are in the guide. A new guide ships with its own, in both languages.
- Nothing on these pages is pinned or drifts as you scroll, except a guide's contents.

### Extension
- The popup and side panel still use the old pool banner (`extension/src/pool.jpg`) and the site's buttons, cards and shadows, with tokens copied from `globals.css` (`docs/extension/README.md`).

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
- Skip link: `Nav` and `AppShell` open with one (`skip.tsx`). A new layout with `Nav` puts `id="content" tabIndex={-1}` on its `main`.
- Overscroll: `html` and `body` are `paper`, so macOS rubber-banding never flashes black.
- A resume sheet is paper in every mode: `ResumeSheet` (and the Master pill on it) carry `data-theme="light"`, so dark mode and Increase contrast never turn its ink white on white.

## 13. Loading skeletons (`app/[lang]/skeletons.tsx`)

Every page has a skeleton with its real frame and spacing, so nothing jumps when the content lands: text and pictures become `mist` bones (`Skeleton`, `components/ui/skeleton.tsx`), pills for lines and buttons, `rounded-xl` letter sheets for resumes. A bone (the `bone` utility) waits 150ms before it shows, so a fast load never flashes grey, then a light passes over it; the content that replaces it fades in with `arrive`. Neither moves under reduced motion. Each skeleton is one `role="status"` that says "Loading"; the bones are hidden from screen readers.

- **Signed-in pages** show theirs while the session is checked (`app/[lang]/gate.tsx`): signed out, they go to `/login` with a soft `replace` and never draw. Inside the page, a list still loading (resumes, jobs, experience, the profile form) shows its own bones, not "Loading…" text.
- **`loading.tsx`** in each route group shows the same skeletons on a navigation whose page isn't ready. The static pages arrive complete from their prefetch, so this is mostly for the dynamic ones (`/templates/[id]`, the editor).
- **Links:** every link to another page on the site is `next/link`; a plain `<a>` is only for other sites, `#section` jumps, files and the API's sign-in.

## 14. Link previews and icons

- Every public page has an `og:image` (`share.ts`): `public/og/<lang>.jpg`, the landing's hero, or its own card (a guide, a post, a template). A page that builds its metadata without `share()` loses it, and `e2e/previews.e2e.ts` fails then.
- When the hero or the sky changes, run `node scripts/previews.mjs [site]` against a running site and commit the pictures. WhatsApp drops a preview over about 600 KB, so they stay JPEGs under 300 KB.
- WhatsApp, Discord and LinkedIn keep a link's old preview for days. LinkedIn's Post Inspector refreshes its own.

## 15. Gotchas we hit

- A pinned (`sticky`) table column needs an opaque background, and that background paints over neighbouring rows' shadows: the highlighted row's glow lost a rectangle. Pin nothing that sits next to a shadow; on phones, rebuild the table instead.
- Fixed `max-width` transitions finish early when the guess is bigger than the content. Animate `grid-template-columns: 0fr → 1fr` (or rows) to reach the real size.
- In `next dev`, edits to `globals.css` sometimes never reach the browser. If a new token or keyframe is missing, restart the dev server and delete `.next/dev`.
