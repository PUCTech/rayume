"""Shared fixtures. The server is loaded from ../server (no .py suffix, so the loader is explicit).

Two ways to aim the payload tests:
- default: an in-process server on loopback, using the real jail and bundle (needs a bundle root);
- LATEX_WORKER_URL + LATEX_WORKER_TOKEN: a running server (CI runs one in the container), either
  http://host:port or unix:/path/to/socket. The payload
  tests then go over HTTP to it, and the jail probes still run in this process.

Bundle: LATEX_WORKER_TEST_ROOT (default /opt/tectonic, the image). On a dev machine point it at a bundle
you warmed yourself. Set LATEX_WORKER_TEST_NPROC higher if your uid runs many tasks: --nproc counts every
thread of the uid, and the container's worker user runs only the server.
"""

import http.client
import importlib.machinery
import importlib.util
import json
import os
import pathlib
import secrets
import shutil
import socket
import tempfile
import threading
from dataclasses import dataclass
from urllib.parse import urlsplit

import pytest

HERE = pathlib.Path(__file__).resolve().parent
REPO_TEMPLATES = HERE.parents[1] / "frontend" / "resumes"


def _load_server():
    path = str(HERE.parent / "server")
    loader = importlib.machinery.SourceFileLoader("latex_worker_server", path)
    spec = importlib.util.spec_from_loader("latex_worker_server", loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


server = _load_server()
TOKEN = secrets.token_urlsafe(32)


def pytest_configure(config):
    config.addinivalue_line("markers", "real: runs the real bwrap jail and Tectonic bundle")


@dataclass
class Target:
    host: str
    port: int
    token: str
    socket: str | None = None  # a socket file instead of host and port


class UnixHTTPConnection(http.client.HTTPConnection):
    def __init__(self, path, timeout):
        super().__init__("latex-worker", timeout=timeout)
        self.path = path

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.settimeout(self.timeout)
        self.sock.connect(self.path)


def bundle_root():
    root = pathlib.Path(os.environ.get("LATEX_WORKER_TEST_ROOT", "/opt/tectonic"))
    if not (root / "bin/tectonic").is_file() or not (root / "cache").is_dir():
        pytest.skip(f"no Tectonic bundle at {root} (set LATEX_WORKER_TEST_ROOT)")
    return root


def request(where, method, path, body=None, headers=None, timeout=120):
    if isinstance(where, Target) and where.socket:
        conn = UnixHTTPConnection(where.socket, timeout)
    else:
        conn = http.client.HTTPConnection(*_addr(where), timeout=timeout)
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
    conn.request(method, path, body=data, headers=headers or {})
    resp = conn.getresponse()
    out = resp.read()
    conn.close()
    return resp.status, dict(resp.getheaders()), out


def _addr(where):
    if isinstance(where, Target):
        return where.host, where.port
    return "127.0.0.1", where  # a bare int is a loopback port


_DEFAULT = object()


def compile_req(where, payload, token=_DEFAULT, timeout=120):
    """token=None sends no Authorization header at all; the default is the target's own token."""
    if token is _DEFAULT:
        token = where.token if isinstance(where, Target) else TOKEN
    headers = {"Content-Type": "application/json"}
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    return request(where, "POST", "/compile", payload, headers, timeout=timeout)


def start(srv):
    # shutdown() waits out the poll interval; the default 0.5 s, paid at every teardown, made most of the unit tests' time
    thread = threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True)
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
    """Real server on the real bwrap jail and Tectonic bundle. Module scope: one warm server.

    Its token is in this process's environment, so the jail probes can show it does not reach the jail.
    """
    root = bundle_root()
    mp = pytest.MonkeyPatch()
    work = pathlib.Path(tempfile.mkdtemp(prefix="latex-worker-test-"))
    (work / "jobs").mkdir()
    (work / "sessions").mkdir()
    mp.setattr(server, "ROOT", root)
    mp.setattr(server, "WORK", work)
    nproc = os.environ.get("LATEX_WORKER_TEST_NPROC")
    if nproc:
        mp.setattr(server, "NPROC", int(nproc))
    server.bundle_digest.cache_clear()
    mp.setenv("COMPILE_TOKEN", TOKEN)
    srv = server.make_server(TOKEN, host="127.0.0.1", port=0, slots=2)
    port = start(srv)
    yield {"port": port, "work": work, "root": root}
    stop(srv)
    server.bundle_digest.cache_clear()
    mp.undo()
    shutil.rmtree(work, ignore_errors=True)


@pytest.fixture(scope="module")
def target(live):
    """Where the payload tests send their requests: the running server if LATEX_WORKER_URL is set, else live."""
    url = os.environ.get("LATEX_WORKER_URL")
    if not url:
        return live["port"]
    if url.startswith("unix:"):
        return Target("", 0, os.environ["LATEX_WORKER_TOKEN"], socket=url.removeprefix("unix:"))
    parts = urlsplit(url)
    return Target(parts.hostname, parts.port or 80, os.environ["LATEX_WORKER_TOKEN"])
