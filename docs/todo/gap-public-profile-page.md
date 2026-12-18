# `GET /users/{username}` exists but no page shows it; Kickresume turns a resume into a personal website

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing.

## Who has it

| Competitor | How it works |
|------------|--------------|
| **Kickresume** | Personal website builder: one click turns a resume into a site, 7 website templates, a public URL |
| **Enhancv, Teal, Rezi** | Share a resume by link (read-only view or PDF link) |
| **Read.cv, Peerlist** (outside the ten) | Profile pages for tech people; the habit our users already have |

For tech students a shareable link (in a GitHub README, a LinkedIn "Featured" item, an email signature) matters more than a full website.

## What we have today

- `GET /users/{username}` (`backend/src/backend/routers/users.py:65`): public, no auth, returns `username`, `name`, `profession`, `summary`, `picture_url`, `links` (`schemas.py:391`). No email, phone or address.
- No frontend page uses it. There's no `frontend/app/[lang]/[username]` or `/u/` route.
- Usernames already have reserved names blocked ([`database/README.md`](../database/README.md#users)), so `rayume.com/{username}` would be safe to route.
- Render PDFs live behind signed, expiring `/files/{token}` URLs; no permanent public PDF link.

## What the docs say

[`users.md`](../backend/endpoints/users.md) documents the route. No doc describes a page for it or a public resume.

## Proposed change

1. Decide what's public. Today: the profile card only. Adding experiences or a resume needs an opt-in (`users.profile_public bool default false`, or per resume `resumes.public bool`), never public by default.
2. Page `rayume.com/u/{username}` (or `/{username}`; `/u/` avoids clashing with future routes): server component, the profile card, links, and when opted in the chosen resume's content as HTML (from `ResumeContent`, the same data `sheet.tsx` draws), plus Download PDF.
3. Public PDF: a stable route `GET /users/{username}/resume.pdf` that serves the opted-in resume's latest render (or 404), so the link never expires. Logs a view without the viewer's IP.
4. Settings → Profile: "Public page" toggle, the URL with Copy, and which resume to show.
5. Open Graph image per profile (the name and profession), like `frontend/app/opengraph-image.tsx`.
6. Security: no phone, email or address ever (the schema already omits them); `noindex` unless the user opts into search engines.

## Options

- A) Profile card page only (no opt-in needed; uses what's already public).
- B) A + opted-in resume and a permanent PDF link.
- C) Full website templates like Kickresume. Not for the MVP.

## Effort and tests

A: half a day. B: 2 days (column, route, settings, page). pytest: disabled users 404; a non-public resume never served. Playwright at 390 and 1440 px.
