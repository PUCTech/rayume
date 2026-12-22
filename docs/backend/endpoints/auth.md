# Auth

In-house JWT, as specified in [`../../database/README.md#auth-in-house-jwt`](../../database/README.md#auth-in-house-jwt). This file only adds the HTTP surface.

## Tokens on the wire

- **Access token**: returned in the response body, sent back as `Authorization: Bearer <jwt>`. About 15 minutes. Claims: `sub` (user `public_id`), `sid` (the session), `iss`, `aud`, `exp`, `iat`. It stops working when its session ends. The client keeps it in memory only.
- **Refresh token**: set as a cookie, never in a body:
  `refresh_token=<session id>.<secret>; HttpOnly; Secure; SameSite=Lax; Path=/auth; Max-Age=<seconds until the session expires>`
  `Path=/auth` keeps it off every other request. The browser extension sends it with `credentials: "include"` (needs host permission for the API).

What this asks of clients and of the deploy:

- **One refresh at a time per browser.** The frontend (`frontend/lib/auth.ts`) shares one in-flight refresh per tab and queues tabs behind a Web Lock (`navigator.locks`, name `rayume:refresh`), so the next tab sends the newer cookie. The extension can't take the site's lock (locks are per origin), so the API also accepts the cookie before the current one (see `POST /auth/refresh`). Older than that looks stolen and ends the session.
- **The API and the frontend must be same-site** (e.g. `rayume.app` and `api.rayume.app`; `localhost:3000` and `localhost:8000` count as same-site). A `SameSite=Lax` cookie isn't sent on a cross-site `fetch`, so a Vercel domain calling a Fly domain would never refresh. The same goes for the `oauth_state` cookie that `GET /auth/{provider}` and `POST /auth/{provider}/link` set.

`TokenResponse`, returned by register, login, refresh and used by the OAuth flow. Every response that carries one sends `Cache-Control: no-store`:

```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "expires_in": 900,
  "user": { "...": "User object, see users.md" },
  "restored": false
}
```

`restored` is `true` when this sign-in brought back an account [deleted](users.md#delete-me) in the last 30 days. Below, a "disabled user" is one that can't come back: past those 30 days, or closed by hand.

## Login and refresh

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant A as API
  participant DB as Postgres

  C->>A: POST /auth/login {email, password}
  A->>DB: user by email, disabled_at IS NULL
  A->>A: verify argon2 hash
  A->>DB: insert sessions (secret's hash, expires_at = now + 30d)
  A-->>C: 200 TokenResponse + Set-Cookie refresh_token=R1

  Note over C: 15 min later, access token expired

  C->>A: POST /auth/refresh (cookie R1)
  A->>DB: BEGIN, lock the session FOR UPDATE
  A->>DB: R1 is the previous secret, R2 the current one, expires_at = now + 30d, COMMIT
  A-->>C: 200 TokenResponse + Set-Cookie refresh_token=R2

  Note over C,A: R3 has replaced R2. An attacker replays the stolen R1

  C->>A: POST /auth/refresh (cookie R1)
  A->>DB: R1 is neither current nor previous: end the session
  A->>DB: log auth.refresh_reuse_detected
  A-->>C: 401 + clear cookie
```

### POST /auth/register

Email signup. Creates the user and logs them in.

| Body field | Type | Rules |
|------------|------|-------|
| `email` | string | required, valid email, stored lowercased |
| `password` | string | required, 8 to 128 chars |
| `username` | string | required, 3 to 30 chars, `^[a-z0-9_-]+$`, not reserved; lowercased |
| `name` | string | required, 1 to 100 chars |
| `language` | string | optional, `en` (default) or `pt-BR` |
| `came_from` | string | optional: the host of the site that led here (`google.com`), never a whole address. Goes in the [`account.created`](../../database/README.md#events) event |

Responses:
- `201` `TokenResponse` + refresh cookie, with `user.email_verified` false. Emails a confirmation link after the response (see [Email verification](#email-verification)). Logs `auth.login` with the client `ip`. Only sign-ups log it with an `ip` (here and in the OAuth callback).
- `409` email or username taken (`{"detail": "email_taken"}` / `"username_taken"`). A deleted account holds its email until it's erased.
- `422` validation (a reserved username fails here, not as `409`).
- `429` `{"detail": "rate_limited"}` after 5 sign-ups from the same IP in an hour. Checked before anything else.

### POST /auth/login

| Body field | Type | Rules |
|------------|------|-------|
| `email` | string | required, valid email, matched lowercased |
| `password` | string | required, max 128 chars |

Responses:
- `200` `TokenResponse` + refresh cookie. Starts a new session. Logs `auth.login`.
- `401` `{"detail": "invalid_credentials"}` for an unknown email, wrong password, OAuth-only account (no `password_hash`) **or** a disabled user. One message for all, so emails can't be enumerated. Logs `auth.login_failed` (with `user_id` null when the email is unknown).
- `429` `{"detail": "rate_limited"}` after 10 wrong passwords from the same IP in 15 minutes, or 50 for the same email in an hour from any IPs (one IP can't reach that alone, so a stranger can't lock somebody out), even with the right password. Checked before the password, so a blocked attempt costs no argon2 hash and writes no log row.

**How limits count** ([`rate_limits`](../../database/README.md#rate_limits)). A window starts at the first try; `Retry-After` is the seconds left in it. A try is counted before it's checked, so guesses sent together can't slip through, and handed back when it was right.

CORS exposes `Retry-After`, so the sign-in and sign-up forms can say how long to wait.

### POST /auth/refresh

No body. Reads the `refresh_token` cookie.

Responses:
- `200` `TokenResponse` + a new refresh cookie, good for 30 days (180 since sign-in at most).
- `200` `TokenResponse` **without** a new cookie: the cookie was replaced less than `refresh_reuse_grace_seconds` (10) ago. That's two clients sharing the cookie and refreshing at the same moment (a site tab and the extension). The browser already holds the newer cookie, so nothing is set or cleared.
- `200` `TokenResponse` + a new cookie, for the cookie before the current one after those 10 seconds: the answer that replaced it never arrived. The one that got lost stops working.
- `401` `{"detail": "invalid_credentials"}` for a cookie that is missing, unknown or expired, whose session ended, or whose user is disabled. Clears the cookie. When a cookie was sent, logs `auth.refresh_failed` with the client `ip` (a missing cookie is a signed-out visitor and logs nothing).
- `401` same body, for a cookie older than the previous one: **reuse detected**, the session ends for everyone holding it and `auth.refresh_reuse_detected` is logged. Clears the cookie.
- `429` `{"detail": "rate_limited"}` instead of `401` after 30 dead cookies from the same IP in 15 minutes: no log row, and the cookie is left alone. A good cookie from that IP still works.

### POST /auth/logout

No body, no bearer token needed (it works even after the access token expired). Reads the `refresh_token` cookie.

- `204` always. If the cookie holds a session, it ends, its access token stops working and `auth.logout` is logged. The cookie is cleared.
- Other devices stay signed in.

## Email verification

An email sign-up proves it owns its address by clicking a link. **Nothing is blocked while unconfirmed**: the account signs in and works as usual, and `/resumes` shows a "Confirm your email" banner with a resend button. `users.email_verified_at` holds when it was confirmed; the API returns it as the bool `email_verified`.

- Already verified: accounts from before this existed (the migration set them to `created_at`), OAuth sign-ups (every provider path needs a verified email), an account that links a provider whose verified email is its own, and anyone who completes a password reset (the link came to their inbox).
- The link is `{FRONTEND_URL}/verify-email#token=<token>` (`{FRONTEND_URL}/verify-email?lang=pt-br#token=<token>` for a `pt-BR` account, so the page opens in its language), sent through Resend like the reset email (`send_email_verification` in `mail.py`, template `emails/verify_email.html`, or `verify_email.pt-BR.html` with a pt-BR subject and text, by `users.language`), `Idempotency-Key: email-verify/<jti>`. Without a key the link goes to the API's console locally.
- The token is a JWT signed with `JWT_SECRET`, audience `rayume-email-verify`, 24 hours, claims `sub` (the user's `public_id`) and `email`. No table: it can be used again (verifying twice changes nothing), and it dies when the account's email changes. Every email sent logs `auth.email_verification_sent` (with `user_id`).

### POST /auth/email/verify

| Body field | Type | Rules |
|------------|------|-------|
| `token` | string | required, from the link, max 1024 chars |

No bearer: the link may open in another browser.

- `204`: confirmed. Logs `auth.email_verified` the first time; a second use answers `204` and logs nothing.
- `400` `{"detail": "invalid_token"}` for a token that is forged, expired, for a disabled user, or names an email the account no longer has.

### POST /auth/email/resend

Bearer. No body.

- `202`: a new link is emailed. Already confirmed: `202` and nothing is sent.
- `429` `{"detail": "rate_limited"}` after 3 verification emails to the account in an hour (the sign-up's counts).
- `401` without a valid bearer.

## Password reset

Two ways in, both on Settings → Account and data → Change your password (`/settings/account/password`) when signed in: the current password calls `POST /auth/password/change`; Forgot password? there, or Set a password on an account with only GitHub, Google or LinkedIn, runs the emailed code below on the same page. Signed out, "Forgot password?" on the login page opens `/forgot-password`, one card that walks through three steps: the email, the 6-digit code from it, the new password. A stolen session alone can't change the password: it needs the current one or the inbox. The email goes through [Resend](https://resend.com) (`backend/src/backend/mail.py`, a plain `httpx` call with a sending-only `RESEND_API_KEY`, from `EMAIL_FROM`). Without a key the code is printed to the API's console instead, which is how local runs and tests work. The email is `backend/src/backend/emails/password_reset.html` (email-safe HTML in the design tokens, drawn as one of our resume sheets on paper, a layout `verify_email.html` shares; its grey is ink faded toward white, as email can't do opacity; `{{code}}` filled in by `mail.py`), with a plain-text version in `mail.py`.

### POST /auth/password/forgot

| Body field | Type | Rules |
|------------|------|-------|
| `email` | string | required, valid email, matched lowercased |

- `202`, no body, when an active account has the email; the email is sent after the response (a background task).
- `404` `{"detail": "no_account"}` when none does (a disabled account counts as none), so the page can say so and offer sign-up. It does reveal whether an email has an account, as `POST /auth/register`'s `409 email_taken` already did; the request still counts toward the per-IP limit below, so it can't be used to try emails freely.
- For an active account it stores a 6-digit code (`password_reset_tokens`, an HMAC of it tied to the account, 15 minutes) and emails it in the account's language (`emails/password_reset.pt-BR.html` and a pt-BR subject and text for a `pt-BR` account). Resend gets `Idempotency-Key: password-reset/<row id>`.
- At most 3 emails per account per hour, whoever asks: past that it still answers `202` and sends nothing, so nobody can flood someone's inbox.
- Logs `auth.password_reset_requested` with the client `ip` (and the `user_id` when there is one).
- `422` for an invalid email. `429` `{"detail": "rate_limited"}` after 5 requests from the same IP in an hour.
- An account without a password (OAuth only) gets the email too: resetting gives it one.

### POST /auth/password/verify

| Body field | Type | Rules |
|------------|------|-------|
| `email` | string | required, valid email, matched lowercased |
| `code` | string | required, exactly 6 digits |

- `200` `{"token": "..."}`: the code was right. The code stops working, and the token (32 random bytes, SHA-256 stored on the same row) is good for one `POST /auth/password/reset` in the next 10 minutes. Logs `auth.password_code_verified`.
- `400` `{"detail": "invalid_code"}` for a wrong, used or expired code, or an email with no active account (the same answer, so it finds no accounts). Logs `auth.password_code_failed` with the `ip` (and `user_id` when there is one).
- `429` `{"detail": "rate_limited"}` after 5 wrong codes for the account in 15 minutes (the right code is refused too until then), or 20 from the IP in an hour.
- `422` for a code that isn't 6 digits or an invalid email.

### POST /auth/password/reset

| Body field | Type | Rules |
|------------|------|-------|
| `token` | string | required, from `/password/verify` (or a link from before codes), max 128 chars |
| `password` | string | required, 8 to 128 chars |

- `200` `TokenResponse` + refresh cookie: the new password is set, this token and every other unused one of the user are spent, **every session of the user ends** (signed out everywhere: whoever knew the old password is out), and a new session starts here. Logs `auth.password_reset`.
- `400` `{"detail": "invalid_token"}` for a token that is unknown, used, expired, or whose user is disabled. A code sent here as a token is unknown.
- `429` `{"detail": "too_many_password_changes"}` once the account has set 3 new passwords in 24 hours (here and in Settings together). The token isn't spent: it works again after that, until it expires. The user row is locked while counting, so two tokens used at once can't both slip under the cap.
- `422` for a short or long password.

### POST /auth/password/change

Bearer. Changing the password in Settings, with the current one.

| Body field | Type | Rules |
|------------|------|-------|
| `current_password` | string | required, 1 to 128 chars |
| `new_password` | string | required, 8 to 128 chars |

- `200` `TokenResponse` + refresh cookie: the new password is set, any unused reset token is spent, every session of the user ends and a new one starts here (you stay signed in on this device only). Logs `auth.password_changed`.
- `400` `{"detail": "wrong_password"}` (logs `auth.password_change_failed`), or `{"detail": "no_password"}` for an account without one: it sets one by the emailed code, so a session alone never sets a password.
- `401` without a valid access token.
- `429` `{"detail": "rate_limited"}` after 5 wrong current passwords in 15 minutes, or `{"detail": "too_many_password_changes"}` past 3 changes a day (shared with the reset), both with `Retry-After`.
- `422` for a missing current password or a short or long new one.

## Sessions

### GET /auth/sessions

Bearer, plus the refresh cookie (path `/auth`) to know which session is this one. `200 {"others": n, "sessions": [...]}`: one entry per signed-in device, this one first, then most recently used.

```json
{"current": true, "os": "macOS", "browser": "Chrome", "mobile": false, "country": "BR", "extension": true, "last_used_at": "2026-12-14T18:00:00Z"}
```

- `os` and `browser` are parsed from the user agent of the last sign-in or refresh (`null` when unknown). `mobile` picks the phone icon.
- `country` is Cloudflare's `CF-IPCountry` (ISO alpha-2, `null` locally, for unknown or Tor). No IP is returned or stored for this.
- `extension`: the browser extension has refreshed this session (it signs in with the site's cookie, so it shows as a badge on that browser, not a device of its own).
- `last_used_at` is the last sign-in or refresh: a session open in a tab refreshes about every 15 minutes.
- `others` (the count of non-current sessions) stays for frontends deployed before `sessions`; drop it later.

### DELETE /auth/sessions/others

Bearer, plus the refresh cookie. Ends every other session; this one stays signed in. Their access tokens stop working at once. `204`. Logs `auth.signed_out_others` with the count.

## OAuth (GitHub, Google, LinkedIn)

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant A as API
  participant P as GitHub / Google / LinkedIn
  participant F as Frontend

  B->>A: GET /auth/github?redirect_to=/resumes
  A-->>B: 302 to provider, Set-Cookie oauth_state (signed, 10 min)
  B->>P: user approves
  P-->>B: 302 /auth/github/callback?code&state
  B->>A: GET /auth/github/callback?code&state
  A->>A: state matches cookie?
  A->>P: exchange code, fetch provider user
  A->>A: match github_id, else confirm account ownership on matching email, else create user
  A-->>B: 302 FRONTEND_URL + redirect_to, Set-Cookie refresh_token
  B->>F: load page
  F->>A: POST /auth/refresh
  A-->>F: 200 TokenResponse
```

### GET /auth/{provider}

| Param | In | Type | Rules |
|-------|----|------|-------|
| `provider` | path | string | `github`, `google` or `linkedin`, else `404` `{"detail": "unknown_provider"}` |
| `redirect_to` | query | string | optional frontend path to land on, must start with `/` (no open redirects); default `/` |
| `language` | query | string | optional, `en` or `pt-BR`: the language of the page the sign-in started on. Kept in the signed state and stored on an account the callback **creates**; an existing account keeps its own. `422` for any other value |
| `came_from` | query | string | optional, as on register; also kept in the signed state |

- `302` to the provider's authorize URL with a random `state` and a PKCE `code_challenge` (S256). The `state`, `redirect_to` and PKCE verifier are kept in a signed `oauth_state` cookie: `HttpOnly; Secure; SameSite=Lax; Path=/auth/{provider}/callback; Max-Age=600`.
- `400` `{"detail": "invalid_redirect_to"}` if `redirect_to` doesn't start with `/` or starts with `//`, contains a backslash or non-printable characters. Checked before the 503.
- `503` with JSON detail `github_oauth_not_configured`, `google_oauth_not_configured` or `linkedin_oauth_not_configured` if the selected provider is missing its client ID or secret. Opening the sign-in URL in a browser displays this JSON response.
- No rate limit: it touches neither the database nor the provider, so the limits sit on the callback, which does.

### POST /auth/{provider}/link

Requires a Rayume bearer token (`401` `invalid_token` otherwise). Takes the same `provider` and `redirect_to` as `GET /auth/{provider}`, with the same `400`, `404` and `503` responses. Returns `200` `{"url": "<provider authorization URL>"}` instead of a redirect and sets the same `oauth_state` cookie. The browser navigates to that URL. The signed state binds this request to the authenticated Rayume account.

### GET /auth/{provider}/callback

Called by the provider, not by our code.

| Param | In | Type | Rules |
|-------|----|------|-------|
| `provider` | path | string | `github`, `google` or `linkedin` |
| `code` | query | string | from the provider |
| `state` | query | string | must equal the `oauth_state` cookie |
| `error` | query | string | set by the provider when the user cancels |

LinkedIn ("Sign In with LinkedIn using OpenID Connect", scopes `openid profile email`, profile from `https://api.linkedin.com/v2/userinfo`) gets **no PKCE**: its web flow takes only the five documented token fields (`grant_type`, `code`, `client_id`, `client_secret`, `redirect_uri`), and with `code_challenge`/`code_verifier` added it answered `401 invalid_client` (found testing, December 2026). GitHub and Google keep PKCE; `state` protects all three.

Account resolution, in order:
1. A user with this `github_id` / `google_id` / `linkedin_id` exists: log them in (in a link request, only if it is the account being linked, else `oauth_failed` with reason `identity_taken`).
2. An active user with the provider's **verified** email and an available provider slot exists: request sign-in to the existing account (`account_link_required`). An authenticated link request attaches the identity when the provider's verified email equals the linked account's email, the account is active and the provider slot is free. GitHub's verified email is its primary one; Google and LinkedIn need `email_verified`. LinkedIn may leave the email out entirely: a returning user (step 1) still signs in, but a first sign-in without a verified email fails with `oauth_failed` (reason `email_missing`, as for an unverified Google email).
3. Otherwise create a user, unless the client IP already made 5 accounts in the last hour (the register limit, counted from the same `auth.login` rows): `oauth_failed` with reason `rate_limited`. `username` suggested from the GitHub login or the email's local part (number appended on collision), `name` and `picture_url` from the provider, `password_hash` null, `language` from the start's `language` (else `en`).

Responses:
- `302` to `{FRONTEND_URL}{redirect_to}` with the refresh cookie set (a new session), plus `?restored=1` when it brought back a deleted account. Logs `auth.login`, with the client `ip` only when step 3 created the account. The frontend then calls `POST /auth/refresh` to get an access token.
- `302` to `{FRONTEND_URL}/login?error=account_link_required&provider={provider}&redirect_to={encoded_path}` when an existing account requires linking. `provider` is `github`, `google` or `linkedin`. `redirect_to` carries the original frontend path as a URL-encoded query parameter. Ask the user to sign in with their existing method, then call `POST /auth/{provider}/link` with their bearer token and the same destination.
- `302` to `{FRONTEND_URL}/login?error=oauth_failed&provider={provider}[&reason={reason}]` on bad `state`, provider error, cancelled login, a disabled user, or a conflicting provider identity. Logs `auth.login_failed` (no user, with the client `ip`), also for `account_link_required`. These count towards `POST /auth/login`'s limit: after 10 from the same IP in 15 minutes the callback answers `oauth_failed` with reason `rate_limited` before calling the provider, and that blocked attempt logs nothing. `reason` is there only when the login page can say something useful:

  | `reason` | When |
  |----------|------|
  | `cancelled` | The provider sent `error` (the user cancelled). |
  | `expired` | No `oauth_state` cookie: older than 10 minutes, or already spent. LinkedIn can call back twice with one `state`; the first call signs the user in and the second lands here, so the login page moves a signed-in user on instead of showing the error. |
  | `email_missing` | A new sign-in without a verified email (step 2). |
  | `identity_taken` | A link request for a provider identity that is on another account (step 1). |
  | `email_mismatch` | A link request whose verified provider email isn't the signed-in account's. |
  | `rate_limited` | Too many failed sign-ins from this IP (10 in 15 minutes), or a new account past 5 sign-ups from this IP in an hour. |

  Without a reason (bad `state`, provider or token errors, a disabled account, a provider slot already holding another identity) the page shows one generic message.
- `404` `unknown_provider` for any other provider.

Every callback response clears the `oauth_state` cookie and sends `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.
