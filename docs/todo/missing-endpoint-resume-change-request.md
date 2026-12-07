# No route takes a change request in words for a resume

> Kind: `missing-endpoint`. Found: 2026-12-07 while documenting the extension on `feat/extension`.
> Blocks: the extension's chat on the Result screen (and the editor's Rayume chat, also scripted today).

## What the code does

`extension/src/popup.tsx` (`Result`): an "Ask for a change" box. Sending shows "Updating your resume", then a canned reply, and the page redraws. The editor's chat (`frontend/app/resumes/[id]/`) is scripted the same way.

## What the docs say

[`docs/backend/endpoints/resumes.md`](../backend/endpoints/resumes.md): `POST /resumes/{public_id}/versions` saves content the client wrote, and `POST /resumes/{public_id}/regenerate` reruns the AI with no instruction. Nothing takes a request like "make the summary shorter".

## Proposed change

Add `POST /resumes/{public_id}/changes` with `{ "message": string (1 to 500) }`: one AI call on the current version, validated as `ResumeContent` under the same rules as tailoring (facts copied from the DB, no new links or contacts, length caps), inserted as a new version. `201` returns the Resume plus a one-line `summary` of what changed for the chat. `404`, `422`, `429`, `502` (nothing saved). Logs `ai.call` and `resume.version_created`, never the message.

## Options

A) the route above, B) the AI returns proposals to accept, like tailoring (see [`missing-endpoint-tailoring-proposals.md`](missing-endpoint-tailoring-proposals.md)); decide both together.
