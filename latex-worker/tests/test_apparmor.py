"""The AppArmor profile the container runs under (latex-worker/apparmor/latex-worker).

It grants what the jail needs and nothing about processes or the kernel beyond that. CI loads it and proves the
jail runs under it (.github/workflows/latex-worker.yml); these checks keep its shape from drifting.
"""

import pathlib

PROFILE = (pathlib.Path(__file__).resolve().parents[1] / "apparmor" / "latex-worker").read_text()
RULES = {line.strip() for line in PROFILE.splitlines() if line.strip() and not line.strip().startswith("#")}


def test_profile_is_named_for_the_container():
    assert "profile latex-worker " in PROFILE


def test_the_jail_grants_are_present():
    for grant in ("userns,", "mount,", "umount,", "pivot_root,"):
        assert grant in RULES, grant


def test_no_grant_for_ptrace_or_other_processes():
    assert not any("ptrace" in r or "signal (receive)" in r or "/proc/*/mem" in r for r in RULES)
