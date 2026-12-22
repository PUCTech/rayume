# Referrals and networking: Jobright, Simplify and Careerflow find people at the company; close to a social network

> Kind: `scope`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Recommendation: keep it out.

## Who has it

| Competitor | Networking |
|------------|------------|
| **Jobright** | "Insider referrals": LinkedIn connections at your target company who could refer you |
| **Simplify** | Finds connections at target companies and introductions to recruiters |
| **Careerflow** | Networking tracker and outreach message drafts |
| **Huntr** | Contacts per job in the tracker (no discovery) |

## What the docs say

[`PROJECT.md`](../PROJECT.md): "Rayume is candidate-only. It is not a job board, a professional social network, or a recruiting tool for companies."

## Why it stays out

Finding people needs LinkedIn data we can't get legitimately (no partner API; scraping breaks LinkedIn's terms). Recruiter introductions make us a recruiting tool.

## What's left in scope

- Contacts as free text in the job's notes (`job_postings.notes`, already there). See [`gap-follow-up-day.md`](gap-follow-up-day.md) for follow-up reminders.
- A possible small AI helper later: "Write a referral request" from the job and the master, copied by the user into LinkedIn themselves. Same pattern as cover letters ([`gap-cover-letters.md`](gap-cover-letters.md)); decide with that one.
