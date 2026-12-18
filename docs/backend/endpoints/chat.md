# Chat

Table: `chat_messages`. Every chat in the app, one row per message: a resume's chat, or the general one. The routes that answer in words write it; this route reads it back. Built: [`routers/chat.py`](../../../backend/src/backend/routers/chat.py).

## Message object

```json
{
  "role": "user",
  "text": "Make the summary shorter",
  "version": 3,
  "created_at": "2026-12-12T03:01:00Z"
}
```

- `role`: `user` or `assistant`.
- `version`: the resume version the message was about (for a change, the version it made). Null in the general chat.
- Messages have no public id: nothing addresses one on its own.

### GET /chat

| Param | In | Type | Rules |
|-------|----|------|-------|
| `resume_id` | query | string | optional, a resume's `public_id`: that resume's chat, across all its versions. Omitted: the general chat (`resume_id` null). |

- `200` `[Message]`, oldest first. A request and its reply are written in one transaction, so they share `created_at`; the version, then the role (`user` before `assistant`), break the tie.
- `404` `resume_not_found` for someone else's resume or an unknown one (never `403`). `401` `invalid_token`.

### Who writes it

- [`POST /resumes/{id}/changes`](resumes.md#post-resumespublic_idchanges): the user's message and the model's reply, on the version the change made, in the same commit. A failed AI call (`429`, `502`) saves nothing, chat included.
- Nothing writes the general chat yet: the site's editor sends what's typed in a resume's chat to `/changes`, and the Master Resume has no chat.

Deleting a resume deletes its chat (`on delete cascade`); deleting the user deletes all of theirs. Message text is resume content, so it's never logged.
