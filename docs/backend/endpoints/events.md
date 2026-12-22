# Events

> Status: **current**. Table: [`events`](../../database/README.md#events). Code: [`routers/events.py`](../../../backend/src/backend/routers/events.py), [`events.py`](../../../backend/src/backend/events.py).

Which features a user uses, never what they write. The API records what it sees by itself, in the same transaction as the action. These routes are for the rest: what only the browser sees, and the user's own copy.

**Nothing is recorded unless `preferences.usage_events` is `true`** ([users](users.md)). New accounts start on, as the privacy policy says. An account from before the policy said so has `null`, and the site asks it once. Setting it to `false` or `null` deletes what was recorded.

### POST /events

One of these. Any other field is `422`.

| `name` | Other fields | From |
|--------|--------------|------|
| `suggestion.added` | `suggestion` (the id `POST /chat` gave with the line), `edited` (boolean: the user changed the line first) | Add to resume, on `/home` |
| `suggestion.undone` | `suggestion` | Undo, on `/home` |
| `resume.downloaded` | `resume_id` | Download PDF on the site and in the extension |

- `204` always, no body: with recording off, or for a suggestion or resume that isn't the user's, nothing is recorded. The clients ignore the answer.
- `401`, `422`, `429` `rate_limited` (60 a minute).

### GET /events

- `200` `[{"name", "source", "props", "created_at"}]`, oldest first: everything recorded about this user. Settings → Download your data puts it in the file.
- `401`.
