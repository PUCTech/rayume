# Chat

Table: `chat_messages`. Every chat in the app, one row per message: a resume's chat, or the general one. The routes that answer in words write it; `GET /chat` reads it back, and `POST /chat` is the home page's own. Built: [`routers/chat.py`](../../../backend/src/backend/routers/chat.py).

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

### POST /chat

The home page's chat. One AI call reads what the user typed, their experiences and the last 10 messages of the past hour, and answers.

```json
{ "message": "made a java service that reconciles payments, saves like 6 hours a week", "topic": "Java" }
```

- `message` 1 to 20,000 characters (a whole job posting fits). `topic`, optional, up to 40: the skill Rayume had asked about.

`201`:

```json
{
  "reply": "Where did you build it?",
  "draft": {
    "experience_id": "V1StGXR8_Z5j",
    "type": "professional",
    "bullet": "Built a Java service that reconciles payments, saving 6 hours a week",
    "skills": ["Java"]
  },
  "job": null
}
```

- `reply`: one or two sentences, asking for one missing fact at a time.
- `draft`: a resume line written only from what the user said, or null while they've said nothing concrete. `experience_id` is one of theirs, or null when the model can't tell (the user picks).
- `job`: `{title, company}` when the message is a pasted posting, else null (`company` is empty when the posting doesn't name it). Never both.
- **Nothing is invented.** A draft with a number the user never typed is dropped, and the reply asks for it instead; new links, emails and phones are stripped; an `experience_id` that isn't the user's becomes null. Tools and names rest on the instruction and on the user reading the line before adding it.
- Only the chat is saved. The user adds the line (`PATCH /experiences/{id}`, or `POST /experiences` for a new entry) and saves the job (`POST /job-postings`).
- `429` `rate_limited` (10 AI calls a minute, one at a time per user), `502` `chat_failed`: nothing is saved. `422` a bad body, `401` `invalid_token`. Logs `ai.call` with metadata only.

### Who writes it

- [`POST /resumes/{id}/changes`](resumes.md#post-resumespublic_idchanges): the user's message and the model's reply, on the version the change made, in the same commit. A failed AI call (`429`, `502`) saves nothing, chat included.
- [`POST /chat`](#post-chat): the general chat, from `/home`. The page keeps its own copy for the tab, with the lines and jobs in it, so it doesn't read it back yet.

Deleting a resume deletes its chat (`on delete cascade`); deleting the user deletes all of theirs. Message text is resume content, so it's never logged.
