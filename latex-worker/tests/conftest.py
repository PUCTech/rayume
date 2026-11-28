"""Shared fixtures. The server is loaded from ../server (no .py suffix, so the loader is explicit).

Real tests (bwrap + Tectonic) need a bundle root with bin/tectonic, cache/ and templates/.
They default to /opt/tectonic (the image). On a dev machine set SANDBOX_TEST_ROOT to a bundle
root you warmed yourself, and SANDBOX_TEST_NPROC to a higher value if your uid runs many tasks
(--nproc counts every thread of the uid; the container's sandbox user runs only the server).
"""
import http.client
import importlib.machinery
import importlib.util
import json
import os
import pathlib
import secrets
import shutil
import tempfile
import threading

import pytest

HERE = pathlib.Path(__file__).resolve().parent
REPO_TEMPLATES = HERE.parents[1] / "frontend" / "resumes"


def _load_server():
    path = str(HERE.parent / "server")
    loader = importlib.machinery.SourceFileLoader("sandbox_server", path)
    spec = importlib.util.spec_from_loader("sandbox_server", loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


server = _load_server()


def pytest_configure(config):
    config.addinivalue_line("markers", "real: runs the real bwrap jail and Tectonic bundle")
TOKEN = secrets.token_urlsafe(32)


def bundle_root():
    root = pathlib.Path(os.environ.get("SANDBOX_TEST_ROOT", "/opt/tectonic"))
    if not (root / "bin/tectonic").is_file() or not (root / "cache").is_dir():
        pytest.skip(f"no Tectonic bundle at {root} (set SANDBOX_TEST_ROOT)")
    return root


def request(port, method, path, body=None, headers=None, timeout=120):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
    conn.request(method, path, body=data, headers=headers or {})
    resp = conn.getresponse()
    out = resp.read()
    conn.close()
    return resp.status, dict(resp.getheaders()), out


def compile_req(port, payload, token=TOKEN, timeout=120):
    headers = {"Content-Type": "application/json"}
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    return request(port, "POST", "/compile", payload, headers, timeout=timeout)


def start(srv):
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    return srv.server_address[1]


def stop(srv):
    srv.shutdown()
    srv.server_close()


@pytest.fixture
def fake_root(tmp_path, monkeypatch):
    """A bundle root with a stub binary and the six template files, so unit tests need no Tectonic."""
    root = tmp_path / "root"
    (root / "bin").mkdir(parents=True)
    (root / "bin/tectonic").write_bytes(b"stub")
    (root / "cache").mkdir()
    (root / "templates").mkdir()
    for name in ("common.tex", "body.tex", "awesome.cls"):
        (root / "templates" / name).write_text("%" + name)
    for t in server.TEMPLATES:
        (root / "templates" / f"{t}.tex").write_text("%" + t)
    monkeypatch.setattr(server, "ROOT", root)
    server.bundle_digest.cache_clear()
    yield root
    server.bundle_digest.cache_clear()


@pytest.fixture
def fake_server(fake_root, tmp_path, monkeypatch):
    """HTTP server whose compile step is a fake. calls records each compile; a tex with FAIL returns 422."""
    work = tmp_path / "work"
    (work / "jobs").mkdir(parents=True)
    (work / "sessions").mkdir()
    monkeypatch.setattr(server, "WORK", work)
    calls = []
    gate = {"event": None}

    def fake_compile_in(job, tex, body):
        calls.append({"job": job, "tex": tex, "body": body})
        if gate["event"] is not None:
            gate["event"].wait(10)
        if "FAIL" in tex:
            log = "note: running\nerror: main.tex:1: boom\nerror: stray transcript line"
            return None, server.tectonic_errors(log)
        return b"%PDF-1.7 fake", []

    monkeypatch.setattr(server, "compile_in", fake_compile_in)
    srv = server.make_server(TOKEN, host="127.0.0.1", port=0, slots=2)
    port = start(srv)
    yield {"srv": srv, "port": port, "calls": calls, "gate": gate, "work": work}
    gate["event"] and gate["event"].set()
    stop(srv)


@pytest.fixture(scope="module")
def live():
    """Real server on the real bwrap jail and Tectonic bundle. Module scope: one warm server."""
    root = bundle_root()
    mp = pytest.MonkeyPatch()
    work = pathlib.Path(tempfile.mkdtemp(prefix="sandbox-test-"))
    (work / "jobs").mkdir()
    (work / "sessions").mkdir()
    mp.setattr(server, "ROOT", root)
    mp.setattr(server, "WORK", work)
    nproc = os.environ.get("SANDBOX_TEST_NPROC")
    if nproc:
        mp.setattr(server, "NPROC", int(nproc))
    server.bundle_digest.cache_clear()
    # the token lives in this process's env, so the jail probes can prove it does not reach the jail
    mp.setenv("COMPILE_TOKEN", TOKEN)
    srv = server.make_server(TOKEN, host="127.0.0.1", port=0, slots=2)
    port = start(srv)
    yield {"port": port, "work": work, "root": root}
    stop(srv)
    server.bundle_digest.cache_clear()
    mp.undo()
    shutil.rmtree(work, ignore_errors=True)
