# The VM's user is passwordless root, and its GHCR token is over-scoped

> Kind: `security`. Found: 2026-12-13 by hand while making `openbot-vm` update itself, on `docs/vm-dispatcher-auto-update`.
> Blocks: nothing; but a leaked SSH key or a bad merge to `main` is root on the machine that holds the production database URL.

## What the VM does

- `raul` (uid 1000), who runs both containers and the update cron, has `(ALL) NOPASSWD: ALL` in sudoers and is in the `docker` group.
- `latex-worker/deploy/update.sh` runs from `main` as `raul` every 10 minutes and calls `sudo -n` to reload the AppArmor profile.
- The GHCR login in `~/.docker/config.json` (and `gh` in `~/.config/gh/hosts.yml`) uses a classic PAT with `admin:org`, `delete_repo` and `write:packages`.

## What the docs say

[`docs/backend/architecture/render-worker.md`](../backend/architecture/render-worker.md#deploy) (Who controls the VM) and [`docs/security/README.md`](../security/README.md) (The VM host) describe this as it is. Nothing says it's how it should stay.

## Proposed change

1. Replace the PAT with a classic token that has `read:packages` only, as `raul`: `echo <token> | docker login ghcr.io -u <user> --password-stdin`, and `gh auth login` with a token of the same scope (or log `gh` out: nothing on the VM needs it). Revoke the old one on GitHub.
2. Replace `NOPASSWD: ALL` with a rule for what `update.sh` needs, in `/etc/sudoers.d/rayume-update`: `raul ALL=(root) NOPASSWD: /usr/bin/install -m 644 /home/raul/rayume-latex-worker/src/latex-worker/apparmor/latex-worker /etc/apparmor.d/latex-worker, /usr/sbin/apparmor_parser -r /etc/apparmor.d/latex-worker, /usr/bin/cmp -s /home/raul/rayume-latex-worker/src/latex-worker/apparmor/latex-worker /etc/apparmor.d/latex-worker`. Keep a password for everything else. Check the VM's other services (it's `openbot-vm`) don't rely on the passwordless rule first.
3. Accept, and keep documented, that the `docker` group is root-equivalent and that merging `latex-worker/deploy/` or `backend/deploy/` changes the VM. A CODEOWNERS entry for those two folders would make that review explicit.
