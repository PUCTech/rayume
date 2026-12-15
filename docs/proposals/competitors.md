# Competitors

> Status: **proposal**. Written 2026-12-14 from web research (no sign-ups; vendor and review pages only). Product context: [`../PROJECT.md`](../PROJECT.md).
> Every feature gap found here is a to-do in [`../todo/`](../todo/README.md) (`gap-*` for features in scope, `scope-*` for ones `PROJECT.md` rules out). This page is the shared reference those items link to.

## How to read this

- Most comparisons online are written by one of these vendors about the others (Rezi ranks Rezi first, Jobright compares itself to Simplify, and so on). A feature listed here was named by the vendor itself or by at least one other source. Prices move monthly: check the vendor's page before quoting one.
- "Same niche" means a candidate-side tool that writes or tailors a resume to a job. Three of the ten also lead with a browser extension, as ours does, and one (ResuTex) also builds on LaTeX.

## The ten

| # | Competitor | What it is | Price (late 2026, unverified) | Closest to us in |
|---|------------|------------|-------------------------------|------------------|
| 1 | [Teal](https://www.tealhq.com) | Resume builder + job tracker + extension | Free tier; Teal+ about $29 per 30 days, also weekly | Tracker and tailoring together |
| 2 | [Rezi](https://www.rezi.ai) | AI resume builder with a chat agent | Free tier (one resume); Pro about $29/month or $129 lifetime | AI writes and edits through a chat |
| 3 | [Kickresume](https://www.kickresume.com) | Design-led resume builder | Free plan without AI; paid from about $24/month | Templates, first resume |
| 4 | [Enhancv](https://enhancv.com) | Resume builder with guidance | From about $16.50/month | Content guidance, visual resumes |
| 5 | [Jobscan](https://www.jobscan.co) | Resume vs job keyword scanner | About $29.98–$49.95/month | Tailoring to a posting's keywords |
| 6 | [Huntr](https://huntr.co) | Job tracker with AI tools | Free tracker; paid about $40/month | The `/jobs` notebook |
| 7 | [Simplify](https://simplify.jobs) | Autofill extension + job board (Copilot) | Free autofill and tracker; Simplify+ about $39.99/month | Extension on the job page |
| 8 | [Jobright](https://jobright.ai) | AI job-search agent | Free daily credits (about 2 tailored resumes, 4 autofills a day); paid unlimited | One-click tailoring in the extension |
| 9 | [Careerflow](https://www.careerflow.ai) | LinkedIn-focused job-search toolkit | About $23.99/month | Tailoring with the user approving each edit |
| 10 | [ResuTex](https://www.producthunt.com/products/resutex) | LaTeX editor + live preview + AI chat (launched 2025-12-02) | Listed free on Product Hunt | LaTeX quality plus an AI chat; the nearest direct competitor |

Honourable mentions in the LaTeX corner, all small: [EasyTeX](https://www.producthunt.com/posts/easytex-latex-resume-builder) (LaTeX builder with tailoring and an ATS score), [tAIlor](https://addons.mozilla.org/en-US/firefox/addon/tailor2/) (Firefox sidebar that rewrites your own `.tex` for the open job, bring your own LLM key), FastCV (two tailoring modes, conservative and aggressive, plus a match score), Resumate (open source, a master LaTeX resume tailored with Gemini; the same idea as ours, local-only).

## Feature matrix

✓ has it · ~ partly or paid-only · blank: not found. Cells the sources below don't confirm come from general knowledge of these products, so check the vendor before quoting one in a report or a pitch. Rayume's column is the state on `feat/product-review` at `93a4773`.

| Feature | Teal | Rezi | Kick | Enh | Jobscan | Huntr | Simplify | Jobright | Careerflow | ResuTex | **Rayume** | To-do |
|---------|:----:|:----:|:----:|:---:|:-------:|:-----:|:--------:|:--------:|:----------:|:-------:|:----------:|-------|
| Tailor a resume to a job with AI | ✓ | ✓ | ~ | ~ | ~ | ~ | ~ | ✓ | ✓ | ✓ | ✓ | |
| AI chat that edits the resume, in the editor | | ✓ | | | | | | ✓ | | ✓ | ~ extension only | [`gap-editor-ai-chat`](../todo/gap-editor-ai-chat.md) |
| Approve or skip each AI edit | | ~ | | | | | | | ✓ | | | [`missing-endpoint-tailoring-proposals`](../todo/missing-endpoint-tailoring-proposals.md) |
| Cover letter writer | ✓ | ✓ | ✓ | ✓ | ✓ | ~ | ~ | ✓ | ✓ | | | [`gap-cover-letters`](../todo/gap-cover-letters.md) |
| Interview practice from the job and resume | | ✓ | ✓ | ✓ | | ~ | | ~ | | | guide only | [`gap-interview-prep`](../todo/gap-interview-prep.md) |
| Import from LinkedIn | ✓ | ✓ | ✓ | ✓ | | | | | ✓ | | ~ via PDF | [`gap-linkedin-import`](../todo/gap-linkedin-import.md) |
| LinkedIn profile rewrite | | | | | ✓ | | | | ✓ | | | [`gap-linkedin-import`](../todo/gap-linkedin-import.md) |
| Extension captures jobs off LinkedIn too | ✓ | | | | ✓ | ✓ | ✓ | ✓ | ✓ | | LinkedIn only | [`gap-extension-job-sites`](../todo/gap-extension-job-sites.md) |
| Tracker stages after Applied (interview, offer, rejected) | ✓ | | | | ~ | ✓ | ✓ | ✓ | ✓ | | | [`gap-job-stages`](../todo/gap-job-stages.md) |
| Follow-up reminders, contacts per job | ~ | | | | | ✓ | ~ | | ~ | | notes only | [`gap-job-stages`](../todo/gap-job-stages.md) |
| Public resume or personal website | | | ✓ | | | | | | | | API only | [`gap-public-profile-page`](../todo/gap-public-profile-page.md) |
| DOCX / Google Docs export | ✓ | ✓ | ✓ | ~ | | ✓ | ~ | ~ | ✓ | | PDF only | [`gap-docx-export`](../todo/gap-docx-export.md) |
| Template count | ~10 | many | many | many | | several | few | few | several | own LaTeX | 6 | [`gap-more-templates`](../todo/gap-more-templates.md) |
| Native mobile app | | ✓ | ✓ | | | | ✓ | ✓ | | | responsive web | [`gap-mobile-app`](../todo/gap-mobile-app.md) |
| Resume score / keyword match rate | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | | out of scope | [`scope-keyword-coverage`](../todo/scope-keyword-coverage.md) |
| Autofill applications | ✓ | | | | | ✓ | ✓ | ✓ | ~ | | out of scope | [`scope-autofill`](../todo/scope-autofill.md) |
| Job feed / matching | | | | ✓ | | | ✓ | ✓ | | | out of scope | [`scope-job-feed`](../todo/scope-job-feed.md) |
| Referrals / networking | | | | | | ~ | ✓ | ✓ | ✓ | | out of scope | [`scope-networking`](../todo/scope-networking.md) |
| Paid plans | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | out of scope | [`scope-paid-plans`](../todo/scope-paid-plans.md) |

## Where Rayume is ahead

- **LaTeX typesetting with no code.** ResuTex, EasyTeX and tAIlor all put the `.tex` in front of the user. Ours writes on the typeset PDF.
- **A gallery rendered with the user's own data.** None of the ten show every template filled with your content side by side (our preview renders for the gallery are still to build: `PROJECT.md`, Next).
- **An MCP server** (`/mcp`, Connect Rayume): AI apps can read and edit a user's resumes. None of the ten offer one.
- **Hard and soft skills** tagged from real projects, aimed at tech students rather than every profession.
- **Facts from the database, not the model** (security doc, prompt injection): tailoring can't invent an employer or a date. Competitors' reviews regularly complain about invented content.
- **Free**, with no AI paywall (for now: see [`security-ai-daily-cap`](../todo/security-ai-daily-cap.md)).

## Suggested order

1. [`gap-editor-ai-chat`](../todo/gap-editor-ai-chat.md): the route exists; only the editor's wiring is missing. Closes the gap with ResuTex on our main screen.
2. [`missing-endpoint-tailoring-proposals`](../todo/missing-endpoint-tailoring-proposals.md): approve each edit (Careerflow's selling point).
3. [`gap-cover-letters`](../todo/gap-cover-letters.md): the widest gap (most of the ten have it); it reuses the saved job, the master and the tailoring prompt.
4. [`gap-job-stages`](../todo/gap-job-stages.md) and [`gap-extension-job-sites`](../todo/gap-extension-job-sites.md): make the notebook and the extension cover the whole search.
5. The rest when there's time: [`gap-interview-prep`](../todo/gap-interview-prep.md), [`gap-public-profile-page`](../todo/gap-public-profile-page.md), [`gap-linkedin-import`](../todo/gap-linkedin-import.md), [`gap-more-templates`](../todo/gap-more-templates.md), [`gap-docx-export`](../todo/gap-docx-export.md), [`gap-mobile-app`](../todo/gap-mobile-app.md).

## Sources

- Roundups: [Zapier](https://zapier.com/blog/best-resume-builder/), [Rezi (self-ranked)](https://www.rezi.ai/posts/best-ai-resume-builders), [Oaki](https://www.oaki.io/blog/best-ai-resume-tailoring-tools), [Kickresume on tailoring tools](https://www.kickresume.com/en/blog/best-ai-resume-tailoring-tools/), [Resumeup on Jobright alternatives](https://resumeup.ai/blog/jobright-alternatives)
- Teal: [resume builder](https://tealhq.com/resume-builder), [Jobscan vs Teal](https://jobscan.co/blog/jobscan-vs-teal/), [Enhancv's Teal review](https://enhancv.com/blog/teal-review/)
- Rezi: [AI resume agent](https://www.rezi.ai/tools/ai-resume-agent), [Teal's Rezi review](https://www.tealhq.com/post/rezi-review), [Jobright's Rezi review](https://jobright.ai/blog/rezi-review-2026)
- Kickresume and Enhancv: [Enhancv vs Kickresume](https://enhancv.com/blog/enhancv-vs-kickresume/), [Geekflare Kickresume review](https://geekflare.com/ai/kickresume-review/), [Enhancv](https://enhancv.com/)
- Jobscan, Huntr, Careerflow: [Jobscan vs Huntr](https://www.jobscan.co/blog/jobscan-vs-huntr/), [Huntr vs Careerflow](https://huntr.co/blog/huntr-vs-careerflow), [Careerflow: Huntr vs Teal vs Careerflow](https://www.careerflow.ai/blog/huntr-vs-teal-vs-careerflow)
- Simplify and Jobright: [Jobright vs Simplify](https://jobright.ai/compare/simplify), [Simplify Copilot](https://simplify.jobs/copilot)
- LaTeX tools: [ResuTex](https://www.producthunt.com/products/resutex), [EasyTeX](https://www.producthunt.com/posts/easytex-latex-resume-builder), [tAIlor](https://addons.mozilla.org/en-US/firefox/addon/tailor2/)
