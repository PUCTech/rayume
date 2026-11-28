"""The AppArmor profile the container runs under (latex-worker/apparmor/latex-worker).

It is Docker's default with the jail's grants. CI loads it and proves the jail runs under it
(.github/workflows/latex-worker.yml); the shape checks keep it from drifting, and the live checks run only when this
process is itself under the profile (the CI container).
"""

import pathlib
import subprocess
import tempfile

import pytest

PROFILE = (pathlib.Path(__file__).resolve().parents[1] / "apparmor" / "latex-worker").read_text()
RULES = {line.split("#")[0].strip() for line in PROFILE.splitlines() if line.split("#")[0].strip()}


def test_profile_is_named_for_the_container():
    assert "profile latex-worker " in PROFILE


def test_the_jail_grants_are_present():
    for grant in ("userns,", "umount,", "pivot_root,", "mount fstype=tmpfs,", "mount options=(rw, bind),"):
        assert grant in RULES, grant


def test_mount_is_never_granted_wholesale():
    assert "mount," not in RULES
    assert not any(r.startswith("mount options in") for r in RULES), "`in` would allow a new filesystem of any type"
    new_types = {r.split("=", 1)[1].rstrip(",") for r in RULES if r.startswith("mount fstype=")}
    assert new_types == {"tmpfs", "devpts"}


def test_dockers_default_blocks_are_kept():
    for rule in ("deny @{PROC}/* w,", "deny @{PROC}/sysrq-trigger rwklx,", "deny @{PROC}/kcore rwklx,",
                 "deny /sys/firmware/** rwklx,", "deny /sys/kernel/security/** rwklx,"):
        assert rule in RULES, rule


def test_signals_only_from_the_host_and_between_its_own_processes():
    assert "signal," not in RULES
    assert {r for r in RULES if r.startswith("signal")} == {
        "signal (receive) peer=unconfined,", "signal (receive) peer=runc,", "signal (send,receive) peer=latex-worker,"}


def test_no_grant_for_ptrace():
    assert not any("ptrace" in r or "/proc/*/mem" in r for r in RULES)


def _under_profile():
    try:
        return pathlib.Path("/proc/self/attr/current").read_text().startswith("latex-worker")
    except OSError:
        return False


live = pytest.mark.skipif(not _under_profile(), reason="not running under the latex-worker profile")


# mount(2) itself, from a new user, mount and IPC namespace: prints 0 or the errno, nothing else in the way
MOUNT = ("import ctypes, sys; libc = ctypes.CDLL(None, use_errno=True); "
         "r = libc.mount(b'none', sys.argv[2].encode(), sys.argv[1].encode(), 0, None); "
         "print(0 if r == 0 else ctypes.get_errno())")


def _mount_errno(fstype):
    with tempfile.TemporaryDirectory() as target:
        out = subprocess.run(["unshare", "-Urmi", "python3", "-c", MOUNT, fstype, target],
                             capture_output=True, text=True, timeout=30)
    assert out.returncode == 0, out.stderr  # the namespaces themselves must work, or this proves nothing
    return int(out.stdout)


@live
def test_a_tmpfs_can_be_mounted_as_the_jail_does():
    assert _mount_errno("tmpfs") == 0


@live
def test_any_other_filesystem_is_refused():
    # mqueue can be mounted from a user namespace with its own IPC namespace (the tmpfs test shows the namespaces
    # work), so the profile is what stops it: EACCES
    assert _mount_errno("mqueue") == 13
