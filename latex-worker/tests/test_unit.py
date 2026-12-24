"""Unit tests: token, limits, template allow-list, error filtering, cache, sessions, slots.

No bwrap and no Tectonic here: compile_in is replaced by a fake (see conftest.fake_server).
"""
import hashlib
import os
import socket
import json
import pathlib
import stat
import struct
import tempfile
import threading
import time

import pytest

from conftest import TOKEN, Target, compile_req, request, server, start, stop

VALID = {"template": "classic", "tex": "\\documentclass{article}\\begin{document}hi\\end{document}"}


# --- token -----------------------------------------------------------------

def test_health_needs_no_token(fake_server):
    status, _, body = request(fake_server["port"], "GET", "/health")
    assert status == 200 and json.loads(body) == {"status": "ok"}


@pytest.mark.parametrize("token", [None, "", "wrong-token", TOKEN + "x"])
def test_compile_rejects_missing_or_wrong_token(fake_server, token):
    status, _, _ = compile_req(fake_server["port"], VALID, token=token)
    assert status == 401
    assert fake_server["calls"] == []


def test_basic_scheme_is_rejected(fake_server):
    status, _, _ = request(fake_server["port"], "POST", "/compile", VALID,
                           {"Authorization": f"Basic {TOKEN}", "Content-Type": "application/json"})
    assert status == 401


def test_token_compare_uses_hmac_compare_digest(fake_server, monkeypatch):
    seen = []
    real = server.hmac.compare_digest

    def spy(a, b):
        seen.append(True)
        return real(a, b)

    monkeypatch.setattr(server.hmac, "compare_digest", spy)
    compile_req(fake_server["port"], VALID)
    assert seen, "token must be checked with hmac.compare_digest"


def test_good_token_compiles(fake_server):
    status, headers, body = compile_req(fake_server["port"], VALID)
    assert status == 200 and body.startswith(b"%PDF")
    assert headers["Content-Type"] == "application/pdf"


# --- limits and request shape -----------------------------------------------

def test_tex_at_limit_is_accepted_and_one_over_is_413(fake_server):
    port = fake_server["port"]
    assert compile_req(port, {**VALID, "tex": "a" * 100_000})[0] == 200
    assert compile_req(port, {**VALID, "tex": "a" * 100_001})[0] == 413


def test_body_over_limit_is_413(fake_server):
    status, _, _ = compile_req(fake_server["port"], {**VALID, "body": "a" * 100_001})
    assert status == 413


def test_oversized_content_length_is_413_without_reading(fake_server):
    import http.client
    conn = http.client.HTTPConnection("127.0.0.1", fake_server["port"], timeout=10)
    conn.putrequest("POST", "/compile")
    conn.putheader("Authorization", f"Bearer {TOKEN}")
    conn.putheader("Content-Length", str(server.MAX_BODY_BYTES + 1))
    conn.endheaders()  # no body sent: the server must answer from the header alone
    resp = conn.getresponse()
    assert resp.status == 413
    conn.close()


@pytest.mark.parametrize("payload", [b"not json", b"[]", b'"str"', b"null"])
def test_malformed_or_non_object_body_is_400(fake_server, payload):
    status, _, _ = compile_req(fake_server["port"], payload)
    assert status == 400


@pytest.mark.parametrize("extra", [{"tex_path": "x"}, {"session": 5}, {"body": 3}, {"tex": None}])
def test_wrong_fields_are_400(fake_server, extra):
    status, _, _ = compile_req(fake_server["port"], {**VALID, **extra})
    assert status == 400


@pytest.mark.parametrize("template", ["", "main", "body", "common", "overleaf/rover-resume", ["classic"], "../classic", "Classic", "classic.tex", None])
def test_template_outside_allow_list_is_400(fake_server, template):
    status, _, _ = compile_req(fake_server["port"], {**VALID, "template": template})
    assert status == 400


def test_every_template_in_the_image_is_accepted(fake_server):
    for t in ("classic", "rover-resume"):
        assert compile_req(fake_server["port"], {**VALID, "template": t})[0] == 200


@pytest.mark.parametrize("sid", ["a" * 15, "g" * 16, "a" * 65, "", "../../etc"])
def test_bad_session_is_400(fake_server, sid):
    status, _, _ = compile_req(fake_server["port"], {**VALID, "session": sid})
    assert status == 400


def test_unknown_error_is_500_without_details(fake_server, monkeypatch):
    def boom(job, tex, body):
        raise RuntimeError("secret path /opt/tectonic/cache")

    monkeypatch.setattr(server, "compile_in", boom)
    status, _, body = compile_req(fake_server["port"], {**VALID, "tex": "x"})
    assert status == 500 and body == b"internal error"


# --- 422 only carries Tectonic's error lines --------------------------------

def test_422_returns_only_error_lines(fake_server):
    status, headers, body = compile_req(fake_server["port"], {**VALID, "tex": "FAIL"})
    assert status == 422
    assert headers["Content-Type"].startswith("text/plain")
    assert body == b"error: main.tex:1: boom\n"


def test_error_filter_keeps_only_tex_error_lines():
    transcript = "\n".join([
        "note: running TeX",
        "apt:x:42:65534::/nonexistent:/usr/sbin/nologin",  # a file's content, echoed by TeX
        "error: /etc/passwd:17: Missing $ inserted",        # path, not a .tex file
        "error: something bad happened inside XeTeX; its output follows:",
        "error: main.tex:3: Undefined control sequence",
        "error: body.tex:12: Missing } inserted",
    ])
    assert server.tectonic_errors(transcript) == [
        "error: main.tex:3: Undefined control sequence",
        "error: body.tex:12: Missing } inserted",
    ]


def test_error_filter_caps_lines_and_has_a_fallback():
    many = "\n".join(f"error: main.tex:{i}: x" for i in range(50))
    assert len(server.tectonic_errors(many)) == 20
    assert server.tectonic_errors("nothing useful") == ["error: compile failed"]


# --- cache -----------------------------------------------------------------

def test_identical_input_is_served_from_cache(fake_server):
    port, calls = fake_server["port"], fake_server["calls"]
    first = compile_req(port, VALID)
    second = compile_req(port, VALID)
    assert first[2] == second[2] and len(calls) == 1


def test_body_and_template_are_part_of_the_key(fake_server):
    port, calls = fake_server["port"], fake_server["calls"]
    compile_req(port, VALID)
    compile_req(port, {**VALID, "body": "other"})
    compile_req(port, {**VALID, "template": "modern"})
    assert len(calls) == 3


def test_422_is_not_cached(fake_server):
    port, calls = fake_server["port"], fake_server["calls"]
    compile_req(port, {**VALID, "tex": "FAIL"})
    compile_req(port, {**VALID, "tex": "FAIL"})
    assert len(calls) == 2


def test_bundle_digest_changes_with_the_binary(fake_root):
    before = server.bundle_digest(fake_root)
    (fake_root / "bin/tectonic").write_bytes(b"other stub")
    server.bundle_digest.cache_clear()
    assert server.bundle_digest(fake_root) != before


def test_cache_evicts_oldest_past_its_byte_limit():
    cache = server.ResultCache(limit=10)
    cache.put("a", b"xxxx"); cache.put("b", b"yyyy"); cache.put("c", b"zzzz")
    assert cache.get("a") is None and cache.get("b") and cache.get("c")
    assert cache.size <= 10


def test_cache_refuses_an_entry_larger_than_its_limit():
    cache = server.ResultCache(limit=4)
    cache.put("big", b"12345")
    assert cache.get("big") is None and cache.size == 0


# --- sessions ---------------------------------------------------------------

SID = "0123456789abcdef"


def test_session_reuses_its_directory_and_fresh_requests_do_not(fake_server):
    port, calls = fake_server["port"], fake_server["calls"]
    compile_req(port, {**VALID, "tex": "one", "session": SID})
    compile_req(port, {**VALID, "tex": "two", "session": SID})
    assert calls[0]["job"] == calls[1]["job"]
    assert calls[0]["job"].name == SID
    compile_req(port, {**VALID, "tex": "three"})
    compile_req(port, {**VALID, "tex": "four"})
    assert calls[2]["job"] != calls[3]["job"]


def test_session_directory_expires_when_idle(fake_server, monkeypatch):
    compile_req(fake_server["port"], {**VALID, "tex": "warm", "session": SID})
    sandbox = fake_server["srv"].sandbox
    d = fake_server["work"] / "sessions" / SID
    d.mkdir(exist_ok=True)
    assert d.exists()
    monkeypatch.setattr(server, "IDLE_EXPIRY", 0)
    time.sleep(0.01)
    sandbox.expire()
    assert not d.exists() and SID not in sandbox.sessions


def test_busy_session_is_not_expired(fake_server, monkeypatch):
    sandbox = fake_server["srv"].sandbox
    s = sandbox.session(SID)
    with s.cv:
        s.running = True
    monkeypatch.setattr(server, "IDLE_EXPIRY", 0)
    time.sleep(0.01)
    sandbox.expire()
    assert SID in sandbox.sessions


def test_newer_waiting_request_replaces_the_older_one(fake_server):
    port, gate = fake_server["port"], fake_server["gate"]
    gate["event"] = threading.Event()
    results = {}

    def go(name, tex):
        results[name] = compile_req(port, {**VALID, "tex": tex, "session": SID}, timeout=60)[0]

    first = threading.Thread(target=go, args=("first", "one"))
    first.start()
    time.sleep(0.3)  # first is now compiling and holds the session
    second = threading.Thread(target=go, args=("second", "two"))
    second.start()
    time.sleep(0.3)  # second waits behind first
    third = threading.Thread(target=go, args=("third", "three"))
    third.start()
    time.sleep(0.3)  # third replaces second
    gate["event"].set()
    for t in (first, second, third):
        t.join(30)
    assert results["second"] == 429
    assert results["first"] == 200 and results["third"] == 200


def test_a_request_waits_for_a_slot(fake_server):
    port, gate = fake_server["port"], fake_server["gate"]
    gate["event"] = threading.Event()
    results = []
    clients = [threading.Thread(target=lambda i=i: results.append(
        compile_req(port, {**VALID, "tex": f"wait{i}"}, timeout=60)[0])) for i in range(3)]  # slots=2
    for c in clients:
        c.start()
    time.sleep(0.5)
    assert results == []  # the third waits instead of getting a 429
    gate["event"].set()
    for c in clients:
        c.join(30)
    assert results == [200, 200, 200]


def test_global_slot_cap_returns_429(fake_server, monkeypatch):
    monkeypatch.setattr(server, "SLOT_WAIT", 0.1)
    port, gate = fake_server["port"], fake_server["gate"]
    gate["event"] = threading.Event()
    results = []
    holders = [threading.Thread(target=lambda i=i: results.append(
        compile_req(port, {**VALID, "tex": f"hold{i}"}, timeout=60)[0])) for i in range(2)]  # slots=2
    for h in holders:
        h.start()
    time.sleep(0.5)
    assert compile_req(port, {**VALID, "tex": "overflow"})[0] == 429
    gate["event"].set()
    for h in holders:
        h.join(30)
    assert results == [200, 200]


# --- jail command shape (no bwrap needed to check it) ------------------------

def test_jail_command_is_an_argv_list_with_the_documented_limits(fake_root):
    argv = server.jail_argv(pathlib.Path("/tmp/job"), 7)
    assert all(isinstance(a, str) for a in argv)
    assert argv[:4] == ["/usr/bin/timeout", "-s", "KILL", "25"]
    assert "/bin/sh" not in argv and "-c" not in argv[:6]
    for flag in ("--cpu=20", "--as=536870912", "--nproc=64", "--fsize=10485760",
                 "--unshare-all", "--clearenv", "--die-with-parent", "--new-session",
                 "--untrusted", "-C"):
        assert flag in argv
    assert argv[-1] == "--keep-intermediates"


def test_the_jail_holds_only_the_bundle_and_the_job_and_loads_the_filter(fake_root):
    argv = server.jail_argv(pathlib.Path("/tmp/job"), 7)
    binds = [argv[i + 1] for i, a in enumerate(argv) if a in ("--ro-bind", "--bind")]
    assert binds == [str(fake_root), "/tmp/job"]  # no /usr, /lib or /etc: Tectonic is static
    assert "--tmpfs" not in argv and ["--setenv", "TMPDIR", "/job"] == argv[argv.index("TMPDIR") - 1:][:3]
    ro = [argv[i + 1] for i, a in enumerate(argv) if a == "--remount-ro"]
    assert ro == ["/dev", "/"]
    assert argv[argv.index("--seccomp") + 1] == "7"
    assert argv.index("--seccomp") < argv.index(f"{fake_root}/bin/tectonic")


# --- the filter bwrap loads before Tectonic ----------------------------------

def _run_filter(nr, arg0=0, arch=0xC000003E):
    """A classic BPF interpreter for the instructions the filter uses, over one seccomp_data."""
    data = struct.pack("<iIQ6Q", nr, arch, 0, arg0, 0, 0, 0, 0, 0)
    prog = [struct.unpack("<HBBI", server.JAIL_FILTER[i:i + 8]) for i in range(0, len(server.JAIL_FILTER), 8)]
    pc = acc = 0
    while True:
        code, jt, jf, k = prog[pc]
        if code == 0x20:
            acc = struct.unpack_from("<I", data, k)[0]
        elif code == 0x06:
            return k
        else:
            hit = {0x15: acc == k, 0x35: acc >= k, 0x45: bool(acc & k)}[code]
            pc += jt if hit else jf
        pc += 1


ALLOW, KILL, EPERM, ENOSYS = 0x7FFF0000, 0x80000000, 0x00050001, 0x00050026


@pytest.mark.parametrize("name,nr", [("unshare", 272), ("mount", 165), ("umount2", 166), ("pivot_root", 155),
                                     ("setns", 308)])
def test_the_filter_refuses_the_jail_setup_calls(name, nr):
    assert _run_filter(nr) == EPERM, name


def test_the_filter_refuses_clone_with_a_namespace_flag_and_allows_threads():
    clone_newuser, clone_thread_flags = 0x10000000, 0x003D0F00
    assert _run_filter(56, clone_newuser) == EPERM
    assert _run_filter(56, 0x00020000) == EPERM  # CLONE_NEWNS
    assert _run_filter(56, clone_thread_flags) == ALLOW
    assert _run_filter(435) == ENOSYS  # clone3: its flags are behind a pointer; libc falls back to clone


def test_the_filter_allows_ordinary_calls_and_kills_other_abis():
    for nr in (0, 1, 2, 3, 9, 59, 60, 231, 257):  # read, write, open, close, mmap, execve, exit, exit_group, openat
        assert _run_filter(nr) == ALLOW, nr
    assert _run_filter(272 | 0x40000000) == KILL  # x32
    assert _run_filter(165, arch=0x40000003) == KILL  # i386


# --- the server never follows what a compile left in its directory -----------

def test_writing_an_input_replaces_a_link_and_leaves_its_target_alone(tmp_path):
    victim = tmp_path / "other-session-main.tex"
    victim.write_text("theirs")
    job = tmp_path / "job"
    job.mkdir()
    (job / "main.tex").symlink_to(victim)
    server._write(job / "main.tex", b"mine")
    assert victim.read_text() == "theirs"
    assert not (job / "main.tex").is_symlink() and (job / "main.tex").read_text() == "mine"


def test_writing_an_input_replaces_a_directory_of_the_same_name(tmp_path):
    (tmp_path / "body.tex").mkdir()
    server._write(tmp_path / "body.tex", b"x")
    assert (tmp_path / "body.tex").read_bytes() == b"x"


def test_the_pdf_is_never_read_through_a_link_or_from_a_fifo(tmp_path):
    other = tmp_path / "other.pdf"
    other.write_bytes(b"%PDF someone else's resume")
    (tmp_path / "linked.pdf").symlink_to(other)
    os.mkfifo(tmp_path / "fifo.pdf")
    (tmp_path / "real.pdf").write_bytes(b"%PDF mine")
    assert server._read_pdf(tmp_path / "linked.pdf") is None
    assert server._read_pdf(tmp_path / "fifo.pdf") is None  # returns at once instead of waiting for a writer
    assert server._read_pdf(tmp_path / "missing.pdf") is None
    assert server._read_pdf(tmp_path / "real.pdf") == b"%PDF mine"


# --- a session keeps at most SESSION_BYTES -------------------------------------

def test_a_small_session_keeps_its_files_but_not_the_pdf(tmp_path):
    (tmp_path / "main.aux").write_bytes(b"x" * 1000)
    (tmp_path / "main.pdf").write_bytes(b"%PDF")
    server._trim(tmp_path)
    assert (tmp_path / "main.aux").is_file() and not (tmp_path / "main.pdf").exists()


def test_a_session_over_the_cap_is_wiped(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "SESSION_BYTES", 4096)
    (tmp_path / "sub").mkdir()
    (tmp_path / "sub" / "flood.txt").write_bytes(b"x" * 5000)  # nested files count too
    server._trim(tmp_path)
    assert not tmp_path.exists()


def test_a_link_counts_as_a_link_not_as_its_target(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "SESSION_BYTES", 4096)
    big = tmp_path.parent / f"{tmp_path.name}-big"
    big.write_bytes(b"x" * 10000)
    (tmp_path / "link").symlink_to(big)
    server._trim(tmp_path)
    assert tmp_path.exists() and big.stat().st_size == 10000


def test_a_session_compile_is_trimmed_afterwards(fake_server, monkeypatch):
    monkeypatch.setattr(server, "SESSION_BYTES", 4096)

    def flooding_compile(job, tex, body):
        (job / "flood.txt").write_bytes(b"x" * 5000)
        return b"%PDF-1.7 fake", []

    monkeypatch.setattr(server, "compile_in", flooding_compile)
    status, _, _ = compile_req(fake_server["port"], {**VALID, "session": "d" * 16})
    assert status == 200
    assert not (fake_server["work"] / "sessions" / ("d" * 16)).exists()


# --- bounded connections, timeouts and session table -----------------------

def _stalled(port):
    """A connection that sends part of a request and then nothing: it holds a server thread until it times out."""
    sock = socket.create_connection(("127.0.0.1", port), timeout=5)
    sock.sendall(b"POST /compile HTTP/1.1\r\n")
    return sock


def _status_line(sock):
    sock.settimeout(3)
    return sock.recv(200).split(b"\r\n", 1)[0]


def test_connections_over_the_cap_are_answered_503_at_once(fake_root, tmp_path, monkeypatch):
    monkeypatch.setattr(server, "WORK", tmp_path / "work")
    srv = server.make_server(TOKEN, host="127.0.0.1", port=0, slots=2, max_connections=4)
    port = start(srv)
    held, extra = [], []
    try:
        for _ in range(4):  # the cap: these hold every connection slot
            held.append(_stalled(port))
        time.sleep(0.2)
        before = threading.active_count()
        for _ in range(6):  # the excess: refused without a thread
            extra.append(socket.create_connection(("127.0.0.1", port), timeout=5))
            extra[-1].sendall(b"GET /health HTTP/1.1\r\nHost: x\r\n\r\n")
        assert [_status_line(s) for s in extra] == [b"HTTP/1.0 503 Service Unavailable"] * 6
        assert threading.active_count() <= before, "refused connections must not start threads"
    finally:
        for sock in held + extra:
            sock.close()
        stop(srv)


def test_a_stalled_client_times_out_and_frees_its_slot(fake_root, tmp_path, monkeypatch):
    monkeypatch.setattr(server, "WORK", tmp_path / "work")
    monkeypatch.setattr(server.Handler, "timeout", 0.5)
    srv = server.make_server(TOKEN, host="127.0.0.1", port=0, slots=2, max_connections=1)
    srv.sandbox.compile_ok_at = time.monotonic()
    port = start(srv)
    try:
        stalled = _stalled(port)
        time.sleep(1.2)  # longer than the handler's timeout: the server drops the stalled connection
        status, _, body = request(port, "GET", "/health")
        assert status == 200 and json.loads(body) == {"status": "ok"}
        stalled.close()
    finally:
        stop(srv)


def test_the_session_table_is_capped_and_says_busy(fake_server, monkeypatch):
    monkeypatch.setattr(server, "MAX_SESSIONS", 2)
    sandbox = fake_server["srv"].sandbox
    assert sandbox.session("a" * 16) is not None
    assert sandbox.session("b" * 16) is not None
    assert sandbox.session("c" * 16) is None  # full, and nothing is idle enough to drop
    status, _, body = compile_req(fake_server["port"], {**VALID, "session": "c" * 16})
    assert status == 429 and b"busy" in body
    monkeypatch.setattr(server, "IDLE_EXPIRY", 0)  # now the two old sessions are idle
    time.sleep(0.01)
    assert sandbox.session("c" * 16) is not None


def test_the_listen_address_defaults_to_loopback(fake_root, tmp_path, monkeypatch):
    monkeypatch.setattr(server, "WORK", tmp_path / "work")
    srv = server.make_server(TOKEN, port=0)
    try:
        assert srv.server_address[0] == "127.0.0.1"
    finally:
        srv.server_close()


def test_nproc_flag_is_range_checked(monkeypatch):
    monkeypatch.setenv("COMPILE_TOKEN", "x" * 40)
    with pytest.raises(SystemExit):
        server.main(["--nproc", "1"])


def test_the_jail_uses_the_nproc_value(monkeypatch):
    monkeypatch.setattr(server, "NPROC", 777)
    assert "--nproc=777" in server.jail_argv(pathlib.Path("/tmp/job"), 7)


# --- the socket file the VM's container serves on ------------------------------

def test_the_server_answers_on_a_socket_file(fake_root, tmp_path, monkeypatch):
    monkeypatch.setattr(server, "WORK", tmp_path / "work")
    path = pathlib.Path(tempfile.mkdtemp(dir="/tmp")) / "worker.sock"  # socket paths are capped near 100 bytes
    path.write_text("left over from a previous run")
    srv = server.make_server(TOKEN, slots=2, socket_path=str(path))
    srv.sandbox.compile_ok_at = time.monotonic()
    start(srv)
    try:
        assert stat.S_IMODE(path.stat().st_mode) == 0o666
        status, _, body = request(Target("", 0, TOKEN, socket=str(path)), "GET", "/health")
        assert status == 200 and json.loads(body) == {"status": "ok"}
    finally:
        stop(srv)


# --- /health runs a real compile in the background ----------------------------

def test_health_is_503_until_a_compile_succeeds_and_again_when_it_goes_stale(fake_server):
    sandbox = fake_server["srv"].sandbox
    sandbox.compile_ok_at = None
    assert request(fake_server["port"], "GET", "/health")[0] == 503
    sandbox.check_compile()
    assert fake_server["calls"][-1]["tex"] == server.HEALTH_TEX  # a fresh job, not the result cache
    assert request(fake_server["port"], "GET", "/health")[0] == 200
    # a second past the limit: exactly at it, (t + 150) - t can round to 149.99999999999997 (flaked on CI, 2026-12-13)
    assert not sandbox.healthy(now=sandbox.compile_ok_at + server.HEALTH_STALE + 1)
    assert sandbox.healthy(now=sandbox.compile_ok_at + server.HEALTH_STALE - 1)


def test_a_failed_health_compile_keeps_the_last_good_time(fake_server, monkeypatch):
    sandbox = fake_server["srv"].sandbox
    sandbox.compile_ok_at = 5.0
    monkeypatch.setattr(server, "HEALTH_TEX", "FAIL")
    sandbox.check_compile()
    monkeypatch.setattr(server, "compile_in", lambda *a: 1 / 0)
    sandbox.check_compile()
    assert sandbox.compile_ok_at == 5.0
