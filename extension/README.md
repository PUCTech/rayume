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
npm run dev     # http://localhost:5173/popup.html?state=job (or none, signed-out, working, saved, result)
npm run build   # then load dist/ unpacked: chrome://extensions → Developer mode → Load unpacked
```

Today it's the popup's look only: the LinkedIn job is demo data, tailoring is a timer and the resume is the landing page's render. Nothing reads the page and nothing calls the API.

The flow: on a LinkedIn job, the popup opens on the job it picked up (logo, title, company, description, link) with **Save for later** and **Tailor my resume**. Tailoring shows the resume being written, then the result: a preview, the PDF download and a chat to ask for changes.

## Release

A GitHub Release, not a package: the extension is installed by people, not pulled by code. To ship one, bump `version` in `public/manifest.json`, merge, then tag that commit:

```
git tag extension-v0.2.0 && git push origin extension-v0.2.0
```

`.github/workflows/extension.yml` checks the tag matches the manifest, builds, and attaches `rayume-extension-0.2.0.zip` to a release with install steps. PRs touching `extension/` only run the build.
