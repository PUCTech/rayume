"""What a hiring system reads: the text of the PDF every template makes, in the order the file holds it.

Needs a LaTeX worker, so it runs where LATEX_WORKER_URL is set (the worker's CI, .github/workflows/latex-worker.yml).
A template that fails is fixed or removed: "ATS-safe" is a promise the site makes.
"""

import io
import json
import os
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor

import pypdfium2
import pytest
from pypdf import PdfReader

from backend.compile_client import compile_pdf
from backend.latex import build_body, document, words_for
from backend.schemas import ResumeContent
from backend.seed import RESUMES, TEMPLATES

URL = os.environ.get("LATEX_WORKER_URL")
TOKEN = os.environ.get("LATEX_WORKER_TOKEN", "")


def entry(kind, title, organization, start, end, bullets=(), skills=()):
    return {"type": kind, "title": title, "organization": organization, "start": start, "end": end, "location": None,
            "bullets": list(bullets), "hard_skills": list(skills), "soft_skills": []}


RESUME = {
    "pt-BR": {
        "profile": {"name": "Júlia Conceição", "email": "julia@example.com", "phone": "+55 11 98765-4321", "address": "São Paulo, SP",
                    "summary": "Estudante de computação que constrói APIs e já pôs dois produtos no ar.",
                    "links": [{"label": "GitHub", "url": "https://github.com/example"}]},
        "entries": [
            entry("professional", "Estagiária de backend", "Padaria & Cia", "2025-02", None, [
                "Desenvolvi a API que registra os pedidos de 40 restaurantes, com testes de integração e documentação para a equipe de suporte",
                "Reduzi em 30% o tempo de fechamento do caixa com um relatório automático"], ["Python", "PostgreSQL"]),
            entry("professional", "Monitora de laboratório", "Colégio Avançar", "2024-03", "2024-12", ["Ensinei lógica de programação a 25 alunos"]),
            entry("project", "Fila do bandejão", None, "2024-03", "2024-11", ["Criei um app que mostra a fila do refeitório, usado por 600 alunos"], ["React"]),
            entry("education", "Ciência da Computação", "PUC-SP", "2023-02", "2026-12"),
            entry("certification", "Fundamentos de nuvem", "Amazon", "2024-08", "2024-08"),
            entry("volunteering", "Tutora de matemática", "Cursinho Popular", "2022-03", "2023-01", ["Preparei aulões de revisão para vestibulandos"]),
        ],
    },
    "en": {
        "profile": {"name": "Zoë Fitzgerald", "email": "zoe@example.com", "phone": "+1 555 010 4477", "address": "Austin, TX",
                    "summary": "Computer science student who ships and maintains small web products.",
                    "links": [{"label": "GitHub", "url": "https://github.com/example"}]},
        "entries": [
            entry("professional", "Software Intern", "Flint & Co", "2025-02", None, [
                "Built the API that records orders for 40 restaurants, with integration tests and a guide the support team follows every day",
                "Cut closing time by 30% with an automatic report"], ["Python", "PostgreSQL"]),
            entry("professional", "Lab Assistant", "Field College", "2024-03", "2024-12", ["Taught programming basics to 25 students"]),
            entry("project", "Cafeteria queue", None, "2024-03", "2024-11", ["Made an app that shows the queue in real time, used by 600 students"], ["React"]),
            entry("education", "Computer Science", "State University", "2023-02", "2026-12"),
            entry("certification", "Cloud Fundamentals", "Amazon", "2024-08", "2024-08"),
            entry("volunteering", "Math Tutor", "Open Classroom", "2022-03", "2023-01", ["Prepared weekly review classes"]),
        ],
    },
}
TITLES = {"professional": "Experience", "project": "Projects", "education": "Education", "certification": "Certifications", "volunteering": "Volunteering"}


def flat(text: str) -> str:
    """Letters and digits only: case, spacing and the kind of dash are the template's to choose."""
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", text)).casefold()


def templates() -> list[str]:
    imported = json.loads((RESUMES.parent / "app/[lang]/templates/overleaf.json").read_text())
    return [t["slug"] for t in TEMPLATES] + [t["file"] for t in imported]


def problems(text: str, resume: dict, language: str) -> list[str]:
    said, words, wrong = flat(text), words_for(language), []
    p = resume["profile"]
    for value in (p["name"], p["email"], p["phone"], p["address"], p["summary"], p["links"][0]["label"]):
        if flat(value) not in said:
            wrong.append(f"missing: {value}")
    # each section is one run of text, from its heading to the next one, wherever the template puts it
    heads = {t: said.find(flat(words[title])) for t, title in TITLES.items()}
    heads["summary"] = said.find(flat(words["Summary"] + p["summary"]))
    heads["skills"] = said.rfind(flat(words["Technical Skills"]))
    wrong += [f"no heading: {k}" for k, at in heads.items() if at < 0]
    for kind in TITLES:
        start = heads[kind]
        end = min([at for at in heads.values() if at > start], default=len(said))
        section, at = said[start:end], 0
        entries = [e for e in resume["entries"] if e["type"] == kind]
        firsts = []
        for e in entries:
            both = [section.find(flat(v)) for v in (e["title"], e["organization"]) if v]
            firsts.append(min(both))
            for value in filter(None, (e["title"], e["organization"])):
                if flat(value) not in section:
                    wrong.append(f"not in its section: {value}")
        for e, first, after in zip(entries, firsts, [*firsts[1:], len(section)]):
            own = section[max(first, 0):after]
            for when in (e["start"], e["end"]) if kind != "project" else ():
                if when:
                    year = when[:4]
                    if year not in own:
                        wrong.append(f"date away from its entry: {when} {e['title']}")
            at = 0
            for b in e["bullets"]:
                found = own.find(flat(b), at)
                if found < 0:
                    wrong.append(f"broken, or out of its entry: {b}")
                at = max(at, found)
    for s in ("Python", "PostgreSQL", "React"):
        if flat(s) not in said:
            wrong.append(f"missing: {s}")
    return wrong


def plain(resume: dict, language: str) -> list[str]:
    """The resume as lines of text, as a template with nothing wrong gives it."""
    words, p = words_for(language), resume["profile"]
    lines = [p["name"], p["address"], p["email"], p["phone"], p["links"][0]["label"], words["Summary"], p["summary"]]
    for kind, title in TITLES.items():
        lines.append(words[title])
        for e in (e for e in resume["entries"] if e["type"] == kind):
            lines += [f"{e['title']} {e['organization'] or ''} {e['start']} {e['end'] or words['present']}", *e["bullets"]]
    return [*lines, words["Technical Skills"], "Python, PostgreSQL, React"]


def source(slug: str) -> str:
    return next(p for p in (RESUMES / f"{slug}.tex", RESUMES / "overleaf" / f"{slug}.tex") if p.exists()).read_text()


@pytest.mark.parametrize("language", RESUME)
def test_the_check_sees_what_breaks(language):
    resume = RESUME[language]
    lines = plain(resume, language)
    assert problems("\n".join(lines), resume, language) == []
    bullet = next(i for i, line in enumerate(lines) if line == resume["entries"][2]["bullets"][0])
    moved = [*lines[:bullet], *lines[bullet + 1:], lines[bullet]]
    assert problems("\n".join(moved), resume, language)  # read after the rest, away from its entry
    assert problems("\n".join(lines).replace("ã", "a").replace("ë", "e"), resume, language)  # an accent lost
    assert problems("\n".join(lines).replace("40", "Amazon 40"), resume, language)  # two columns read as one


@pytest.mark.skipif(not URL, reason="LATEX_WORKER_URL isn't set")
@pytest.mark.parametrize("language", RESUME)
def test_a_hiring_system_reads_every_template(language):
    resume = RESUME[language]
    body = build_body(ResumeContent.model_validate({**resume, "language": language}))

    def read(slug: str) -> list[str]:
        out = compile_pdf(url=URL, token=TOKEN, template=slug, tex=source(slug), body=body, timeout=60)
        if not out.pdf:
            return [f"doesn't compile: {out.error_lines[:2]}"]
        text = "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(out.pdf)).pages)
        return problems(text, resume, language)

    with ThreadPoolExecutor(2) as pool:
        found = dict(zip(templates(), pool.map(read, templates())))
    failed = [f"{slug}: {w}" for slug, wrong in found.items() for w in wrong]
    assert not failed, "\n" + "\n".join(failed)


# rayume-alphabets.sty: a letter without a font drops out of the PDF, and nothing else says so
ALPHABETS = {
    "no kana": ["Разработала <b>сервис</b> на <i>Python</i>, їжак и ґанок", "Μηχανικός λογισμικού στην <i>Αθήνα</i>",
                "负责开发公司的<b>核心支付系统</b>（使用Python和Go），将处理时间缩短了百分之五十", "서울에서 <b>소프트웨어</b> 엔지니어로 일했습니다"],
    "kana": ["東京のスタートアップで「決済サービス」を開発し、<b>処理時間</b>を半分にしました"],
}


@pytest.mark.skipif(not URL, reason="LATEX_WORKER_URL isn't set")
@pytest.mark.parametrize("letters", ALPHABETS)
def test_every_template_prints_every_alphabet(letters):
    bullets = ALPHABETS[letters]
    content = ResumeContent.model_validate({
        "profile": {"name": "Анна 田中", "email": "anna@example.com", "links": []},
        "entries": [entry("professional", "Инженер", "Яндекс", "2025-02", None, bullets)]})

    def typeset(slug: str):
        tex, body = document(source(slug), content)
        return compile_pdf(url=URL, token=TOKEN, template=slug, tex=tex, body=body, timeout=60)

    def read(out) -> list[str]:
        if not out.pdf:
            return [f"doesn't compile: {out.error_lines[:2]}"]
        # PDFium (Chrome's reader): the Chinese and Japanese fonts use Adobe's standard character tables, which pypdf lacks.
        # It isn't thread-safe, so only the compiling runs in the pool
        said = flat("".join(page.get_textpage().get_text_range() for page in pypdfium2.PdfDocument(out.pdf)))
        return [f"missing: {v}" for v in ("Анна", "田中", "Инженер", "Яндекс", *bullets) if flat(re.sub("</?[bi]>", "", v)) not in said]

    with ThreadPoolExecutor(2) as pool:
        found = {slug: read(out) for slug, out in zip(templates(), pool.map(typeset, templates()))}
    failed = [f"{slug}: {w}" for slug, wrong in found.items() for w in wrong]
    assert not failed, "\n" + "\n".join(failed)
