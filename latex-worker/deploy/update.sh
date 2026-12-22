#!/bin/sh
# Keeps openbot-vm in step with main, every 10 minutes from raul's crontab (render-worker.md, "Update"):
#   */10 * * * * /home/raul/rayume-latex-worker/update.sh >> /home/raul/rayume-latex-worker/update.log 2>&1
# Runs from a copy at ~/rayume-latex-worker/update.sh, which this script replaces with the repo's version.
# Everything comes from the clone in ./src: the worker's compose file, seccomp and AppArmor profiles, the
# dispatcher's compose file, and both images from GHCR. A container restarts only when something changed.
set -u
ROOT=/home/raul/rayume-latex-worker
SRC=$ROOT/src
cd "$ROOT" || exit 1

# one run at a time: a slow pull must not overlap the next one
exec 9>"$ROOT/.update.lock"
flock -n 9 || exit 0

echo "== $(date -u +%FT%TZ)"
git -C "$SRC" pull -q --ff-only || echo "git pull failed, deploying what is checked out"

# AppArmor needs root; the profile reloads only when the repo's copy changed
if ! sudo -n cmp -s "$SRC/latex-worker/apparmor/latex-worker" /etc/apparmor.d/latex-worker; then
  sudo -n install -m 644 "$SRC/latex-worker/apparmor/latex-worker" /etc/apparmor.d/latex-worker &&
    sudo -n apparmor_parser -r /etc/apparmor.d/latex-worker && echo "apparmor profile reloaded"
fi

# the worker: the repo's compose file, with this folder's .env, latex-worker.env and run/
docker compose -f "$SRC/latex-worker/deploy/compose.yaml" --project-directory "$ROOT" pull -q &&
  docker compose -f "$SRC/latex-worker/deploy/compose.yaml" --project-directory "$ROOT" up -d

# the dispatcher, from its folder in the clone (its .env and dispatcher.env live there, git-ignored)
(cd "$SRC/backend/deploy" && docker compose pull -q && docker compose up -d)

# the shared dev stack, on a VM that has one (backend/deploy/dev/compose.yaml); its database follows main's schema
DEV=/home/raul/rayume-dev
if [ -f "$DEV/dev.env" ]; then
  # RAYUME_SRC: with a --project-directory, compose looks for `extends` files from there, not from its own folder
  dev() { RAYUME_SRC="$SRC" docker compose -f "$SRC/backend/deploy/dev/compose.yaml" --project-directory "$DEV" "$@"; }
  dev pull -q && dev up -d && dev run --rm -T migrate >/dev/null 2>&1 || echo "dev stack update failed"
fi

# images replaced by a pull, so the disk doesn't fill up
docker image prune -f >/dev/null

# the next run uses the repo's version of this script; mv swaps the file without touching this running one
if [ -f "$SRC/latex-worker/deploy/update.sh" ] && ! cmp -s "$SRC/latex-worker/deploy/update.sh" "$ROOT/update.sh"; then
  cp "$SRC/latex-worker/deploy/update.sh" "$ROOT/update.sh.new" && chmod +x "$ROOT/update.sh.new" &&
    mv "$ROOT/update.sh.new" "$ROOT/update.sh" && echo "update.sh replaced"
fi

# keep the log short
tail -n 2000 "$ROOT/update.log" > "$ROOT/update.log.tmp" 2>/dev/null && mv "$ROOT/update.log.tmp" "$ROOT/update.log"
