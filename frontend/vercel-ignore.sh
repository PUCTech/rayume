#!/bin/sh
# Vercel's ignoreCommand: exit 0 skips the build, 1 builds; any other code fails the deploy.
# Skips when nothing under frontend/ that ships changed since the branch's last
# deploy, or, on a branch's first deploy, since main. Unsure (fetch or diff fails): builds.
set -- . ':!e2e' ':!*.test.ts' ':!*.test.tsx' ':!*.md' ':!playwright*.config.ts'

if [ -n "$VERCEL_GIT_PREVIOUS_SHA" ]; then
  git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- "$@" && exit 0
else
  # Vercel's clone may have no usable origin; the repo is public, so fetch by URL.
  # Two-dot diff against main's tip: a branch behind main may build needlessly, never skip wrongly.
  git fetch --depth=1 https://github.com/PUCTech/rayume.git main &&
    git diff --quiet FETCH_HEAD HEAD -- "$@" && exit 0
fi
exit 1
