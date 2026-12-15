# Docs to-do

> Status: **current**. Places where the code and the docs disagree, or where a feature needs something the docs don't have yet (a column, a route, a setting). Filled by `/docs-check`, resolved by hand. Product context: [`../PROJECT.md`](../PROJECT.md).

Each item is one file. Resolving an item means changing the doc, the code or both, in the same PR, and then **deleting the file** and its row below. Git history keeps the record.

## Naming

```
docs/todo/<kind>-<short-slug>.md
```

| Kind | Means |
|------|-------|
| `contradiction` | Code and a doc say different things |
| `missing-schema` | A feature needs a table or column that `database/README.md` lacks |
| `missing-endpoint` | The frontend needs a route, field or error that `backend/endpoints/` lacks |
| `missing-doc` | New behaviour no doc describes |
| `scope` | Drifts toward out-of-scope features (`PROJECT.md`) |
| `security` | Misses a requirement from `security/README.md` |
| `ci` | Missing tests, scanning or production checks |

## Template

```markdown
# <One-line title>

> Kind: `<kind>`. Found: YYYY-MM-DD by `/docs-check` on `<branch>` (`<commit>`).
> Blocks: <what can't be built or merged until this is settled, or "nothing">.

## What the code does

`path/to/file.tsx:42`: one or two lines, with a short quote.

## What the docs say

[`docs/x/README.md#section`](../x/README.md#section): the quote, or "nothing".

## Proposed change

The doc edit to make, e.g. `resumes.pinned_at timestamptz null`: why, and which endpoint returns it.

## Options

Only when the code might be what's wrong: A) change the doc ... B) change the code ...
```

## Index

| Item | Kind | Blocks |
|------|------|--------|
| [`contradiction-status-colours.md`](contradiction-status-colours.md) | `contradiction` | Nothing; recolours the frontend's error, warning and destructive states to the status scheme |
| [`contradiction-render-storage-dir-relative.md`](contradiction-render-storage-dir-relative.md) | `contradiction` | Nothing; bites anyone who runs the API or dispatcher from another folder |
| [`contradiction-cleanup-jobs.md`](contradiction-cleanup-jobs.md) | `contradiction` | Nothing for the MVP; needed before real users accumulate data |
| [`contradiction-code-nits.md`](contradiction-code-nits.md) | `contradiction` | Nothing |
| [`contradiction-crash-reads-as-offline.md`](contradiction-crash-reads-as-offline.md) | `contradiction` | Nothing; meanwhile every API crash tells people to check their connection |
| [`contradiction-muted-text-contrast.md`](contradiction-muted-text-contrast.md) | `contradiction` | Nothing; the axe pass skips contrast until it's fixed |
| [`missing-schema-resume-setup.md`](missing-schema-resume-setup.md) | `missing-schema` | Moving the editor's font, size and margins off localStorage |
| [`missing-schema-year-only-dates.md`](missing-schema-year-only-dates.md) | `missing-schema` | Nothing; imported CVs with years only get invented months meanwhile |
| [`missing-endpoint-tailoring-proposals.md`](missing-endpoint-tailoring-proposals.md) | `missing-endpoint` | Building `POST /resumes` with `job_posting_id` |
| [`missing-endpoint-auth-language.md`](missing-endpoint-auth-language.md) | `missing-endpoint` | Nothing; the frontend PATCHes a new account's language, and the emails stay English meanwhile |
| [`missing-doc-pt-br-content.md`](missing-doc-pt-br-content.md) | `missing-doc` | Nothing; the guides, posts and legal documents show in English on their pt-BR pages meanwhile |
| Decide how an empty `experience_ids` list behaves on [resume creation](../backend/endpoints/resumes.md) | `missing-doc` | Building `POST /resumes` |
| [`missing-doc-design-new-pages.md`](missing-doc-design-new-pages.md) | `missing-doc` | Nothing; new pages copy from existing ones meanwhile |
| [`security-ai-lock-pool-exhaustion.md`](security-ai-lock-pool-exhaustion.md) | `security` | Nothing; but one account can make every route answer 500 |
| [`security-login-limit-race.md`](security-login-limit-race.md) | `security` | Nothing |
| [`security-live-preview-per-user.md`](security-live-preview-per-user.md) | `security` | Nothing; matters once many people edit at once |
| [`security-contact-stripping-gaps.md`](security-contact-stripping-gaps.md) | `security` | Nothing |
| [`security-ai-daily-cap.md`](security-ai-daily-cap.md) | `security` | Nothing on the free tier; needed before a paid key |
| [`security-write-count-caps.md`](security-write-count-caps.md) | `security` | Nothing |
| [`security-frontend-csp.md`](security-frontend-csp.md) | `security` | Nothing |
| [`security-reset-email-lockout.md`](security-reset-email-lockout.md) | `security` | Nothing |
| [`security-vm-root-access.md`](security-vm-root-access.md) | `security` | Nothing; but a leaked SSH key or a bad merge is root on the VM |
