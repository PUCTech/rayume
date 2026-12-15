# Sign-up doesn't take a language, and the emails are English only

> Kind: `missing-endpoint`. Found: 2026-12-14 on `feat/pt-br` (the pt-BR frontend).
> Blocks: nothing; the frontend works around the first half, the emails stay English meanwhile.

## What the code does

`frontend/lib/auth.ts` (`settle`): a new account is made in English (`users.language` defaults to `en`), then the frontend sends `PATCH /me {"language": ...}` with the language of the page it was made on, right after `POST /auth/register` or the first OAuth sign-in, before any other request. The page remembers its language in `sessionStorage` (`rememberAuthLanguage`) so it survives a provider's round trip.

`backend/src/backend/mail.py`: the password-reset and email-confirmation emails are English whatever `users.language` says.

## What the docs say

[`docs/backend/endpoints/auth.md`](../backend/endpoints/auth.md): `POST /auth/register` takes `email`, `password`, `username`, `name`; nothing about a language. The OAuth start (`GET /auth/{provider}`) takes `redirect_to` only.

## Proposed change

1. `POST /auth/register` takes an optional `language` (`en` | `pt-BR`, default `en`), and `GET /auth/{provider}` an optional `language` that the callback stores on an account it creates (never on an existing one). Then `settle`'s `PATCH` and the `sessionStorage` key can go.
2. `mail.py` writes the reset and confirmation emails in `users.language` (the subject, the body and the button), with a pt-BR copy of each.

Each with its test, its endpoint doc and its Postman request (`docs/backend/rules.md`).
