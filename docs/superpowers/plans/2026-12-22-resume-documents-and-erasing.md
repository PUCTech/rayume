# Resumes of their own, undo for accounts, database checks

**Spec:** `docs/proposals/schema-v2.md`, step 6 (gaps 15, 16, 17). Implemented in this session, one commit per part.

**Decisions**
- `resume_documents` holds a resume's `public_id` (unique), owner, title, job and `deleted_at`. `resumes` stays as its versions. `resumes.title`, `job_posting_id`, `user_id` and `public_id` are still written, for the old code during the deploy; drop them a release later.
- A trigger gives a version its document when the insert names none. The code before this step inserts that way, so the migration can run first.
- `language` waits for step 4: nothing would read it yet.
- Deleting a resume sets `deleted_at`. `GET /resumes/deleted` and `POST /resumes/{id}/undelete` bring it back for 30 days; then `cleanup.py` deletes it with its PDFs.
- `DELETE /me` sets `erase_after`, 30 days on. Any sign-in before that undoes it, and says so. Then `cleanup.py` deletes the files and the row. Accounts deleted before this step have no `erase_after`: they were told the data stays, so they aren't erased.
- `stage` tied to `applied_on` isn't checked yet: the code in production marks a job applied without a stage. A release later.

- [x] 1. Tables, migration, checks; delete and undelete for resumes; tests
- [x] 2. Undo and erase for accounts; tests
- [x] 3. The site: Undo and Recently deleted on `/resumes`, the delete page, the sign-in notice; policy and Terms first
- [x] 4. Docs, Postman, full suites
