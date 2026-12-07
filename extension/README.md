# Extension

The browser extension: captures a job posting from the page the user is on and saves it to Rayume for tailoring (feature 3 in [`docs/PROJECT.md`](../docs/PROJECT.md)). Only the popup's look is built.

Contracts it must follow:

- **Saving a job:** `POST /job-postings`, the same route the web app uses ([`job-postings.md`](../docs/backend/endpoints/job-postings.md)). It captures `title`, `company`, `url` and the description.
- **Auth:** the refresh token is an HttpOnly cookie on `Path=/auth`; the extension sends it with `credentials: "include"`, which needs host permission for the API ([`auth.md`](../docs/backend/endpoints/auth.md)).
- **Capture only what the user sees:** the job container's `innerText`, hidden elements skipped, zero-width characters stripped, and the captured text shown in the popup before saving ([`security/README.md`](../docs/security/README.md), prompt injection).

## Run it

Vite, React and Tailwind 4, with the design tokens copied from `frontend/app/globals.css` (`src/styles.css`) and the manta mark imported from `frontend/app/logo.tsx`.

```
cd extension && npm install
npm run dev     # http://localhost:5173/popup.html?state=review (or signed-out, empty, saved, error)
npm run build   # then load dist/ unpacked: chrome://extensions → Developer mode → Load unpacked
```

Today it's the popup's look only: the job is demo data, nothing reads the page and nothing calls the API.
