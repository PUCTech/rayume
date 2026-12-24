# The MCP server

For developers, and for wiring Rayume into an MCP client that isn't in [Connect an AI app](/docs/connect). Every tool is listed in [What your AI can do](/docs/tools).

## Address and transport

```
{{mcp}}
```

Streamable HTTP, stateless, with JSON responses: any request can go to any server. The address works with or without the trailing slash, with no redirect.

## Sign in with a token

Send `Authorization: Bearer rym_...` on every request. Users make tokens in Settings, Connected apps, and see each one once. Up to 10 are active per account; revoking one stops it at once. A token opens the MCP server only, never the rest of Rayume's API.

## Sign in with OAuth

Apps that connect by address use OAuth 2.1 for public clients, with PKCE:

1. A request without a token gets `401` and a `WWW-Authenticate` header whose `resource_metadata` points to `/.well-known/oauth-protected-resource/mcp`.
2. That names the authorization server, whose metadata is at `/.well-known/oauth-authorization-server`: the `code` flow only, `S256` only, no client secret.
3. Register with `POST /oauth/register` and a `client_name` and up to 5 `redirect_uris`. A redirect is `https`, `http` to localhost (on any port when you send the user), or an app's own scheme.
4. Send the user to `/oauth/authorize` with the code challenge, `state`, and `resource` set to the server's address. They sign in on rayume.com and allow the app by name.
5. Trade the code at `POST /oauth/token`. The answer is a token like the ones users make, named after the app and listed in their Connected apps. It doesn't expire; the user revokes it there.

Registration allows 20 apps per IP an hour, and the token endpoint 60 calls per IP every 10 minutes.

## Errors

A tool that fails answers with an error code, and a hint where an agent can act on it:

| Error | What to do |
|---|---|
| `resume_not_found`, `job_posting_not_found`, `experience_not_found`, `event_not_found`, `news_not_found` | Call the matching list tool for real ids. Someone else's id answers the same |
| `template_not_found` | Call List templates for slugs |
| `not_saved: ...` | The draft says something the user's data doesn't, or a few cuts would make it one page. Every problem follows, one per line; fix those and send the whole call again |
| `version_conflict` | The resume changed since you read it. Read it again, then save |
| `not_applied` | The job has no application day yet. Ask the user for it and send `applied_on` |
| `news_in_the_future` | `happened_on` is the day the message arrived. The interview's own date goes in `day` or `starts_at` |
| `rate_limited` | Wait a minute. One Rayume AI call runs at a time per account |
| `daily_limit` | Rayume's AI is used up for the day. Writing the text yourself needs none |
| `latex_error: ...` | The LaTeX didn't compile; the compiler's error lines follow |
| `invalid_arguments: ...` | An argument failed validation; the field and the reason follow |

Every tool publishes an output schema, so results also come as structured content. Read tools are marked read-only. The ones that replace something no older version keeps (the profile, an experience, their order, a translation, a job's stage, an event, a resume's title) are marked destructive, so an app can ask first. Lists that can grow take `limit` and `offset` and answer with `total`.

## Writing a resume with your own model

1. `get_tailoring_brief` with a `job_id` answers with the job, the user's entries with numbered bullets, and the rules.
2. Write the draft: per entry, a bullet's number keeps the user's words, and text is a rewrite.
3. `save_tailored_resume` checks and saves it, or answers `not_saved` with what to fix. It lists every change from the Master Resume.
4. `edit_resume` changes single lines afterwards. To undo one, send the `before` that `get_resume_changes` gives.

## Reporting news from email

1. `get_email_brief` answers with the open applications, the day to look from, and what counts as news.
2. Read the user's email with the access they gave you. Rayume has none.
3. `record_news` takes one item per message. Send the message's id as `email_id`, so the same one is never recorded twice, and `checked_email: true` when you finish, even with nothing new.
4. Each item answers with the stage it moved the job to, the date it added and a `news_id` for `undo_news`. One wrong item doesn't stop the rest: `problems` says which, and why.

## Prompts

`tailor_my_resume`, `what_did_i_send`, `bring_my_cv`, `check_my_email`, `whats_next` and `get_me_ready`.

## Views

Four tools carry an [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) view, which Claude and ChatGPT draw in the chat:

| Tool | View |
|---|---|
| `get_resume_pdf`, `compare_with_master` | `ui://rayume/resume-v7.html` |
| `show_job_search`, `show_job` | `ui://rayume/search-v1.html` |

- The structured content is what the model reads. What only the view needs, like the PDF, travels in `_meta`, which hosts don't give the model.
- A view loads pdf.js and its fonts from cdn.jsdelivr.net, and pictures from rayume.com and its API. It connects to nothing: what a person does in it goes through your app as `tools/call`.
- After a change it tells the model with `ui/update-model-context`. Words a person selects go to the chat with `ui/message`.
- `preview_resume_look`, `save_resume_look`, `undo_resume_change` and `get_event_file` are there for the views, and marked so an app keeps them from its model.

An app that draws no views gets the same answer in text, with links.

## What Rayume logs

Each call writes one log line: the tool, the app's token id and the outcome. Never the arguments, the results or the token.
