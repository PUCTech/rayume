"""The seccomp profile the container runs with (latex-worker/seccomp.json).

It is Docker's default profile (moby/profiles, seccomp/default.json, at a0fa708) with one change: five syscalls
that bubblewrap needs for a compile's jail are allowed unconditionally. The default allows them only with
CAP_SYS_ADMIN (unshare, mount, umount2, clone with namespace flags) or not at all (pivot_root). The worker runs with
cap_drop ALL, so the default blocks the jail: CI showed 'No permissions to create new namespace' under it.
The user namespace these allow is what AppArmor's userns grant (latex-worker/apparmor) then has to allow on Ubuntu.
"""

import json
import pathlib

PROFILE = pathlib.Path(__file__).resolve().parents[1] / "seccomp.json"

# the five calls the jail needs; nothing else is added
JAIL = {"clone", "mount", "pivot_root", "umount2", "unshare"}

# calls that can load kernel code or reach hardware and keys: never allowed unconditionally
DANGEROUS = {
    "kexec_load", "kexec_file_load", "init_module", "finit_module", "delete_module", "bpf", "perf_event_open",
    "userfaultfd", "open_by_handle_at", "add_key", "keyctl", "request_key", "ptrace", "process_vm_readv",
    "process_vm_writev",
}


def _profile():
    return json.loads(PROFILE.read_text())


def _allowed_rules():
    return [r for r in _profile()["syscalls"] if r["action"] == "SCMP_ACT_ALLOW"]


def _unconditional(rule):
    return not (rule.get("includes") or rule.get("excludes") or rule.get("args"))


def test_default_action_blocks_everything_not_listed():
    assert _profile()["defaultAction"] == "SCMP_ACT_ERRNO"


def test_the_jail_calls_are_allowed_and_nothing_else_is_added():
    last = _profile()["syscalls"][-1]
    assert set(last["names"]) == JAIL and last["action"] == "SCMP_ACT_ALLOW"
    assert _unconditional(last)


def test_no_dangerous_call_is_allowed_unconditionally():
    for rule in _allowed_rules():
        if _unconditional(rule):
            assert not (DANGEROUS & set(rule["names"])), rule


def test_the_dangerous_calls_that_remain_need_a_capability_the_container_drops():
    for rule in _allowed_rules():
        names = DANGEROUS & set(rule["names"])
        if names:
            assert (rule.get("includes") or {}).get("caps"), (sorted(names), rule)


def test_ptrace_and_process_memory_access_are_gone():
    names = {n for r in _allowed_rules() for n in r["names"]}
    assert not names & {"ptrace", "process_vm_readv", "process_vm_writev"}
