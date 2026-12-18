"""Production smoke checks for the API, as a signed-in user would use it (docs/backend/architecture/smoke-tests.md).

    SMOKE_EMAIL=... SMOKE_PASSWORD=... python3 backend/smoke.py https://api.rayume.com [--full]

Every run (every 30 minutes, no AI): /health; the template list (the database); sign in as the smoke account;
/me; a live preview through the LaTeX worker (POST /renders/live), which must come back as a PDF; sign out.
--full (once a day and after each API deploy) adds what costs money or leaves data: a resume written by Gemini
(POST /resumes), its stored PDF through the dispatcher and R2 (renders/pdf, then the signed /files/ URL), deleting
that resume, and one forgot-password request (202; the account's address is Resend's test inbox).
Standard library only. Read-only or cleans up after itself. Exits 1 if any check fails.
"""

import http.cookiejar
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.request

failures = []
jar = http.cookiejar.CookieJar()  # the refresh cookie, so sign-out revokes this run's session
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def call(base, method, path, body=None, token=None, timeout=60):
    headers = {"User-Agent": "rayume-smoke"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    url = path if path.startswith("http") else base + path
    t0 = time.monotonic()
    try:
        with opener.open(urllib.request.Request(url, data=data, headers=headers, method=method), timeout=timeout) as r:
            return r.status, r.read(), time.monotonic() - t0
    except urllib.error.HTTPError as err:
        return err.code, err.read(), time.monotonic() - t0
    except (urllib.error.URLError, TimeoutError) as err:
        return 0, str(err).encode(), time.monotonic() - t0


def check(name, ok, detail=""):
    print(f"{'ok  ' if ok else 'FAIL'} {name}{f'  ({detail})' if detail else ''}", flush=True)
    if not ok:
        failures.append(name)
    return ok


def parse(out):
    try:
        return json.loads(out or b"null")
    except ValueError:
        return None


def full(base, token, email):
    # the account needs one experience to write from; made once, without AI, and kept
    status, out, _ = call(base, "GET", "/experiences", token=token)
    if check("GET /experiences", status == 200, str(status)) and not parse(out):
        data = {"title": "Smoke test entry", "organization": "Rayume", "bullets": ["Checks production every day."]}
        status, _, _ = call(base, "POST", "/experiences", {"type": "professional", "data": data}, token)
        check("POST /experiences (first run only)", status == 201, str(status))

    status, out, took = call(base, "POST", "/resumes", {"title": f"Smoke {time.strftime('%Y-%m-%d %H:%M')}", "template": "classic"}, token, timeout=90)
    resume = parse(out) or {}
    if not check("POST /resumes (Gemini)", status == 201 and "public_id" in resume, f"{status}, {took:.1f} s"):
        return
    path = f"/resumes/{resume['public_id']}/renders/pdf?version={resume['version']}"
    try:
        status, out, _ = call(base, "POST", path, token=token)
        render, t0 = parse(out) or {}, time.monotonic()
        while status in (200, 202) and render.get("status") in ("queued", "running") and time.monotonic() - t0 < 180:
            time.sleep(3)
            status, out, _ = call(base, "GET", path, token=token)
            render = parse(out) or {}
        ok = check("stored render (dispatcher, worker, R2)", render.get("status") == "ok" and render.get("url"),
                   f"{status}, {render.get('status')}, {time.monotonic() - t0:.0f} s, {render.get('error') or ''}")
        if ok:
            status, out, _ = call(base, "GET", render["url"])
            check("signed /files/ URL downloads a PDF", status == 200 and out.startswith(b"%PDF-"), str(status))
    finally:
        status, _, _ = call(base, "DELETE", f"/resumes/{resume['public_id']}", token=token)
        check("DELETE the smoke resume", status == 204, str(status))

    # Resend's test inbox takes it; the API answers 202 whether or not the email goes out, so only the route is checked
    status, _, _ = call(base, "POST", "/auth/password/forgot", {"email": email})
    check("POST /auth/password/forgot", status == 202, str(status))


def main(base, email, password, is_full):
    base = base.rstrip("/")
    # a sleeping free instance takes up to a minute to wake
    status, _, took = call(base, "GET", "/health", timeout=90)
    if not check("GET /health", status == 200, f"{status}, {took:.1f} s"):
        return
    status, out, _ = call(base, "GET", "/templates")
    check("GET /templates (database)", status == 200 and any(t.get("slug") == "classic" for t in parse(out) or []), str(status))

    status, out, _ = call(base, "POST", "/auth/login", {"email": email, "password": password})
    token = (parse(out) or {}).get("access_token")
    if not check("POST /auth/login (smoke account)", status == 200 and token, str(status)):
        return
    try:
        status, out, _ = call(base, "GET", "/me", token=token)
        check("GET /me", status == 200 and (parse(out) or {}).get("email") == email.lower(), str(status))

        # a fresh comment each run, so the worker's cache can't answer and Tectonic really runs
        tex = f"\\documentclass{{article}}\n\\begin{{document}}\nSmoke {secrets.token_hex(4)}\n\\end{{document}}\n"
        # 429 is the worker's busy answer and 0 a dropped connection: a deploy's smoke and a scheduled one can overlap
        for wait in (2, 4, 8, 0):
            status, out, took = call(base, "POST", "/renders/live", {"template": "classic", "tex": tex}, token)
            if status not in (0, 429) or not wait:
                break
            time.sleep(wait)
        check("POST /renders/live (worker over the tunnel)", status == 200 and out.startswith(b"%PDF-"), f"{status}, {took:.1f} s")

        if is_full:
            full(base, token, email)
    finally:
        status, _, _ = call(base, "POST", "/auth/logout")
        check("POST /auth/logout", status == 204, str(status))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    email, password = os.environ.get("SMOKE_EMAIL"), os.environ.get("SMOKE_PASSWORD")
    if len(args) != 1 or not email or not password:
        sys.exit("usage: SMOKE_EMAIL=... SMOKE_PASSWORD=... python3 backend/smoke.py <api url> [--full]")
    main(args[0], email, password, "--full" in sys.argv)
    if failures:
        print(f"{len(failures)} failed: {', '.join(failures)}")
        sys.exit(1)
    print("all passed")
