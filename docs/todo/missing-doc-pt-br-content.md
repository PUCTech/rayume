# The guides, posts and legal documents are English on their pt-BR pages

> Kind: `missing-doc`. Found: 2026-12-14 on `feat/pt-br` (the pt-BR frontend).
> Blocks: nothing; the pt-BR pages show the English text under a note meanwhile.

## What the code does

- `frontend/app/[lang]/resources/`: the six guides and the blog posts are written in English only (`articles/`, `posts/`). Their `/pt-br` pages translate everything around them (contents, bylines, dates, navigation, the call to sign up), show a note that the text is still English (`words.ts`, `english`), mark the text `lang="en"` for screen readers, and point search engines at the English page (`alternates.canonical`).
- `frontend/app/[lang]/legal/`: the Privacy Policy, Terms and Cookie Policy are written for US users under US state privacy laws. Their `/pt-br` pages show the same English documents under a note that the Brazilian version is being reviewed (`doc.tsx`), with the same canonical. The legal index is translated.

## What the docs say

[`docs/PROJECT.md`](../PROJECT.md): user copy is English first with a pt-BR translation; the Brazilian legal versions were to come with the `/pt-br` routes.

## Proposed change

1. **Legal (needs a person, not a translator):** a Brazilian Privacy Policy under the LGPD (controller, legal bases, the data subject's rights in art. 18, international transfer to Google and the US hosts, the DPO contact) and Terms that fit Brazilian consumer law (CDC); the arbitration clause in particular doesn't carry over. Written and reviewed, then published at `/pt-br/legal/*`, dropping the note and the canonical.
2. **Resources:** translate the guides and posts (or write Brazilian ones: the market differs, and `english-resume-brazilian-applicants` already speaks to Brazilians), then drop `english` and the note per article. [`docs/resources/README.md`](../resources/README.md) then says how an article gets both languages.
