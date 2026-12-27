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
    assert not one_page.wanted(stage, None)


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


def test_four_jobs_or_fewer_all_stay(worker):
    jobs = content(*[("professional", ["Python API", "Ran events"])] * 4, ("project", ["Python CLI"]), ("project", ["Python bot"]))
    worker.room = 6
    assert len(one_page.one_page(jobs, JOB, "classic", "")["entries"]) == 6
