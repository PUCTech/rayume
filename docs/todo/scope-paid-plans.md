# Every competitor sells a paid plan; pricing is out of scope for the MVP

> Kind: `scope`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Kept here as the reference for when the team revisits pricing.

## What they charge (late 2026, unverified; vendors change monthly)

| Competitor | Free | Paid |
|------------|------|------|
| Teal | Tracker, top 5 keywords, 2 cover letters | Teal+ about $29 per 30 days; weekly plans too |
| Rezi | One resume, no cover letters | Pro about $29/month, or $129 lifetime |
| Kickresume | Builder without AI | From about $24/month |
| Enhancv | Limited | From about $16.50/month |
| Jobscan | A few scans | About $29.98–$49.95/month |
| Huntr | Tracker, unlimited autofill, 2 tailored resumes | About $40/month ($30 quarterly) |
| Simplify | Autofill, tracker, matches, basic builder | Simplify+ about $39.99/month |
| Jobright | Daily credits (about 2 tailored resumes, 4 autofills) | Unlimited plan |
| Careerflow | Limited | About $23.99/month or $172.92/year |
| ResuTex | Listed free | Unknown |

The common shape: tracker and builder free, AI tailoring and cover letters metered or paid, weekly plans aimed at people mid-search.

## What the docs say

[`PROJECT.md`](../PROJECT.md), out of scope: "SaaS plans and pricing".

## What it means for us now

- Being free with real AI is a selling point today; the landing page can say it.
- Our cost is AI calls (OpenRouter credits). Before more users arrive we need a per-user daily cap anyway: [`security-ai-daily-cap.md`](security-ai-daily-cap.md). Design that cap so a paid tier could later raise it (one number per user), without building billing.
