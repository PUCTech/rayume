# Extension

The browser extension: captures a job posting from the page the user is on and saves it to Rayume for tailoring (feature 3 in [`docs/PROJECT.md`](../docs/PROJECT.md)). Not built yet.

Contracts it must follow:

- **Saving a job:** `POST /job-postings`, the same route the web app uses ([`job-postings.md`](../docs/backend/endpoints/job-postings.md)). It captures `title`, `company`, `url` and the description.
- **Auth:** the refresh token is an HttpOnly cookie on `Path=/auth`; the extension sends it with `credentials: "include"`, which needs host permission for the API ([`auth.md`](../docs/backend/endpoints/auth.md)).
- **Capture only what the user sees:** the job container's `innerText`, hidden elements skipped, zero-width characters stripped, and the captured text shown in the popup before saving ([`security/README.md`](../docs/security/README.md), prompt injection).
