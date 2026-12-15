# The editor's Rayume chat is scripted; competitors edit the resume through a real AI chat

> Kind: `gap`. Found: 2026-12-14 by the competitor analysis ([`../proposals/competitors.md`](../proposals/competitors.md)) on `feat/product-review` (`93a4773`).
> Blocks: nothing. Highest priority of the gaps: it's our main screen, the backend route already exists, and the nearest competitor (ResuTex) is built around it.

## Who has it

| Competitor | How it works |
|------------|--------------|
| **ResuTex** | The whole product: a LaTeX editor, a live preview and an AI chat side by side, "like a coding assistant". You ask, it edits the `.tex`, the preview recompiles. Launched 2025-12-02; tailored PDF "in under 2 minutes". The closest thing to Rayume on the market. |
| **Rezi** | The "AI Resume Agent": write, tailor, score and optimise the resume "through a single conversation"; it also lists the job keywords you're missing. |
| **Jobright** | Orion, an AI copilot that answers about jobs and the resume; tailoring is one click from the extension. |
| **Teal, Kickresume, Enhancv** | No chat; AI is buttons per field (rewrite a bullet, write a summary). Kickresume's "AI Career Coach" is a chat, but about the career, not editing the page. |

What users get from it: they say what they want in words ("shorter summary", "lead with the Python project") instead of hunting for the field, and they see the PDF change.

## What we have today

- Backend: `POST /resumes/{public_id}/changes` (`backend/src/backend/routers/resumes.py:261`, doc [`resumes.md`](../backend/endpoints/resumes.md#post-resumespublic_idchanges)) already does this: one AI call on the current version, saved as a new version, a one-line `reply`, both written to `chat_messages`. The extension uses it (`extension/src/background.ts:222`).
- `GET /chat?resume_id=` (`routers/chat.py`) returns that history, and the editor already shows it when it opens.
- Frontend: `frontend/app/[lang]/app/workspace.tsx:40`: `// shortcut: scripted until the API's AI routes exist`. What's typed in the editor's chat (`frontend/app/[lang]/app/chat.tsx`, opened from the toolbar's Ask Rayume, ⌘J, in `frontend/app/[lang]/resumes/editor.tsx`) gets a canned answer.
- The Master Resume has no `/changes` route: it isn't a `resumes` row; it's `/me` + `/experiences`.

## What the docs say

[`PROJECT.md`](../PROJECT.md#current-state): "the chat is still scripted". [`resumes.md`](../backend/endpoints/resumes.md): "The extension's chat and (later) the editor's use it."

## Proposed change

1. In the editor, on a tailored or saved resume, send the chat message to `POST /resumes/{id}/changes`, show `reply` as Rayume's message, and load the returned version into the editor (the same path as a `409` reload: replace the content, keep undo history from that point).
2. While waiting: the user's message shows at once, Rayume's bubble shows a typing skeleton, the PDF's save status reads `Rewriting…`. On `429` show how long to wait (`Retry-After`, as the auth forms do); on `502` say it failed and nothing changed.
3. If the user has unsaved typing when they send, save that version first (`POST /versions`), then call `/changes`, so the model edits what they see.
4. ⌘J's quoted bullet goes into the message as context ("About this bullet: …"). It stays inside `<change_request>` on the backend, so no prompt change is needed.
5. On the Master Resume: hide the chat input (keep the history empty state) or route it through a new `POST /me/changes` that edits experiences. Recommend hiding it for the MVP; the master is facts, and changes to facts should be by hand.
6. Delete the scripted answers in `workspace.tsx` and its `shortcut:` comment; update `PROJECT.md` and `chat.md`.

## Options

- A) Wire `/changes` as above (small: frontend only).
- B) Also stream the reply (SSE) so the bubble types out. Not needed: the reply is one line; the slow part is the whole call.
- C) Combine with [`missing-endpoint-tailoring-proposals.md`](missing-endpoint-tailoring-proposals.md): show the change as a diff to accept before saving. Better UX, but more work; do A first.

## Effort and tests

About a day. Playwright: type in the chat, the faked Gemini returns a change, the PDF text changes and a new version exists; `429` and `502` paths show their messages and leave the version count alone.
