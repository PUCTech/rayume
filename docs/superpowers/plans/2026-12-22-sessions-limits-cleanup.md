# Sessions, rate limits and cleanup (schema v2, step 2) implementation plan

**Goal:** a lost answer no longer signs anyone out, "sign out other devices" works at once, parallel guesses are counted, and old rows go when the privacy policy says.

**Architecture:** `auth_session.py` owns `sessions`: one row per device, updated in place, and the only module that reads the refresh cookie. `rate_limits.py` counts tries in one upsert. `cleanup.py` deletes by age; the dispatcher runs it once a day, so nothing new has to be deployed.

**Spec:** [`docs/proposals/schema-v2.md`](../../proposals/schema-v2.md), approved 2026-12-22. Executed in the session that wrote it, on `feat/home`.

## Global constraints

- The migration only adds; code already running keeps working. Nobody is signed out by the deploy.
- 30 days since last use, 180 days at most. Only hashes are stored. No IP in `sessions`.
- Status codes and response bodies stay as they are.

## Decided here

- **Old cookies:** the first time one is used (or its owner opens the device list, or signs the others out), its family becomes a session with the same id. No bulk copy in the migration: the old code would go on rotating tokens under it.
- **Limits** are windows that start at the first try. A try is counted before the password is checked and handed back when it was right.
- **New limit:** 50 wrong passwords an hour per email, from any number of IPs. One IP can only make 40, so one stranger can't lock someone out.
- **Dead refresh cookies** are counted but no longer block a good one behind the same IP.
- **`end_reason`** gets one more value, `account`, for a deleted account.
- **AI calls** lose their `user_id` and `entity_id` after 90 days, because that's what the policy promises today.

## Review focus

1. The answer to a refresh is lost and the browser comes back a minute later with the old cookie: still signed in.
2. A thief and the owner both hold cookies of one session: whoever comes second ends it.
3. Site tab and extension refresh together, with a new cookie or one from before the deploy: both stay signed in.
4. An access token of a signed-out device: `401` at once. One from before the deploy (no session in it): works until it expires.
5. 40 guesses at the same moment: 10 are checked.

## Tasks

- [x] **1. Tables:** `UserSession`, `RateLimit`, migration with row level security.
- [x] **2. Sessions** in `auth_session.py`, `dependencies.py`, the auth and account routes. Tests: review focus 1 to 4.
- [x] **3. Limits** in `rate_limits.py`, every auth limit and the FAQ's. Tests: review focus 5.
- [x] **4. Cleanup** in `cleanup.py`, called by the dispatcher. Test: what goes and what stays.
- [x] **5. What people read:** cookie and privacy pages (en, pt-BR), docs, to-dos.
- [x] **6. Prove it** with the load script.
