from types import SimpleNamespace as Row

import pytest

from backend.latex import build_body
from backend.resume_tailor import closest, fits_one_page, for_internship, grounded, lost, newest_first, stems, worth_it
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


ASKED = stems("Build REST APIs in Python with PostgreSQL relational databases")


@pytest.mark.parametrize(("rewrite", "original", "kept"), [
    ("Built an async pipeline archiving files via Graph into S3", "Built an asynchronous pipeline to archive files through Graph into S3", False),
    ("Built a dashboard with React and PostgreSQL", "Built a dashboard with React and Supabase", True),  # the job's word
    ("Wrote a game in Godot where two players trade cards by turns", "Wrote a game where two players trade cards by turns", True),  # a tool it left out
    ("Criei um jogo da velha com TypeScript e MySQL", "Criei um jogo da velha com Typescript e Mysql", True),  # spelled right
    ("Cut report time from 2h to 10 min with a FastAPI service", "Built a FastAPI service for 3 clinics, cut report time from 2h to 10 min", True),
])
def test_a_rewrite_has_to_earn_its_place(rewrite, original, kept):
    best, ratio = closest(rewrite, ["Something else entirely", original])
    assert best == original and worth_it(rewrite, original, ratio, ASKED) is kept


def test_a_fact_is_lost_when_its_number_or_its_words_are_gone():
    login = "Implementei autenticação (login e cadastro)"
    assert lost(login, ["Desenvolvi plataforma web com PHP"]) and not lost(login, ["Implementei login, cadastro e autenticação em PHP"])
    assert lost("Levantei dados com 52 estudantes", ["Levantei dados com estudantes"])


@pytest.mark.parametrize("text,new", [
    ("Wrote 40 tests in Python", []),
    ("Wrote 4 tests", ["4"]),  # part of the source's 40 isn't in it
    ("GraphQL and Python tests", ["GraphQL"]),  # a sentence's first word, when it's clearly a name
    ("Wrote 40 tests at Google", ["Google"]),
])
def test_unsupported_names_what_the_source_does_not_say(text, new):
    from backend.resume_tailor import unsupported
    assert unsupported(text, "Wrote 40 tests in Python") == new


@pytest.mark.parametrize("text,source,new", [
    ("Modelled PostgreSQL tables", "Modelled tables in Supabase", []),
    ("Built React pages in Next.js", "Built pages in Next.js", []),
    ("Built Next.js pages", "Built React pages", ["Next.js"]),  # it only goes one way
    ("Built REST services in FastAPI", "Built services in FastAPI", ["REST"]),  # likely isn't by definition
    ("Built it with Java", "Built it with JavaScript", ["Java"]),  # a name inside another isn't that name
    ("Styled it with CSS", "Wrote it in C", ["CSS"]),
    ("Styled HTML/CSS pages in Recife-PE", "Styled pages in HTML5 and CSS3, Recife, PE", []),
    ("Wrote HTML/Django pages", "Wrote HTML pages", ["HTML/Django"]),
])
def test_a_name_may_come_from_what_a_tool_is_and_nothing_looser(text, source, new):
    from backend.resume_tailor import unsupported
    assert unsupported(text, source) == new
