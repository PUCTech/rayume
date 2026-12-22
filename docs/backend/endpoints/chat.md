# Chat

Two chats, two tables. A **resume's chat** (the editor's) is `chat_messages`, one row per message, written by the routes that change a resume in words and read with `GET /chat`. The **home page's chats** are `chats`, one row per conversation: `POST /chat` answers and saves nothing, `/chats` keeps what the page shows. Built: [`routers/chat.py`](../../../backend/src/backend/routers/chat.py).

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
- `version`: the resume version the message was about (for a change, the version it made). Null when it was about none.
- Messages have no public id: nothing addresses one on its own.

### GET /chat

| Param | In | Type | Rules |
|-------|----|------|-------|
| `resume_id` | query | string | optional, a resume's `public_id`: that resume's chat, across all its versions. Omitted: messages about no resume; nothing writes those today. |

- `200` `[Message]`, oldest first. A request and its reply are written in one transaction, so they share `created_at`; the version, then the role (`user` before `assistant`), break the tie.
- `404` `resume_not_found` for someone else's resume or an unknown one (never `403`). `401` `invalid_token`.

### POST /chat

The home page's chat. One AI call reads what the user typed, their experiences and what was said before it, and answers. Nothing is saved: the page keeps the conversation with [`PUT /chats/{public_id}`](#put-chatspublic_id).

```json
{
  "message": "saves like 6 hours a week",
  "topic": "Java",
  "history": [{ "role": "user", "text": "made a java service that reconciles payments" }, { "role": "assistant", "text": "About how much time does it save?" }]
}
```

- `message` 1 to 20,000 characters (a whole job posting fits). `topic`, optional, up to 40: the skill Rayume had asked about. `history`, optional: up to 10 messages before this one, oldest first, 2,000 characters each. It comes from the page so that an answer retried or a message edited leaves nothing behind for the model to read.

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
  "job": null,
  "title": "Java payments service"
}
```

- `reply`: one or two sentences, asking for one missing fact at a time.
- `draft`: a resume line written only from what the user said, or null while they've said nothing concrete. `experience_id` is one of theirs, or null when the model can't tell (the user picks).
- `job`: `{title, company}` when the message is a pasted posting, else null (`company` is empty when the posting doesn't name it). Never both.
- `suggestion`: the line's id, null without a `draft`. The page sends it back when the line is added or undone ([events](events.md)); it stands for the line in our numbers, so its words never have to.
- `title`: 2 to 5 words naming the conversation (up to 60 characters), null while there's nothing to name (a greeting). The page keeps the first one it gets and sends it with `PUT /chats/{id}`.
- The `reply` is in the language the user writes in; the `draft` is in the Master Resume's, so its entries never mix two languages. Numbers are compared across both ways of writing them (3,000 and 3.000).
- **Nothing is invented.** A draft with a number the user never typed is dropped, and the reply asks for it instead; new links, emails and phones are stripped; an `experience_id` that isn't the user's becomes null. Tools and names rest on the instruction and on the user reading the line before adding it.
- The user adds the line (`PATCH /experiences/{id}`, or `POST /experiences` for a new entry) and saves the job (`POST /job-postings`).
- `429` ([AI limits](README.md#ai-calls-and-their-limits)), `502` `chat_failed`: nothing is saved. `422` a bad body, `401` `invalid_token`. One `ai_calls` row (`chat`), never the conversation.

## Past chats

```json
{ "public_id": "V1StGXR8_Z5j", "title": "Java payments service", "updated_at": "2026-12-22T03:01:00Z", "match": null }
```

### GET /chats

`200` the user's newest 100 chats, the last one saved first, without their messages.

| Param | In | Type | Rules |
|-------|----|------|-------|
| `q` | query | string | optional, up to 100 characters: only the chats that say every one of its words, in the title, a message, a line or a job, whatever the case and accents (`ciencia` finds `Ciência`). |

`match` is about 120 characters around the first word the title doesn't have, or null (no search, or the title has them all). `422` when `q` is too long.

### GET /chats/{public_id}

`200` the chat with its `messages`. `404` `chat_not_found` for an unknown one or someone else's.

### PUT /chats/{public_id}

Saves the whole conversation as the page has it: created the first time, replaced after (a line is edited, added and undone after it was said, so there's nothing to append to). Two tabs on one chat: the last save wins.

```json
{
  "title": "Java payments service",
  "messages": [
    { "id": "k3v9", "role": "user", "text": "made a java service that reconciles payments" },
    { "id": "p0x2", "role": "assistant", "text": "About how much time does it save?",
      "card": { "kind": "draft", "words": "made a java service…", "draft": { "experience_id": null, "type": "professional", "bullet": "Built a Java service…", "skills": ["Java"] } } }
  ]
}
```

- The page picks `public_id` (12 characters of `A–Z a–z 0–9 _ -`), so a chat has its id before the first save. It's unique per user: the same id under two users is two chats, and neither can tell.
- 1 to 100 messages, `text` up to 20,000 characters, 400,000 in all. `card` is one of `ask`, `draft`, `job`, `file` and `news`, each with its own fields (`HomeMessage` in [`schemas.py`](../../../backend/src/backend/schemas.py)); anything else is `422`.
- `title`, optional, 1 to 80 characters: the name `POST /chat` gave it. Without one it's the first thing the user said (or the file they sent), its first 80 characters.
- `200` with the chat, without its messages.

### DELETE /chats/{public_id}

`204`. The lines added from it stay on the resume. `404` `chat_not_found`.

## Who writes `chat_messages`

[`POST /resumes/{id}/changes`](resumes.md#post-resumespublic_idchanges): the user's message and the model's reply, on the version the change made, in the same commit. A failed AI call (`429`, `502`) saves nothing, chat included.

A deleted resume's chat is `404` and comes back with it; both are erased after 30 days (`on delete cascade`). Erasing an account deletes all of its chats. What's said is resume content, so it's never logged.
