import zlib
from types import SimpleNamespace as Row

import httpx
import pytest

from backend import one_page
from backend.compile_client import CompileResult

JOB = Row(title="Backend Intern", description="Python and PostgreSQL", fit=None)


def content(*entries):
    return {"profile": {"name": "Zz", "email": "zz@example.com"}, "entries": [
        {"type": kind, "title": kind, "organization": None, "start": None, "end": None, "location": None, "bullets": bullets,
         "hard_skills": [], "soft_skills": []} for kind, bullets in entries]}


LONG = content(("professional", ["Python API", "Ran events", "PostgreSQL schema", "Wrote posts"]), ("education", []),
               ("project", ["Python CLI"]), ("project", ["Python bot"]), ("project", ["Painted a wall"]))


def pdf(pages, packed=True):
    tree = f"<< /Type /Pages /Count {pages} /Kids [1 0 R] >>".encode()
    return b"%PDF-1.7\n5 0 obj << /Type /ObjStm /N 1 >>\nstream\n" + zlib.compress(tree) + b"\nendstream" if packed else b"%PDF-1.7 " + tree


@pytest.fixture
def worker(monkeypatch):
    """A page holds `worker.room` bullets."""
    state = Row(room=100, calls=0)

    def compile_pdf(*, body, **_):
        state.calls += 1
        return CompileResult(200, pdf=pdf(1 if body.count("\\item") <= state.room else 2))
    monkeypatch.setattr(one_page, "compile_pdf", compile_pdf)
    monkeypatch.setattr(one_page.settings, "render_worker_url", "http://worker")
    return state


def bullets(c):
    return [b for e in c["entries"] for b in e["bullets"]]


def test_pages_are_counted_in_a_packed_or_a_plain_pdf():
    assert (one_page.page_count(pdf(3)), one_page.page_count(pdf(2, packed=False)), one_page.page_count(b"%PDF")) == (3, 2, 0)


def test_what_fits_is_left_alone(worker):
    assert one_page.one_page(LONG, JOB, "classic", "") == LONG and worker.calls == 1


def test_the_least_related_goes_first_and_no_more_than_needed(worker):
    worker.room = 5
    assert bullets(one_page.one_page(LONG, JOB, "classic", "")) == ["Python API", "PostgreSQL schema", "Python CLI", "Python bot", "Painted a wall"]
    worker.room = 4
    assert bullets(one_page.one_page(LONG, JOB, "classic", "")) == ["Python API", "PostgreSQL schema", "Python CLI", "Python bot"]


def test_a_resume_that_cannot_fit_stays_whole(worker):
    worker.room = 1
    assert one_page.one_page(LONG, JOB, "classic", "") == LONG


@pytest.mark.parametrize("answer", [httpx.ConnectTimeout("zz"), CompileResult(429), CompileResult(200, pdf=b"%PDF")])
def test_a_worker_that_cannot_answer_changes_nothing(worker, monkeypatch, answer):
    def compile_pdf(**_):
        if isinstance(answer, Exception):
            raise answer
        return answer
    monkeypatch.setattr(one_page, "compile_pdf", compile_pdf)
    assert one_page.one_page(LONG, JOB, "classic", "") == LONG


@pytest.mark.parametrize(("stage", "title", "yes"), [("junior", "Engineer", True), (None, "Engineer", True), ("experienced", "Engineer", False),
                                                    ("experienced", "Engineering Intern", True)])
def test_one_page_is_for_everyone_but_the_experienced(stage, title, yes):
    assert one_page.wanted(stage, Row(title=title, fit=None)) is yes
    assert one_page.wanted(stage, None) is (stage != "experienced")


def test_a_weak_project_goes_before_the_best_one_loses_a_line(worker):
    many = content(("project", ["Python API", "PostgreSQL schema", "Shipped it"]), ("project", ["Python CLI"]), ("project", ["Python bot"]), ("project", ["Painted a wall"]))
    worker.room = 5
    assert bullets(one_page.one_page(many, JOB, "classic", "")) == ["Python API", "PostgreSQL schema", "Shipped it", "Python CLI", "Python bot"]


def test_past_four_jobs_the_weakest_go_and_the_best_keep_two_lines(worker):
    jobs = content(*[("professional", b) for b in (["Ran events", "Wrote posts"], ["Python API", "PostgreSQL schema"], ["Python CLI", "Python bot"],
                                                   ["Sold shoes"], ["Python ETL", "PostgreSQL dump"], ["Sold hats"])], ("education", ["Taught chess"]))
    worker.room = 9
    assert bullets(one_page.one_page(jobs, JOB, "classic", "")) == ["Ran events", "Wrote posts", "Python API", "PostgreSQL schema", "Python CLI",
                                                                   "Python bot", "Python ETL", "PostgreSQL dump", "Taught chess"]


def test_past_four_jobs_the_two_newest_stay(worker):
    jobs = content(*[("professional", b) for b in (["Sold shoes"], ["Python CLI"], ["Ran events"], ["PostgreSQL dump"], ["Python bot"])])
    for e, (start, end) in zip(jobs["entries"], [("2025-12", "2026-03"), ("2024", "2025"), ("2025-04", None), ("2023", "2024"), ("2022", "2023")]):
        e |= {"start": start, "end": end}
    worker.room = 4
    kept = bullets(one_page.one_page(jobs, JOB, "classic", ""))
    assert len(kept) == 4 and {"Ran events", "Sold shoes"} <= set(kept)


def test_four_jobs_or_fewer_all_stay(worker):
    jobs = content(*[("professional", ["Python API", "Ran events"])] * 4, ("project", ["Python CLI"]), ("project", ["Python bot"]))
    worker.room = 6
    assert len(one_page.one_page(jobs, JOB, "classic", "")["entries"]) == 6


def test_a_line_with_tools_outlasts_one_with_common_words(worker):
    app = content(("project", ["Led an app that helps students with python classes", "Built the backend with FastAPI and JWT", "Set up Docker"]),
                  ("education", ["Represent a class", "Took part in a contest"]))
    app["entries"][0]["hard_skills"] = ["FastAPI", "JWT", "Docker"]
    worker.room = 4
    assert "Built the backend with FastAPI and JWT" in bullets(one_page.one_page(app, JOB, "classic", ""))
    worker.room = 3
    kept = bullets(one_page.one_page(app, JOB, "classic", ""))
    assert "Built the backend with FastAPI and JWT" in kept and "Set up Docker" in kept


def test_what_still_fits_is_put_back(worker, monkeypatch):
    # the page takes 5 lines and the long one is 4: a long line's cut leaves room for a short one cut before it
    long = "Ran an event with everybody in it"
    monkeypatch.setattr(one_page, "compile_pdf", lambda *, body, **_: CompileResult(200, pdf=pdf(1 if body.count("\\item") + 3 * body.count(long) <= 5 else 2)))
    c = content(("professional", ["Python API", "PostgreSQL schema", "Wrote", long]))
    c["entries"][0]["bullets"] = ["Python API", "PostgreSQL schema", long, "Wrote"]
    assert bullets(one_page.one_page(c, JOB, "classic", "")) == ["Python API", "PostgreSQL schema", "Wrote"]


def test_smaller_margins_are_tried_before_a_cut_and_a_look_they_chose_stays(monkeypatch, worker):
    monkeypatch.setattr(one_page, "compile_pdf", lambda *, tex, **_: CompileResult(200, pdf=pdf(1 if "margin=0.3in" in tex else 2)))
    tex = "\\documentclass[11pt]{article}\\begin{document}\\input{body}\\end{document}"
    fitted = one_page.one_page(LONG, None, "classic", tex)
    assert fitted == LONG | {"setup": {"margin": "narrow"}}
    wide = LONG | {"setup": {"font": None, "size": None, "margin": "wide"}}
    assert one_page.one_page(wide, None, "classic", tex) == wide
