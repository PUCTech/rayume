# LaTeX worker image. Build from the repo root:  docker build -f latex-worker/Dockerfile .
#
# Stages (the last one is the default target, so a plain build makes the runtime image):
#   base     the runtime: bubblewrap, Tectonic 0.17.0 (checksum checked), the bundle and format cache filled at build time
#   test     base + pytest and the tests; CI runs it as a running container and calls the tests in it
#   runtime  base, the image that gets published and deployed
#
# Run it with a seccomp profile (latex-worker/seccomp.json) and without capabilities; see render-worker.md.

# Pinned by digest: the index of debian:trixie-slim, as published on Docker Hub. Trixie, not bookworm: its
# bubblewrap (0.11) can bind /usr into the jail; bookworm's 0.8.0 can't (CI showed it), so the base is trixie.
FROM debian:trixie-slim@sha256:8aa5a7bf5a1955bddbe7d74fcdd0b91ab30e74362a8b73af672b0481b35b44a0 AS base

ARG TECTONIC_VERSION=0.17.0
# sha256 of tectonic-0.17.0-x86_64-unknown-linux-musl.tar.gz (the GitHub release digest)
ARG TECTONIC_SHA256=8533d07f9ccbd7a65824b9e0459041bca34af1eb33daba48f59215593753a3b7

RUN apt-get update \
 && apt-get install -y --no-install-recommends bubblewrap util-linux ca-certificates curl python3 \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -m -u 10001 tex

RUN mkdir -p /opt/tectonic/bin /opt/tectonic/cache /opt/tectonic/templates \
 && curl -fsSL -o /tmp/tectonic.tgz "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-x86_64-unknown-linux-musl.tar.gz" \
 && echo "${TECTONIC_SHA256}  /tmp/tectonic.tgz" | sha256sum -c - \
 && tar -xzf /tmp/tectonic.tgz -C /opt/tectonic/bin tectonic \
 && rm /tmp/tectonic.tgz

ENV TECTONIC_CACHE_DIR=/opt/tectonic/cache

# The templates Rayume fills and their support files (the worker copies the support files into every job)
COPY frontend/resumes/*.tex frontend/resumes/*.cls frontend/resumes/*.sty /opt/tectonic/templates/
COPY frontend/resumes/overleaf /opt/tectonic/templates/overleaf/

# Fill the bundle and format caches now: the worker runs Tectonic with -C (cached files only), so a missing
# font fails the compile. The sample body (copied over the templates' own body.tex) covers the features the body
# builder writes: italic and friends. It's copied after the templates, or the templates' body would replace it.
# The hand-set templates are also compiled once per editor setting (font, type size, margins: frontend/resumes/setup.json,
# written in by warm/variants.py as the editor's styled does), so the live preview finds every font and size.
# The Overleaf imports compile at their own size and each of the editor's.
# WARM_JOBS compile at once: Tectonic downloads to a per-process name, then renames, so they can share the cache.
ARG WARM_JOBS=4
COPY latex-worker/warm/body.tex latex-worker/warm/variants.py frontend/resumes/setup.json /tmp/warm-src/
RUN cp -r /opt/tectonic/templates/. /tmp/warm/ \
 && cp /tmp/warm-src/body.tex /tmp/warm-src/setup.json /tmp/warm/ \
 && mkdir -p /tmp/warm/out \
 && cd /tmp/warm \
 && python3 /tmp/warm-src/variants.py /tmp/warm > /tmp/warm/names \
 && xargs -P "$WARM_JOBS" -I{} /opt/tectonic/bin/tectonic -X compile {}.tex --outdir /tmp/warm/out < /tmp/warm/names \
 && rm -rf /tmp/warm \
 && chmod -R a+rX,go-w /opt/tectonic

COPY latex-worker/server /srv/latex-worker/server
RUN chmod 0755 /srv/latex-worker/server
ENV PYTHONDONTWRITEBYTECODE=1
USER tex
EXPOSE 8080
# bind every interface inside the container; the host publishes 127.0.0.1 only (compose.yaml)
CMD ["/srv/latex-worker/server", "--host", "0.0.0.0"]

FROM base AS test
USER root
# busybox-static: the jail probes' cat; a static binary, bound into the jail as one file
RUN apt-get update && apt-get install -y --no-install-recommends python3-pytest busybox-static \
 && rm -rf /var/lib/apt/lists/*
COPY latex-worker/tests /srv/latex-worker/tests
COPY latex-worker/warm /srv/latex-worker/warm
# the profile tests read the host-side files; test stage only, the runtime image never carries them
COPY latex-worker/apparmor /srv/latex-worker/apparmor
COPY latex-worker/seccomp.json /srv/latex-worker/seccomp.json
USER tex

FROM base AS runtime
