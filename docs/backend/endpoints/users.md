# Users

Table: `users`. The signed-in user is always `/me`; there is no `/users/{public_id}` for other people's private data.

## User object

Returned by `GET /me`, `PATCH /me` and inside `TokenResponse`.

```json
{
  "public_id": "V1StGXR8_Z5j",
  "username": "raulkolaric",
  "email": "raul@example.com",
  "name": "Raul Kolaric",
  "profession": "Backend Developer",
  "summary": "About me text",
  "phone": "+55 11 99999-0000",
  "address": "São Paulo, BR",
  "picture_url": "https://storage.../signed",
  "language": "en",
  "resume_language": "en",
  "links": [{ "label": "GitHub", "url": "https://github.com/raulkolaric" }],
  "preferences": { "template": "classic", "tailor_action": "ask", "page_button": true, "side_panel": false, "past_jobs_until": null, "usage_events": true },
  "career_stage": "graduating",
  "target_role": "Backend internship",
  "onboarded": true,
  "email_verified": true,
  "has_password": true,
  "github_connected": true,
  "google_connected": false,
  "linkedin_connected": false,
  "created_at": "2026-11-06T18:25:00Z",
  "updated_at": "2026-11-06T18:25:00Z"
}
```

- `has_password`, `github_connected`, `google_connected`, `linkedin_connected` are derived from `password_hash`, `github_id`, `google_id`, `linkedin_id`. Those columns are never returned.
- `picture_url` is the stored value as is: null, or the first picture the account got, the provider's avatar URL for an OAuth signup (a provider linked later doesn't replace it). An uploaded picture's URL is the API's own `/pictures/{name}` (see `PUT /me/picture`). `links` is `[]` when empty.
- `preferences` is always complete: a key the user never set comes back as its default (`template` `classic`, `tailor_action` `ask`, `page_button` `true`, `side_panel` `false`, `past_jobs_until` `null`, `usage_events` `null`). Settings → Extension edits it; the extension reads it from `GET /me`.
- `preferences.usage_events`: `true` records [usage events](events.md) and is what new accounts get; `false` is off; `null` is an account from before the privacy policy covered it, asked once by the site and not recorded until it answers.
- `career_stage` and `target_role` are optional, asked in onboarding and kept under Personal information. They are for our own numbers and never go on a resume or to the AI.
- `email_verified` is `email_verified_at IS NOT NULL`: the email was confirmed ([Email verification](auth.md#email-verification)). Nothing is blocked while it's false.
- `onboarded` is `onboarded_at IS NOT NULL`: the user has finished onboarding, and `/onboarding` sends them to `/resumes`. The time itself isn't returned.
- `disabled_at` is never returned: a disabled user can't get a token.

### GET /me

- `200` User object.
- `401` `{"detail": "invalid_token"}`: missing, expired or forged token, or a disabled user. Same for every route below except `GET /users/{username}`.

### PATCH /me

Every field optional. Email and password changes are not covered here (see "Not covered").

| Body field | Type | Rules |
|------------|------|-------|
| `username` | string | 3 to 30, `^[a-z0-9_-]+$`, not reserved, lowercased, not null. Old profile links break (no redirects) |
| `name` | string | 1 to 100, not null |
| `profession` | string \| null | max 100 |
| `summary` | string \| null | max 2000 |
| `phone` | string \| null | max 30, kept as text |
| `address` | string \| null | max 200 |
| `language` | string | `en` or `pt-BR`, not null: the app's |
| `resume_language` | string \| null | a BCP 47 tag (`es`, `pt-BR`, `de-AT`), max 20: the language the Master Resume's entries are written in. The first CV import sets it; null means `language` |
| `links` | array \| null | max 10 items of `{label: string (1-40), url: http(s) URL}` |
| `preferences` | object | Partial: only the keys sent change, the rest stay. `template`: a template's slug, must exist. `tailor_action`: `ask` (Save and Tailor), `tailor` (Tailor only, which saves too) or `save` (Save only). `page_button`: the extension's pill on job sites (boolean). `side_panel`: the toolbar icon opens the side panel instead of the popup (boolean). `past_jobs_until`: a new job search began; jobs with `created_at` up to this time are past (ISO 8601 with a time zone, or null to bring them all back). `usage_events`: record which features I use (boolean or null); anything but `true` also deletes what was recorded. Not null, nor any other key in it |
| `career_stage` | string \| null | `student`, `graduating`, `junior` or `experienced` |
| `target_role` | string \| null | max 100 |
| `onboarded` | `true` | Marks onboarding done: sets `onboarded_at` to now the first time, keeps it after. One way only: `false` or `null` is a `422` |

- `200` updated User object.
- `404` `template_not_found`: `preferences.template` isn't a template's slug.
- `409` `username_taken`.
- `422` validation, including an explicit `null` for `username`, `name`, `language`, `preferences` or a key in it (but `past_jobs_until` and `usage_events`).

An empty body returns the user unchanged. Profile changes don't touch saved resumes: each resume version is a snapshot.

### PUT /me/picture

`multipart/form-data` with one field `file`.

| Field | Rules |
|-------|-------|
| `file` | `image/jpeg`, `image/png` or `image/webp`, max 2 MB. Type checked from the file bytes, not the header |

- `413` `picture_too_large` if the file exceeds 2 MB. `422` `invalid_picture` for an invalid or unsupported image, or one over 4096 × 4096 pixels (width × height).
- `200` with the updated user. The picture is re-encoded from its pixels as a WebP of at most 512 × 512 (EXIF orientation applied, every other bit of metadata dropped), stored as `pictures/<22 random url-safe chars>.webp` (R2 in production, outside the `renders/` expiry rule; the local disk otherwise), and `picture_url` becomes `{API}/pictures/<name>`. The previous upload is deleted; a provider's avatar URL is just replaced. Logs `user.picture_updated`.

### DELETE /me/picture

Back to initials: deletes the uploaded file (if the current picture is one) and sets `picture_url` to null. `200` with the updated user.

### GET /pictures/{name}

No auth. A stored picture, `image/webp`, `Cache-Control: public, max-age=31536000, immutable` (the name is random and changes with every upload). `404 picture_not_found` for a name that isn't `<22 url-safe chars>.webp` or doesn't exist. Not in the OpenAPI spec.

### DELETE /me

Closes the account, and erases it 30 days later. No body.

- `204`. In one transaction: `disabled_at = now()`, `erase_after` 30 days on, and every session ended (their access tokens stop working). Clears the refresh cookie. Logs `user.disabled` (no `ip`).
- Until `erase_after`, signing in any way (password, a provider, a password reset) brings the account back as it was, logs `user.restored` and answers [`restored: true`](auth.md). After it, sign-in is refused and the daily [cleanup](../../database/README.md#cleanup) deletes the account, everything in it and its files; its email and username are free again. Someone who writes to ask for it sooner: set `erase_after` to now.
- An account disabled without `erase_after` (by hand, or before December 22, 2026) can't sign in and isn't erased.

## Public profile

### GET /users/{username}

No auth. Backs the `/u/{username}` frontend page.

| Param | In | Rules |
|-------|----|-------|
| `username` | path | matched lowercased |

- `200`:
  ```json
  {
    "username": "raulkolaric",
    "name": "Raul Kolaric",
    "profession": "Backend Developer",
    "summary": "About me text",
    "picture_url": "https://storage.../signed",
    "links": [{ "label": "GitHub", "url": "https://github.com/raulkolaric" }]
  }
  ```
  Never includes email, phone, address or ids.
- `404` `{"detail": "user_not_found"}`: unknown **or disabled** user.

## Not covered

- Changing the email. When it's built, it should clear `email_verified_at` and send a new link (the old one already stops working, since the token names the email).
- Disconnecting a provider from an existing account.
