# Render worker

> Status: **built in [`latex-worker/`](../../../latex-worker/): server, tests, image, CI, compose and `fly.toml`; and the dispatcher in the backend. Deployed on `openbot-vm` (2026-12-06): the worker, exposed at `https://latex.rayume.com` through a Cloudflare Tunnel, and the dispatcher, with deploy files in [`backend/deploy/`](../../../backend/deploy/), storing PDFs in Cloudflare R2; and the live preview, `POST /renders/live` in the API, which passes the editor's LaTeX to the worker**. Development compiles on the VM too: nothing runs Tectonic on a laptop. Threats it answers: [`../../security/README.md`](../../security/README.md#1-latex-injection). Stored renders' contract: [`../endpoints/renders.md`](../endpoints/renders.md).

## Why it isn't a route in the web app

| Problem | Why it blocks production |
|---------|--------------------------|
| Raw LaTeX | Code mode sends LaTeX the user wrote. It can't be escaped, and Tectonic reads any file the process can see: `\input{../.env}` would print our secrets into the PDF |
| Infinite loops | `\def\x{\x}\x` holds a CPU until the timeout; a few at once take the host down |
| Vercel can't run it | No Tectonic binary in the runtime, and its package bundle (fonts, classes, hundreds of MB) would be fetched again on every cold start into an ephemeral `/tmp` |

## Shape

One small service, the **compile sandbox**, does nothing but turn LaTeX into a PDF. It holds no secrets, has no outbound network and can only be called by our own servers. Two callers use it:

```mermaid
flowchart LR
  B["Browser<br/>(editor, Code mode)"] -- "tex, on each keystroke<br/>(bearer token)" --> L["FastAPI POST /renders/live<br/>(Render)"]
  L -- "POST /compile + token<br/>via latex.rayume.com" --> T
  subgraph VM["openbot-vm (Docker)"]
    T["Cloudflare Tunnel<br/>latex.rayume.com"] --> S
    subgraph S["LaTeX worker<br/>(network_mode none)"]
      H["HTTP server<br/>cache, queue"] --> J1["bwrap jail<br/>tectonic"]
      H --> J2["bwrap jail<br/>tectonic"]
    end
    D["Render dispatcher<br/>(DB + R2 creds)"] -- "POST /compile + token<br/>(socket file worker.sock)" --> S
  end
  A["FastAPI<br/>(Render)"] -- "queue row" --> DB[("Postgres<br/>(Supabase)")]
  D -- "claim job" --> DB
  D -- "PDF" --> O[("R2 bucket<br/>rayume-renders")]
  A -- "GET /files/token" --> O
```

- **Live preview** (the editor, Code mode): synchronous. The browser posts the document to the API's `POST /renders/live` ([`renders.md`](../endpoints/renders.md#live-preview)), which checks the bearer token and the user's rate and passes it to the sandbox, under `next dev` as in production. The target is the ~200 ms we measured locally, plus the hops to the API and through the tunnel. It goes through the API rather than a Next.js route on Vercel so the user's token is checked where it's issued, and `COMPILE_TOKEN` stays with the API instead of being copied to Vercel with `JWT_SECRET`.
- **Stored renders** (downloads, the PDF a resume version keeps): asynchronous, exactly as [`renders.md`](../endpoints/renders.md) describes. The difference is in who compiles. The process that claims queued rows holds the database and storage credentials, so it must not run TeX. It becomes a **dispatcher** that calls the same sandbox and uploads what comes back.

The sandbox never sees a database URL, a storage key or a user id it could act on. Whatever a malicious document manages to read inside it, there is nothing there worth reading.

## Isolation, layer by layer

A container per compile (what [security](../../security/README.md#defence-2-compile-in-a-sandbox) first sketched) costs 300–800 ms to start, too slow for typing. The same guarantees come from layers that cost a few milliseconds per compile:

| Layer | What it is | Stops |
|-------|------------|-------|
| Container | No network, a read-only root, no capabilities, seccomp and AppArmor (see [Deploy](#deploy)). On Fly, the unused alternative, the machine's own Firecracker VM instead | Escaping onto the VM or our other services |
| No secrets | The service's environment holds only `COMPILE_TOKEN`; no DB, no storage, no API keys | Leaking anything through `\input{/proc/self/environ}` or a file read |
| No egress | Outbound network blocked; the bundle is baked into the image and Tectonic runs with `-C` (only cached) | Sending stolen data out, downloading payloads |
| Per-compile jail | Each compile runs under `bwrap` (bubblewrap) in fresh namespaces: only its own job directory (read-write, `noexec`) and the bundle (read-only) are visible, with `/` and `/dev` read-only; no network namespace; a new PID namespace; a seccomp filter that refuses the namespace and mount calls bwrap itself needed | One user's compile reading another user's resume from a neighbouring job directory; a compiler exploit using the jail's setup calls against the kernel |
| Tectonic flags | `--untrusted` (shell escape and other known-insecure features off) | `\write18`, `-Z shell-escape` style escapes |
| Limits | `prlimit` per compile: 20 s CPU, 512 MB memory, 64 processes, 10 MB output; `timeout -s KILL 25` wall clock | Infinite loops, memory and fork bombs, huge PDFs |
| Non-root | The server and every jail run as an unprivileged user, `no-new-privileges` | Using a TeX bug to gain privileges |

The escaper in [`tex.ts`](../../../frontend/app/[lang]/resumes/tex.ts) (and the backend's `tex_escape`) stays the main defence for text the app writes into LaTeX. For raw LaTeX from Code mode, the sandbox is the only defence, which is why the jail matters.

### One compile

```bash
# inside the sandbox, per request; $JOB is a fresh directory, or the session's warm one (below)
timeout -s KILL 25 prlimit --cpu=20 --as=536870912 --nproc=64 --fsize=10485760 \
  bwrap --unshare-all --die-with-parent --new-session --clearenv \
        --ro-bind /opt/tectonic /opt/tectonic \
        --bind "$JOB" /job --chdir /job \
        --dev /dev --remount-ro /dev --remount-ro / \
        --setenv HOME /job --setenv TMPDIR /job --setenv TECTONIC_CACHE_DIR /opt/tectonic/cache \
        --seccomp "$FILTER_FD" \
        /opt/tectonic/bin/tectonic -X compile main.tex --untrusted -C --keep-intermediates
```

`--unshare-all` includes the network namespace, so the jail has no network even if the machine's firewall were misconfigured. Tectonic is a static binary, so the jail has no `/usr`, `/lib`, `/etc` or `/tmp`.

## Keeping it fast

The local route got from ~260 ms to ~177 ms per new input, and ~3 ms for repeats, without changing a pixel (see the perf commit in [#16](https://github.com/PUCTech/rayume/pull/16)). All of that carries over:

| Technique | In the sandbox |
|-----------|----------------|
| Kept `.aux`, so Tectonic only reruns TeX when references change | A warm job directory per editing session: the route sends a `session` (an opaque id it derives from the resume and user, never shown to the sandbox as either). Directories expire after 10 idle minutes; each is only ever bound into that session's jails |
| Cache of recent inputs | In-memory LRU keyed by `sha256(template, tex, body, bundle digest)`. The key holds no user data, so two users sending the same text share a hit, which is harmless: same input, same PDF |
| One compile per session at a time | A queue per session; a newer request for a session replaces one still waiting (the editor already sends at most one in flight) |
| Bundle and formats ready | The image build compiles every template once, which fills the bundle and format caches. No first-request download, no 1 s format build |

One keystroke, new input, is **about 0.3 s**: the hop to the API, the tunnel, ~180 ms of compile (+ ~5 ms jail), back, and drawing. Repeats skip the compile.

## API

`POST /compile` is the sandbox's only route, plus `GET /health`. `/health` reports a real compile: a background thread compiles a tiny document every 60 seconds (`HEALTH_EVERY`) as a fresh job, never from the result cache, and `/health` answers `200` while the last good one is under 150 seconds old (`HEALTH_STALE`), else `503 {"status":"not compiling"}`. Both slots busy counts as working. The server runs the first one before it starts listening. Requests never start a compile, so the open route costs nothing to call.

```http
POST /compile
Authorization: Bearer <COMPILE_TOKEN>
Content-Type: application/json

{ "template": "classic", "tex": "\\documentclass...", "body": null, "session": "b1946ac9..." }
```

| Field | Rules |
|-------|-------|
| `template` | One of the template files baked into the image, else `400` |
| `tex` | Up to 100,000 characters |
| `body` | Optional replacement `body.tex`, up to 100,000 characters |
| `session` | Optional, 16–64 hex characters; without it the compile gets a fresh directory |

| Response | When |
|----------|------|
| `200 application/pdf` | Compiled (or cached) |
| `422 text/plain` | LaTeX error: only Tectonic's `error: file.tex:LINE: message` lines, never the transcript (a transcript can echo file contents) |
| `413` / `429` | Input too large / the machine's compile slots are full |
| `401` | Missing or wrong token |

The token is shared by the API (for the live preview), the dispatcher and the production check: environment variables on the Render service and in `dispatcher.env`, and the repo secret `LATEX_WORKER_TOKEN`. `POST /renders/live` is the browser's only door, which keeps auth and rate limits in one place: per user, 10 compiles a second, burst 20 (`LIVE_PREVIEW_PER_SECOND`, `LIVE_PREVIEW_BURST`), counted in the API process.

## Image

[`latex-worker/Dockerfile`](../../../latex-worker/Dockerfile) builds the container. Build from the repo root, since the templates come from `frontend/resumes`.

- Base `debian:trixie-slim`, pinned by digest (bubblewrap 0.12). The bubblewrap version wasn't the cause of the jail failure, despite the first reading: the jail never bound `/lib64`, so the ELF interpreter of a dynamically linked binary was missing (ENOENT, reported as `execvp` failing). Tectonic is static, so the compile never needed it; the probes did. Trixie stays as the newer base. `bubblewrap`, `util-linux`, `python3`. User `tex` (10001).
- Tectonic 0.17.0 in `/opt/tectonic/bin`, its checksum checked against the GitHub release digest.
- The bundle and format caches are filled at build time, with every template Rayume fills and [`warm/body.tex`](../../../latex-worker/warm/body.tex), a sample body using the features the builder writes. The server runs Tectonic with `-C`, so a font missing from the cache fails the compile. The warm-up sample is what fetches them: it found the italic font missing when the first version warmed only the templates.
- The allow-list is what the image holds: `frontend/resumes/*.tex` and `frontend/resumes/overleaf/*.tex`, so a template added there is accepted once the image is rebuilt.
- Each template set by hand is also compiled once per editor setting: every font, type size and margin in [`frontend/resumes/setup.json`](../../../frontend/resumes/setup.json), written into it by [`warm/variants.py`](../../../latex-worker/warm/variants.py) as the editor's `styled` ([`tex.ts`](../../../frontend/app/[lang]/resumes/tex.ts)) does. So the live preview finds each font's OpenType files and each size's class files offline. The imports in `overleaf/` compile at each of the editor's sizes, plus their own when the editor doesn't offer it (9 pt, say), since some of their fonts have a file per size; the other settings use files already cached. That is 215 compiles (12 hand-set templates × 11, then 27 imports at 3 sizes and 2 of them at their own too), `WARM_JOBS` (4) at a time, sharing one cache. One of the 12 hand-set files, `dtu-sample-resume`, is out of the gallery (`RETIRED`) but still in the image. A setting added to `setup.json` is cached by the next image build; the image must be rebuilt (and the VM updated) before the editor offers it in production.
- Templates use OpenType fonts only (`fontspec`, or XeTeX's default Latin Modern). Tectonic is XeTeX, and a Type 1 font package (`mathptmx`, `helvet`...) has no ć, š or ł: the letter drops with only a `Missing character` line in the log, which is never returned (issue #175). `test_no_template_uses_a_type1_text_font` guards it. Classic and modern use TeX Gyre Termes and Heros, the same files as the Times and Helvetica settings, so the cache already has them.
- Stages: `base`; `test` (pytest and the tests, for CI); `runtime`, the last stage and so the default target, which is what gets published.

### Seccomp and AppArmor

The container runs with two profiles, never `unconfined` and never `--privileged`:

- **Seccomp** ([`latex-worker/seccomp.json`](../../../latex-worker/seccomp.json)): Docker's default (moby/profiles, `seccomp/default.json` at a0fa708) with one change. `clone`, `unshare`, `mount`, `umount2` and `pivot_root` are allowed unconditionally. The default allows `unshare`, `mount`, `umount2` and namespace `clone` only with `CAP_SYS_ADMIN`, and blocks `pivot_root`; the container drops every capability, so the jail was blocked (CI: `No permissions to create new namespace`). `ptrace` and the `process_vm_*` calls are removed. [`test_seccomp.py`](../../../latex-worker/tests/test_seccomp.py) checks the shape.
- **AppArmor** ([`latex-worker/apparmor/latex-worker`](../../../latex-worker/apparmor/latex-worker)): the runner (and Ubuntu 24.04 and later) sets `kernel.apparmor_restrict_unprivileged_userns=1`, which denies a user namespace to any process whose profile doesn't grant `userns`. Docker's default profile doesn't. This profile is Docker's default rule for rule (its blocks on `/proc` and `/sys` writes and its signal rules included, plus signals from `runc`, which has its own profile on Ubuntu 24.04 and later) with two changes: it grants `userns` and `pivot_root`, and instead of `deny mount` it allows only what bubblewrap does. New filesystems may be `tmpfs` or `devpts` only, plus bind mounts, remounts and the `rslave`/`rprivate` propagation changes. No `proc`, `sysfs`, `cgroup`, `mqueue` or `fuse`. CI checks both directions inside the container: a `tmpfs` mounts, an `mqueue` doesn't. It must be loaded on the host first: `sudo apparmor_parser -r -W latex-worker/apparmor/latex-worker`.
- **The jail's own filter**: the five calls above are allowed in the container because bwrap needs them to build the jail. Nothing inside the jail needs them, so bwrap loads a second filter right before it starts Tectonic (`--seccomp`, built by the server as classic BPF). It refuses `unshare`, `mount`, `umount2`, `pivot_root`, `setns` and `clone` with any namespace flag (`EPERM`), answers `clone3` with `ENOSYS` (its flags sit behind a pointer the filter can't read; libc falls back to `clone`), and kills any call from a non-x86-64 ABI. Threads and plain forks still work.

The user namespace these grant is the price of the jail: a kernel exposure a non-jail container wouldn't have. The mitigations are the ones the profiles don't lift: no capabilities outside the user namespace, a read-only root, the other seccomp rules, and the jail itself. CI proves the combination on the runner, and proves the default profile blocks the jail.

### Container and CI

The container runs as on the VM: uid 10001, read-only root, a `noexec` tmpfs for `/tmp`, `cap_drop: ALL`, `no-new-privileges`, the seccomp profile, 2 GB of memory, 1.5 CPUs, 128 pids and no network (`--network none`, served on a socket file). CI checks that its only interface is `lo`. CI ([`latex-worker.yml`](../../../.github/workflows/latex-worker.yml), on changes to `latex-worker/` or `frontend/resumes/`) builds the test stage, with its layers kept in the Actions cache so an unchanged bundle is not rebuilt, and starts the server in it. It then runs the unit, security and probe tests inside that running container (the payload tests over HTTP, the jail probes in-process), builds the runtime image, scans it with Trivy (a critical CVE that has a fix fails the job) and checks that it serves `/health`. Pushes to main also publish `ghcr.io/puctech/rayume-latex-worker`, tagged with the commit SHA and `latest`. Only the publish job has `packages: write`; every action is pinned by commit SHA.

Not pinned yet: the Debian packages, by version. The base image is pinned by digest.

### Local

The root [`compose.yaml`](../../../compose.yaml) runs the same container, built from source, beside the dispatcher under `--profile render` ([`backend/README.md`](../../../backend/README.md#running-everything-in-docker-optional)). It keeps every limit above except the network: instead of `none` it joins an `internal` network shared with the dispatcher only, so it is reachable over HTTP and still has no egress. Its `COMPILE_TOKEN` is a fixed local value in the compose file.

It compiles on x86-64 hosts only. On Apple silicon the image runs under emulation, which can't create user namespaces even with AppArmor and seccomp unconfined (tested on Colima), so bwrap fails and every compile returns `422`. An arm64 image would also need an arm64 version of the jail's filter, which kills every non-x86-64 call.

### Deploy

On the VM the worker runs under [`latex-worker/deploy/compose.yaml`](../../../latex-worker/deploy/compose.yaml). Nothing in the repo installs Docker or opens a port. The steps below are what the compose file expects; what is deployed is listed after them.

1. Copy the two examples and fill them in (both copies are git-ignored): `.env.example` → `.env`, with the absolute path of `latex-worker/seccomp.json`; `latex-worker.env.example` → `latex-worker.env`, with a fresh `COMPILE_TOKEN` (32+ random characters). The container reads only `latex-worker.env`.
2. In `latex-worker/deploy`, make the socket's directory, owned by the worker's uid: `mkdir -p run && sudo chown 10001:10001 run`.
3. Still there: `docker compose up -d`.
4. Check it answers: `curl --unix-socket run/worker.sock http://latex-worker/health`. The dispatcher on this VM uses `RENDER_WORKER_URL=unix:<absolute path>/run/worker.sock`.

What the compose file guarantees: an init as PID 1 (`init: true`), which reaps the orphans bwrap leaves (without it they stay as zombies, count toward each compile's `--nproc`, and after about 50 compiles every compile fails at once, as production did on 2026-12-13; CI checks no zombie is left after its tests), uid 10001, a read-only root, a `noexec` `/tmp`, no capabilities, `no-new-privileges`, the seccomp profile, 2 GB with a 2 GB swap limit, 1.5 CPUs, 128 pids and `network_mode: none`. The container has no interface but loopback, so a compile that escapes the jail can't reach this VM's other services or the internet. The server listens on `run/worker.sock` (mode `0666`, like a loopback port: the token decides).

**As deployed (2026-12-06, approved by Raul):** the worker runs on `openbot-vm` from `~/rayume-latex-worker`, which holds only what's machine-specific: `.env`, `latex-worker.env`, `run/`, `update.sh` and `update.log`. Everything else comes from the clone in `~/rayume-latex-worker/src`: the compose file (run with `--project-directory ~/rayume-latex-worker`), `seccomp.json` (the path in `.env`) and the AppArmor profile, installed at `/etc/apparmor.d/latex-worker` so it loads again after a reboot. The copies used before 2026-12-13 are in `old-copies-20261213/`.

**Who controls the VM (checked 2026-12-13).** Everything runs as the user `raul` (uid 1000), and `raul` is **root without a password**: `sudo -l` shows `(ALL) NOPASSWD: ALL`, and `raul` is also in the `docker` group (which is root-equivalent on its own). So:

- Whoever has `raul`'s SSH key (`ssh openbot`, through Cloudflare Access) is root on the VM, and can read every secret on it: `latex-worker.env`, `dispatcher.env` (the production database URL and the R2 key) and the GHCR token.
- `update.sh` comes from `main` and runs every 10 minutes as `raul`, so **merging to `main` is running code as root on the VM**. The same holds for both compose files (a merged `privileged: true` or a mount of `/` takes effect within 10 minutes). Review changes to `latex-worker/deploy/` and `backend/deploy/` as production root access.
- The script uses `sudo` for one thing: reinstalling and reloading the AppArmor profile when it changes. Narrowing the rule to that is an open item ([`security-vm-root-access.md`](../../todo/security-vm-root-access.md)).
- The container's own walls don't change: a compile that escapes TeX still lands as uid 10001 in a container with no network, no capabilities, seccomp and AppArmor. The host user's rights matter only to someone who already has that user.

- **Image:** `ghcr.io/puctech/rayume-latex-worker:latest`, the image CI publishes after its tests pass on main (`LATEX_WORKER_IMAGE` in `.env`). The package is private, so the VM user that runs compose logs in once: `docker login ghcr.io -u <github user>`, with a classic token that has `read:packages` (authorized for the PUCTech org if it uses SSO). That user is in the `docker` group, so compose needs no sudo. **As found on 2026-12-13**, the token in `raul`'s `~/.docker/config.json` (also in `gh`'s `~/.config/gh/hosts.yml`) is a classic PAT with `admin:org`, `delete_repo` and `write:packages`, far more than `read:packages`; replacing it is in [`security-vm-root-access.md`](../../todo/security-vm-root-access.md). A login made with `sudo docker login` lands in `/root/.docker/config.json`, which `raul`'s cron never reads: that was why the first pulls failed with `unauthorized`.
- **Update:** automatic. `raul`'s crontab runs [`latex-worker/deploy/update.sh`](../../../latex-worker/deploy/update.sh) every 10 minutes:
  ```
  */10 * * * * /home/raul/rayume-latex-worker/update.sh >> /home/raul/rayume-latex-worker/update.log 2>&1
  ```
  Each run pulls `main` into the clone (fast-forward only), reloads the AppArmor profile with `sudo` if the repo's copy changed, pulls both images from GHCR and runs `docker compose up -d` for the worker and the dispatcher (a container restarts only when its image or config changed), prunes replaced images, replaces its own copy with the repo's version and keeps the log to 2,000 lines. A lock stops two runs overlapping. So a merge to `main` reaches the VM within about 10 minutes of CI publishing the image, with nothing to do by hand, including changes to either compose file, `seccomp.json`, the AppArmor profile and the script itself. Only the env files and the crontab line are set by hand. The VM pulls rather than GitHub pushing, so GitHub holds no SSH key and the VM opens no port. Because of this, a merged change to a compose file changes the containers' privileges on the VM: review those files as production config. A rollback pins `LATEX_WORKER_IMAGE` (or `DISPATCHER_IMAGE`) to an earlier commit's SHA tag in that folder's `.env`.
- **Exposed** at `https://latex.rayume.com` through the VM's existing Cloudflare Tunnel, whose ingress rule points at the socket file (`unix:/home/raul/rayume-latex-worker/run/worker.sock`). The container keeps `network_mode: none`, the VM opens no port, and every `/compile` needs the bearer `COMPILE_TOKEN`. `/health` is open.
- **Callers** off the VM (the API on Render, for the live preview) use `RENDER_WORKER_URL=https://latex.rayume.com` and the token from `latex-worker.env`. The dispatcher is on the VM and uses the socket instead.

**The dispatcher on the VM.** Files in [`backend/deploy/`](../../../backend/deploy/): `compose.yaml`, `.env.example`, `dispatcher.env.example`. It runs from the same clone (`~/rayume-latex-worker/src/backend/deploy`), pulling `ghcr.io/puctech/rayume-backend` ([`backend/Dockerfile`](../../../backend/Dockerfile), published by the `publish` job in [`backend.yml`](../../../.github/workflows/backend.yml) on pushes to main that touch `backend/`, tagged with the commit SHA and `latest`; `DISPATCHER_IMAGE` in `.env` picks the tag; `latest`, so `update.sh` above updates it within 10 minutes of CI publishing). Until 2026-12-13 it ran `rayume-dispatcher:local`, built by hand on 2026-12-06, which no job updated: PDF exports used render code four commits behind the live preview's. `update.sh` (above) keeps it and its compose file current. The package is private, so the VM needs `docker login ghcr.io` once, with a token that has `read:packages`. It runs as uid 10001 (the worker's: the socket directory is `0700`), with a read-only root, no capabilities, `no-new-privileges` and 512 MB. It mounts the worker's `run/` directory and sets `RENDER_WORKER_URL=unix:/run/latex-worker/worker.sock`. It keeps egress, which it needs for Postgres and R2. The pooler URL goes in `DATABASE_URL` (Supabase's direct host is IPv6-only and Docker's default network has none).

1. In `backend/deploy`: `cp .env.example .env` (set `LATEX_WORKER_RUN` to the worker's `run/` directory) and `cp dispatcher.env.example dispatcher.env` (set `DATABASE_URL`, the same `COMPILE_TOKEN` as the worker, the `R2_*` values, `DISPATCHER_HEARTBEAT_URL`, the Better Stack heartbeat's URL, and `RENDER_LOGS_URL` / `RENDER_LOGS_TOKEN`, the Better Stack log source that charts each render's outcome and time). Both copies are git-ignored.
2. `docker login ghcr.io`, then `docker compose pull && docker compose up -d`.
3. `docker compose logs -f` shows `dispatcher started`.

**Cleanup:** once a day, and each time it starts, the dispatcher deletes old rows ([what and when](../../database/README.md#cleanup)); its log says how many. By hand: `python -m backend.cleanup`.

**Updating:** nothing to do: `update.sh` pulls and restarts the dispatcher too (**Update** above).

### Dev stack

Development renders run on the same VM as production but share nothing with it (2026-12-13). A dispatcher on a laptop used to compile on the production worker, with production's token, and when nobody started it, onboarding's PDF waited 90 s and failed. [`backend/deploy/dev/compose.yaml`](../../../backend/deploy/dev/compose.yaml) runs, from `~/rayume-dev`:

- `rayume-dev-postgres`: the team's shared dev database, on the VM's loopback only (`127.0.0.1:5433`).
- `rayume-dev-latex-worker` and `rayume-dev-dispatcher`: they *extend* production's two compose files, so the sandbox's limits can't drift apart. The worker has its own token (`latex-worker.env`) and socket (`run/`); the dispatcher reaches it through that socket.
- `migrate` (profile `tools`): `alembic upgrade head` with main's image.

`~/rayume-dev` holds `.env` (`LATEX_WORKER_SECCOMP_PROFILE`, and `LATEX_WORKER_RUN` pointing at `~/rayume-dev/run`), `dev.env` (the Postgres password, `DATABASE_URL`, the dev `COMPILE_TOKEN` and the dev R2 bucket) and `latex-worker.env`, all `0600`. `update.sh` keeps it current with production's (`RAYUME_SRC` is the clone's path, which the `extends` need: compose resolves them from the project directory): pull, `up -d`, then migrate, so **the dev database follows main's schema**. A branch with a new migration runs against a local database until it merges.

Laptops reach the database through the tunnel as `db-dev.rayume.com` (ingress `tcp://localhost:5433` in `/etc/cloudflared/config.yml`; a proxied CNAME to the tunnel; the Access application's `Team` policy lists who may connect). PDFs go to their own R2 bucket, `rayume-renders-dev`, with a token for that bucket only (Object Read & Write), which the laptop's API reads too for `/files/{token}`. Its 90-day expiry rule on `renders/` is set in the dashboard, since that token can't. It also holds the imported templates' sample PDFs under `templates/` (see [`GET /templates/{slug}/pdf`](../endpoints/templates.md#get-templatesslugpdf)), so the dev gallery needs those R2 values too.

**Using it from a laptop:**

1. Ask Raul to add your email to the Access policy, and for the dev Postgres password and the dev R2 values.
2. `brew install cloudflared`, then keep this running (again after each reboot); the first time it opens the browser for a one-time code:
   `cloudflared access tcp --hostname db-dev.rayume.com --url localhost:5433`
3. In `backend/.env`: `DATABASE_URL=postgresql+psycopg://rayume:<password>@localhost:5433/rayume` and the four `R2_*` values with `R2_BUCKET=rayume-renders-dev`. Don't run a dispatcher: the VM's drains this database.
4. For the live preview (the editor, the gallery with your resume in it, `/home`), set `RENDER_WORKER_URL=https://latex.rayume.com` and its `COMPILE_TOKEN` too: the dev worker only has a socket, so a laptop's previews compile on production's worker, which keeps nothing.
5. Restart the API. Renders compile with `main`'s backend code and templates, not your branch's: a template added on a branch answers `404` until it merges and the VM pulls the image (about 10 minutes).

The Fly option stays in the repo: [`latex-worker/fly.toml`](../../../latex-worker/fly.toml) builds the same image for Fly's `gru` region, with one `shared-cpu-2x` machine of 1 GB and `min_machines_running = 1`. There Fly's VM is the isolation and the seccomp profile does not apply, so the jail is the only guard.

## As built: the server

[`latex-worker/server`](../../../latex-worker/server): standard library only, one file. Where it differs from the design above, this section is the one that holds.

- **Jail.** Every compile is `timeout`, then `prlimit`, then `bwrap --unshare-all --clearenv`, then Tectonic with `--untrusted -C`. `--clearenv` is required: without it bwrap passes the server's environment into the jail, and `/proc/self/environ` shows `COMPILE_TOKEN` (found in review, checked on the test VM).
- **No `/proc` in the jail.** Docker masks parts of `/proc`, and the kernel refuses a fresh procfs in a user namespace under a masked one, so `--proc` fails in the container. The jail doesn't need `/proc`, and without it a compile can't see the server's own process (its environment holds the token).
- **Connections.** One thread per open connection, at most 32 (`MAX_CONNECTIONS`). Connection 33 gets `503` at once, without a thread. A client that stalls before finishing its request is dropped after 10 s (`HEADER_TIMEOUT`), which frees its slot.
- **Sessions.** At most 256 warm session entries (`MAX_SESSIONS`). With the table full and nothing idle for 10 minutes, a new session gets `429 busy`.
- **Listen address.** `127.0.0.1` by default. `--host` is the only way to listen elsewhere; the image's default command passes `--host 0.0.0.0` (Fly needs a port). `--socket PATH` serves on a socket file instead, which is what the VM's compose file uses.
- **Never follows the job directory.** A compromised compile can leave links and FIFOs in its directory, and the server runs outside the jail. It writes inputs by removing the old name and creating it with `O_EXCL | O_NOFOLLOW`, and reads `main.pdf` with `O_NOFOLLOW | O_NONBLOCK`, regular files only. A link to another session's PDF is never read or written through.
- **Session size.** After every session compile the PDF is deleted (it's already read and cached), and if what's left passes 1 MB (`SESSION_BYTES`) the whole directory goes. 256 sessions then hold at most 256 MB of the 512 MB `/tmp`. A single compile can still write up to the tmpfs while it runs, for at most its 25 s.
- **Limits.** `--nproc` sets the process limit per compile (default 64, range 16–8192). Every thread of the uid counts against it, so a uid that runs other services needs a higher value. Compile slots: `COMPILE_SLOTS` (default 2, range 1–16).
- **Environment.** `COMPILE_TOKEN` (required, 32+ characters), `PORT` (8080) and `COMPILE_SLOTS` (2). Nothing else.
- **Tests** ([`latex-worker/tests`](../../../latex-worker/tests)). Unit tests with a fake compile cover the token, the limits, the allow-list, error filtering, the cache, sessions, the connection and session caps, timeouts and the jail command. Real tests run the real jail and bundle: jail probes for `/etc/passwd`, `/proc/self/environ`, a neighbouring session, `/home`, `$HOME`, `/var/lib/openbot`, the network, system folders, creating a namespace and running a program the compile wrote; a real resume's session staying under its cap; and every payload in the attack table, sent as `POST /compile`. With `LATEX_WORKER_URL` and `LATEX_WORKER_TOKEN` set, the payload tests go to a running server (CI runs the container this way from 1b on).

## Rollout

1. **Done:** `latex-worker/`, in three stacked PRs: **1a** the server and tests; **1b** the image and its CI workflow; **1c** the deploy files for this VM (`compose.yaml`, plus `fly.toml`).
2. Security tests: every payload in the [attack table](../../security/README.md#1-latex-injection), sent as raw `tex`, must fail to read files (`\input{/etc/passwd}`, `\input{/proc/self/environ}`, a neighbouring job's `main.tex`) and stop within the limits. Run them in CI against the image.
3. **Built:** the live preview in production, as `POST /renders/live` in the API (not a route on Vercel, see [Shape](#shape)): it calls `RENDER_WORKER_URL` with `COMPILE_TOKEN`. Needs both set on the Render service, and the worker image rebuilt with the editor's fonts (see [Image](#image)).
4. **Done (PR 3, `feat/render-dispatcher`):** the dispatcher for stored renders. It claims queued rows, calls `POST /compile` with the shared token, stores the PDF and sets the row `ok` or `failed`. See [The dispatcher](#the-dispatcher) below.
5. **Done (2026-12-06):** the worker on `openbot-vm`, exposed at `https://latex.rayume.com` through the Cloudflare Tunnel; the PDFs in a private R2 bucket (`rayume-renders`, 90-day lifecycle rule); the dispatcher's deploy files, running on the same VM through the worker's socket. See [Deploy](#deploy).
6. **Built:** the VM pulls the private GHCR image every 10 minutes from cron instead of building it (see **Update** under [Deploy](#deploy)).
7. **Built:** [`worker-health.yml`](../../../.github/workflows/worker-health.yml) checks production's `https://latex.rayume.com/health` every 5 minutes; at :07 and :37, daily, after deploys and on PRs that change the checks or `warm/variants.py`, it also runs [`latex-worker/smoke.py`](../../../latex-worker/smoke.py), which needs the worker's token as the repo secret `LATEX_WORKER_TOKEN`. It checks that a missing or wrong token gets `401`, that every template compiles (the hand-set ones uncached), that every `setup.json` setting compiles on every hand-set template (so a stale image fails it; so does a PR that adds templates, until it is merged and the VM has pulled the image), that a LaTeX error is a `422` with only error lines, and that `\input{/etc/passwd}` fails. Compiles go one at a time, leaving the other slot to the live preview. The same workflow now checks the API signed in, the dispatcher and the site too, and alerts through an `incident` issue: see [`smoke-tests.md`](smoke-tests.md). The API check wakes the free instance (about half of each hour awake, inside the free 750 hours a month). The infinite loop, the output flood and the jail probes stay in CI, since they hold a slot for 25 s or need the container. It lives in GitHub, not the API, because the API is on Render's free plan and sleeps after 15 idle minutes.

## Open questions

- **Where the dispatcher lives: resolved.** Its own process, `uv run python -m backend.dispatcher`, not a loop in the API. The API only queues and reports; a compile that takes seconds must not hold a request worker, and the dispatcher needs the database and storage credentials, which the API doesn't need to run TeX. Several dispatchers can run side by side: claims use `FOR UPDATE SKIP LOCKED`.
- **In-browser compiling** ([BusyTeX](https://texlyre.github.io/texlyre-busytex), WebAssembly) could take over the live preview later, with no server and nothing to attack. It's slower per compile and an alpha library; prototype it before choosing. The sandbox would still produce the stored PDF, the source of truth.
- **User namespaces on Fly:** `bwrap` run by a non-root user needs unprivileged user namespaces. The VM allows them through the AppArmor profile; Firecracker machines usually do, but check before moving there.
- **Vercel Sandbox** (per-use microVMs) instead of Fly: no machine to run, but a VM start per compile or session. Measure it against the latency budget.

## The dispatcher

[`backend/src/backend/dispatcher.py`](../../../backend/src/backend/dispatcher.py), with [`compile_client.py`](../../../backend/src/backend/compile_client.py) for the call and [`latex.py`](../../../backend/src/backend/latex.py) for the text.

1. **Claim.** `SELECT ... WHERE status = 'queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED`, then `running`, committed at once. Several dispatchers never take the same row.
2. **Build.** `latex.build_body` turns the version's `content` into `body.tex`; the template's own `tex_source` is the main document. Every string goes through `tex_escape` first. The version's font, size and margins are written into it (`latex.styled`). Every template Rayume fills defines the macros the builder writes (`\resheader`, `\ressection`, `\role`) in its own style and `\input{body}`s; any other template fails with "can't be rendered yet" before anything is sent. A version with hand-written LaTeX (`content.tex`) is sent as it is, with no body.
3. **Compile.** `POST {RENDER_WORKER_URL}/compile` (an `http://` URL, or `unix:/path/to/worker.sock`) with `{template, tex, body}` and `Authorization: Bearer COMPILE_TOKEN`, under `RENDER_TIMEOUT_SECONDS` (default 40). It sends no `session`. The worker's own kill is at 25 s, so the dispatcher's timeout is longer. The dispatcher refuses to start without `RENDER_WORKER_URL` and a 32+ character `COMPILE_TOKEN`.
4. **Outcome.**

| Worker answer | Row | User sees (first line of `error`) |
|---------------|-----|-----------------------------------|
| `200` PDF | `ok`, `file_url` set | (none) |
| `422` | `failed` | "The LaTeX didn't compile. Check the resume's text and try again." |
| `413` | `failed` | "The resume is too long to render." |
| `429` (slots full) | back to `queued`, next poll tries again | (none) |
| timeout | `failed` | "The render timed out. Try again." |
| storage `put` fails | `failed` | "The PDF couldn't be saved. Try again." |
| connection error, other status | `failed` | "The renderer is unavailable. Try again later." |
| no builder for the template | `failed` | "This template can't be rendered yet." |
| anything else | `failed` | "The render failed. Try again." |

The rest of the `error` column holds the worker's error lines (`422`) or the status code: the database keeps them, the API never returns them.

5. **Stale rows.** A row still `running` after `RENDER_STALE_SECONDS` (default 300; measured on `updated_at`, which the claim bumps) goes back to `queued`, checked on every pass. Idle passes wait up to `RENDER_POLL_SECONDS` (default 1) on a `LISTEN renders` connection: the API runs `NOTIFY renders` in the transaction that queues a render, so the dispatcher starts it as soon as that commits. The timeout stays as the fallback for a missed notification or a dropped listener, which reconnects on the next pass (with no listener at all it just sleeps).
6. **Logs.** Each outcome is a `logs` row (`render.ok`, `render.layout_error`, `render.timeout`, ...) with the user id, the render id, kind, template slug and status code. Never resume text, LaTeX, the worker's lines, the token or a storage key.

**Storage** is behind one interface ([`storage.py`](../../../backend/src/backend/storage.py)): `put(key, bytes)` and `get(key)`. With `R2_BUCKET` set (plus `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`), PDFs go to the private Cloudflare R2 bucket `rayume-renders`; otherwise to local disk (`RENDER_STORAGE_DIR`, dev and tests). Keys are `renders/<render id>.pdf` (a lowercase uuid); anything else is refused, so a key can't leave the root. The bucket's lifecycle rule deletes `renders/` after 90 days (`RENDER_RETENTION_DAYS`). The API reads the bytes back through `GET /files/{token}`.

**Signed URLs.** The render response's `url` is `API_PUBLIC_URL/files/<token>`, where the token is `<render id>.<expires>.<HMAC-SHA256>` under `FILE_URL_SECRET`, valid for `FILE_URL_TTL_SECONDS` (300). `API_PUBLIC_URL` sets the base. The response carries `Cache-Control: private, no-store`. `GET /files/{token}` looks the render up by id, so the storage key never leaves the server. Every failure is the same 404.
