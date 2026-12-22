# Take the Pillow release that fixes ImageMath, and drop the audit exception

> Kind: `security`. Found: 2026-12-22 by the backend CI's audit on `feat/template-viewer`.
> Blocks: nothing.

**The advisory:** [GHSA-rr9w-vmjp-9cg9](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9) (CVE-2026-137940). `ImageMath` dividing by -1 can crash the process on a crafted 32-bit image. Every version up to 13.0.0, the latest, has it. The fix is merged upstream and not released.

**Why we can wait:** nothing here calls `ImageMath`. The only code that opens an uploaded image (`logos.py`, `routers/users.py`) takes JPEG, PNG and WebP, never the TIFF the advisory uses. Another library (pyvips) would add a native dependency to avoid a bug we can't reach.

**Until then:** `backend.yml` passes `--ignore-vuln` for this one id. Any other advisory still fails the check. Don't use `ImageMath`.

## Proposed change

When a Pillow after 13.0.0 is out: `uv lock --upgrade-package pillow`, remove `--ignore-vuln` from `backend.yml`, delete this file and its row.
