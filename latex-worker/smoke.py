"""Checks a running LaTeX worker end to end: the scheduled `Worker health` workflow runs it against production.

    LATEX_WORKER_TOKEN=... python3 latex-worker/smoke.py https://latex.rayume.com

What it checks (render-worker.md, "API"):
- GET /health answers 200;
- /compile refuses a missing and a wrong token (401);
- every template compiles to a PDF with the builder's sample body (warm/body.tex), each with a fresh comment so
  the worker's cache can't answer and Tectonic really runs;
- every editor setting in frontend/resumes/setup.json (font, size, margins) compiles on every template, so an
  image older than setup.json fails here; the Overleaf imports Rayume fills (overleaf/) compile once each. These repeat byte for byte, so after the first run following a restart
  the worker's cache answers them;
- a LaTeX error comes back as 422 with only `error:` lines;
- `\\input{/etc/passwd}` fails (422) and nothing of the file comes back.

Compiles run one at a time, so the live preview keeps the worker's other slot. Not checked here, because they hold
a slot for 25 s or need the container: the infinite loop, the output flood and the jail probes (CI runs those).
Standard library only. Exits 1 if any check fails.
"""

import json
import os
import re
import secrets
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
RESUMES = HERE.parent / "frontend" / "resumes"
sys.path.insert(0, str(HERE / "warm"))
from variants import adapted, alphabets, font_tex, margin_tex, preamble, sized, templates  # noqa: E402

# a TeX error names the file and line; a bare "error: compile failed" means the jail itself failed
ERROR_LINE = re.compile(r"^error: [\w./-]+\.tex:\d+: .*$")
failures = []


def call(base, method, path, body=None, token=None, timeout=60):
    headers = {"Content-Type": "application/json", "User-Agent": "rayume-worker-smoke"}
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(base + path, data=data, headers=headers, method=method)
    t0 = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.headers.get("Content-Type", ""), resp.read(), time.monotonic() - t0
    except urllib.error.HTTPError as err:
        return err.code, err.headers.get("Content-Type", ""), err.read(), time.monotonic() - t0
    # a dropped connection through the tunnel (SSL EOF, reset) is status 0, retried like a busy worker
    except (urllib.error.URLError, TimeoutError, ConnectionError) as err:
        return 0, "", str(err).encode(), time.monotonic() - t0


def check(name, ok, detail=""):
    print(f"{'ok  ' if ok else 'FAIL'} {name}{f'  ({detail})' if detail else ''}")
    if not ok:
        failures.append(name)


def compiles(base, token, name, template, tex, body):
    # 429 is the worker's "every slot is busy, try again": a deploy of the site and the API at once runs two of these
    # suites side by side. 502 is the tunnel while the VM restarts the worker on a new image. Only a compile that keeps
    # failing, or answers anything else, is a failure.
    for wait in (2, 4, 8, 16, 0):
        status, ctype, out, took = call(base, "POST", "/compile", {"template": template, "tex": tex, "body": body}, token)
        if status not in (0, 429, 502) or not wait:
            break
        time.sleep(wait)
    ok = status == 200 and ctype.startswith("application/pdf") and out.startswith(b"%PDF")
    check(name, ok, f"{status}, {took:.1f} s" + ("" if ok else f", {out[:200]!r}"))


def main(base, token):
    base = base.rstrip("/")
    status, _, out, took = call(base, "GET", "/health", timeout=20)
    check("GET /health", status == 200 and json.loads(out or b"{}").get("status") == "ok", f"{status}, {took:.1f} s")
    if failures:
        return  # nothing else can pass

    doc = "\\documentclass{article}\n\\begin{document}\n%s\n\\end{document}\n"
    tiny = {"template": "classic", "tex": doc % "token check"}
    check("no token is refused", call(base, "POST", "/compile", tiny)[0] == 401)
    check("a wrong token is refused", call(base, "POST", "/compile", tiny, "x" * 40)[0] == 401)

    sample = (HERE / "warm" / "body.tex").read_text()
    setup = json.loads((RESUMES / "setup.json").read_text())
    for t in templates(RESUMES):
        source = (RESUMES / f"{t}.tex").read_text()
        compiles(base, token, f"{t} compiles", t, f"% smoke {secrets.token_hex(8)}\n{source}", sample)
        settings = {f"font {k}": preamble(source, font_tex(f)) for k, f in setup["fonts"].items()}
        settings |= {f"size {s}": sized(source, s) for s in setup["sizes"]}
        settings |= {f"margins {k}": preamble(source, margin_tex(m)) for k, m in setup["margins"].items()}
        for name, tex in settings.items():
            compiles(base, token, f"{t}, {name}", t, tex, sample)
    for name, tex in alphabets(RESUMES).items():
        compiles(base, token, f"{name} compiles", name.split("--")[0], tex, sample)
    for f in adapted(RESUMES):
        compiles(base, token, f"{f.stem} compiles", f.stem, f.read_text(), sample)

    status, _, out, _ = call(base, "POST", "/compile", {"template": "classic", "tex": doc % "\\nosuchcommand"}, token)
    lines = out.decode(errors="replace").splitlines()
    check("a LaTeX error is 422 with error lines only",
          status == 422 and lines and all(ERROR_LINE.match(line) for line in lines), f"{status}, {out[:200]!r}")

    status, _, out, _ = call(base, "POST", "/compile", {"template": "classic", "tex": doc % "\\input{/etc/passwd}"}, token)
    check("\\input{/etc/passwd} is refused", status == 422 and b"root:" not in out, f"{status}")


if __name__ == "__main__":
    token = os.environ.get("LATEX_WORKER_TOKEN")
    if len(sys.argv) != 2 or not token:
        sys.exit("usage: LATEX_WORKER_TOKEN=... python3 smoke.py <worker url>")
    main(sys.argv[1], token)
    print(f"\n{len(failures)} failed" if failures else "\nall checks passed")
    sys.exit(1 if failures else 0)
