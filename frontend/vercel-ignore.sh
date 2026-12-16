#!/bin/sh
# Vercel's ignoreCommand: exit 0 skips the build, anything else builds.
# Skips when nothing under frontend/ that ships changed since the branch's last
# deploy, or, on a branch's first deploy, since main. Unsure (fetch or diff fails): builds.
set -- . ':!e2e' ':!*.test.ts' ':!*.test.tsx' ':!*.md' ':!playwright*.config.ts'

if [ -n "$VERCEL_GIT_PREVIOUS_SHA" ]; then
  git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- "$@"
else
  # Two-dot diff against main's tip: a branch behind main may build needlessly, never skip wrongly.
  git fetch --depth=1 origin main 2>/dev/null && git diff --quiet FETCH_HEAD HEAD -- "$@"
fi
