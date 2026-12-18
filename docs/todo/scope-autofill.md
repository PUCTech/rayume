# Autofill on application forms: five competitors do it; it sits next to auto-apply, which is out of scope

> Kind: `scope`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Recommendation: keep it out; record the decision in `PROJECT.md`.

## Who has it

| Competitor | Autofill |
|------------|----------|
| **Simplify** | The core product: fills Greenhouse, Lever, Workday and others from your profile in one click, free; tracks what you submit |
| **Huntr** | Unlimited autofill in the extension, even on the free plan; no auto-apply |
| **Jobright** | Autofill on "90% of major ATS platforms"; an agent that applies for you on paid plans |
| **Teal** | Autofills many company career pages; not LinkedIn Easy Apply |
| **Careerflow** | Limited autofill |

## What the docs say

[`PROJECT.md`](../PROJECT.md), out of scope: "Auto-apply to jobs". The notebook "never … applies". Autofill isn't named, but it's the step before auto-apply: the user still clicks Submit.

## What we'd need

- Host permissions on every ATS domain (today the extension only has `activeTab` + the API, `extension/public/manifest.json`), which makes the Chrome Web Store review harder and the install prompt scarier.
- Per-ATS form mappings (Workday alone has many variants), personal data the API doesn't hold (work authorisation, EEO answers, salary), and upload of the PDF into the form.
- Maintenance: forms change monthly. This is Simplify's whole company.

## The decision to make

- A) Keep it out (recommended). Add "autofill of application forms" to `PROJECT.md`'s out of scope list next to auto-apply, so it isn't re-proposed. Our extension stays: read the job, tailor, download.
- B) Only one piece: after tailoring, "Attach to this form" drops the PDF into the page's file input. Still needs host permissions and per-site code; not worth it for the MVP.
