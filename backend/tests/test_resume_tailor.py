from types import SimpleNamespace as Row

import pytest

from backend.latex import build_body
from backend.resume_tailor import fits_one_page, for_internship, grounded, newest_first
from backend.schemas import ResumeContent


def entry(id, start, end, bullets=()):
    return Row(public_id=id, data={"start": start, "end": end, "bullets": list(bullets)})


def test_entries_print_newest_first_whatever_the_model_says():
    rows = [entry("undated", None, None), entry("school", "2022-02", "2024-12"), entry("old job", "2024", "2025-07"),
            entry("current", "2025-01", None), entry("degree", "2026-02", "2029-12"), entry("newer current", "2026-09", None), entry("undated 2", None, None)]
    assert newest_first(rows) == ["newer current", "current", "degree", "old job", "school", "undated", "undated 2"]


@pytest.mark.parametrize(("title", "seniority", "is_one"), [
    ("Software Engineer, Internship - 2027", None, True), ("Estagiário(a) de Desenvolvimento", None, True), ("Programa de Estágio B3", None, True),
    ("Short Job", "intern", True), ("Internal Tools Engineer", None, False), ("Backend Developer", "junior", False),
])
def test_an_internship_is_known_by_its_title_or_its_score(title, seniority, is_one):
    assert for_internship(Row(title=title, fit={"seniority": seniority} if seniority else None)) is is_one


def test_education_prints_first_for_an_internship():
    content = {"profile": {"name": "Zz", "email": "zz@example.com"}, "entries": [
        {"type": kind, "title": kind, "organization": "Zz", "start": "2025-01", "end": None, "location": None, "bullets": [], "hard_skills": [], "soft_skills": []}
        for kind in ("professional", "education")]}
    first = build_body(ResumeContent.model_validate(content | {"education_first": True}))
    usual = build_body(ResumeContent.model_validate(content))
    assert first.index("{Education}") < first.index("{Experience}") and usual.index("{Education}") > usual.index("{Experience}")


def test_a_short_master_fits_the_page_and_a_long_one_does_not():
    assert fits_one_page([entry("a", None, None, ["x" * 120] * 4)] * 5)
    assert not fits_one_page([entry("a", None, None, ["x" * 170] * 5)] * 6)


def test_the_first_person_is_the_same_claim():
    assert grounded("Liderei o projeto", "Liderou o projeto") and not grounded("Liderei o projeto", "Ajudei no projeto")
