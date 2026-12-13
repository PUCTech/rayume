# Bare domains and short phone numbers get past the contact stripping

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

`backend/src/backend/experience_refine.py:20-27`: a link needs a scheme or `www.`, and a phone needs a leading `+`, an area code or 10+ digits, so `evil.example/x` or a local 8-digit number in a job posting can end up in a tailored resume. The comment there already marks it as a shortcut. It's narrow on purpose: "Node.js" and "1.500.000" must survive.

## What the docs say

[`docs/security/README.md`](../security/README.md) (prompt injection): "Strip new URLs, emails and phone numbers from model text."

## Proposed change

Strip only what wasn't in the input: drop any domain-shaped token (`\b[\w-]+(\.[\w-]+)+/\S*` or a known TLD) and any 8+ digit run that doesn't appear in the user's own `raw_text` or experiences. Test it against "Node.js", "Next.js", "ASP.NET" and version numbers.
