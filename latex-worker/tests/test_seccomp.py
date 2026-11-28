"""The seccomp profile the container runs with (latex-worker/seccomp.json).

It is Docker's default profile (moby/profiles, seccomp/default.json, at a0fa708) plus pivot_root, the one
syscall the jail needs that the default blocks (traced: bwrap + Tectonic make 66 distinct syscalls, and this is
the only one missing from the default). ptrace and the process_vm calls are removed: nothing here uses them.
"""

import json
import pathlib

PROFILE = pathlib.Path(__file__).resolve().parents[1] / "seccomp.json"

# calls that can load code into the kernel, read other processes' memory, or reach the kernel's hardware and keys
DANGEROUS = {
    "kexec_load", "kexec_file_load", "init_module", "finit_module", "delete_module", "bpf", "perf_event_open",
    "userfaultfd", "open_by_handle_at", "add_key", "keyctl", "request_key", "ptrace", "process_vm_readv",
    "process_vm_writev",
}


def _profile():
    return json.loads(PROFILE.read_text())


def _allowed_rules():
    return [r for r in _profile()["syscalls"] if r["action"] == "SCMP_ACT_ALLOW"]


def test_default_action_blocks_everything_not_listed():
    assert _profile()["defaultAction"] == "SCMP_ACT_ERRNO"


def test_pivot_root_is_the_only_unconditional_addition():
    last = _profile()["syscalls"][-1]
    assert last["names"] == ["pivot_root"] and last["action"] == "SCMP_ACT_ALLOW"
    assert not last.get("args") and not last.get("includes") and not last.get("excludes")


def test_no_dangerous_call_is_allowed_without_a_capability():
    for rule in _allowed_rules():
        unconditional = not (rule.get("includes") or {}).get("caps")
        if unconditional:
            assert not (DANGEROUS & set(rule["names"])), rule


def test_the_dangerous_calls_that_remain_need_a_capability_the_container_drops():
    # the container runs with cap_drop ALL, so these rules can't match there
    for rule in _allowed_rules():
        names = DANGEROUS & set(rule["names"])
        if names:
            assert (rule.get("includes") or {}).get("caps"), (sorted(names), rule)


def test_ptrace_and_process_memory_access_are_gone():
    names = {n for r in _allowed_rules() for n in r["names"]}
    assert not names & {"ptrace", "process_vm_readv", "process_vm_writev"}
