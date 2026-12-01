# OAuth sign-ups, logins, refresh and the OAuth start routes have no rate limit

> Kind: `security`. Found: 2026-12-01 by the doc review on `feat/github-signup-frontend` (`7831a43`).
> Blocks: deploying the API publicly.

## What the code does

`backend/src/backend/routers/auth.py`: the sign-up limit counts `auth.login` rows that carry an `ip` (line 104), and only email register writes one (line 131). The OAuth callback writes `auth.login` without `ip` (line 557), so OAuth sign-ups and logins are never counted. `POST /auth/refresh`, `GET /auth/{provider}` and `POST /auth/{provider}/link` have no limit.

## What the docs say

[`docs/security/README.md`](../security/README.md) (credential stuffing row) and [`docs/backend/endpoints/auth.md`](../backend/endpoints/auth.md): limits on login and register only. Nothing on OAuth or refresh.

## Proposed change

Decide whether OAuth sign-ups count towards the 5-per-hour limit (write `ip` on the callback's sign-up row, or a separate `auth.oauth_signup` event), and add a coarse per-IP limit on the callback and refresh. Document the numbers in `auth.md`. Depends on [`security-proxy-client-ip.md`](security-proxy-client-ip.md) for a real client IP.
