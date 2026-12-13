# The frontend has no Content-Security-Policy beyond frame-ancestors

> Kind: `security`. Found: 2026-12-13 by a security audit (Claude Code session) on `fix/oauth-limits-and-demo-user` (`c24d362`).
> Blocks: nothing.

## What the code does

`frontend/next.config.ts` sends `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff` and a referrer policy (added with this item). No `script-src`, `connect-src` or `img-src`.

## What the docs say

[`docs/security/README.md`](../security/README.md): no `dangerouslySetInnerHTML` except the editor field behind `safe`. Nothing on a CSP.

## Proposed change

A full CSP with nonces (Next.js middleware): `script-src 'self' 'nonce-…'`, `connect-src 'self' https://api.rayume.com`, `img-src` for our origins, R2 and the OAuth avatar hosts. Try it as `Content-Security-Policy-Report-Only` first, check the editor, the PDF viewer and Vercel's scripts, then enforce. Add HSTS at the same time.
