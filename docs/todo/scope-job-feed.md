# Job feeds and match ranking: three competitors find jobs for you; Rayume is not a job board

> Kind: `scope`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Out of scope; recorded so it isn't proposed again.

## Who has it

| Competitor | Feed |
|------------|------|
| **Jobright** | The core product: an AI Match Score ranks every job, a daily feed of matches, Orion copilot explains them |
| **Simplify** | A job board (strong on internships and new-grad roles) with matches from your profile |
| **Enhancv** | A job search page (`enhancv.com/jobs/search`) |
| **Huntr** | States plainly it has no discovery feed and no alerts |

## What the docs say

[`PROJECT.md`](../PROJECT.md), out of scope: "job board", "Job scraper and alerts". `/jobs` "never lists jobs they didn't save".

## Why it stays out

A feed needs job data (scraping or paid feeds), freshness, dedup and ranking: a second product. Our users already browse LinkedIn; the extension meets them there.

## The decision to make

Nothing to build. Optional: a guide in `/resources` listing good free sources for tech internships and new-grad roles (the SimplifyJobs New-Grad-Positions and Summer-Internships lists on GitHub, Wellfound, Gupy for Brazil), linking out. That helps without becoming a board.
