"""A tailored resume cut until its typeset page count is one (docs/direction.md, Length)."""

import logging
import re
import zlib

import httpx

from .compile_client import compile_pdf
from .config import settings
from .latex import document
from .models import JobPosting
from .resume_tailor import for_internship, stems
from .schemas import ResumeContent

log = logging.getLogger(__name__)
_COUNT = re.compile(rb"/Type\s*/Pages\b[^>]*?/Count\s+(\d+)|/Count\s+(\d+)[^>]*?/Type\s*/Pages\b")


def page_count(pdf: bytes) -> int:
    """From the page tree, which TeX writes inside a compressed object stream. 0 when it can't be found."""
    parts = [pdf]
    for stream in re.findall(rb"/ObjStm\b.*?stream\r?\n(.*?)endstream", pdf, re.DOTALL):
        try:
            parts.append(zlib.decompressobj().decompress(stream))
        except zlib.error:
            continue
    return max((int(a or b) for part in parts for a, b in _COUNT.findall(part)), default=0)


def wanted(user_stage: str | None, job: JobPosting | None) -> bool:
    return job is not None and (user_stage != "experienced" or for_internship(job))


def cut_order(content: dict, job: str) -> list[tuple[int, int | None]]:
    """What to leave out, first to last, as (entry, bullet), or (entry, None) for a whole one. The least related to the job
    goes first, and of two alike the older. Every job and degree stays, with at least a bullet, and so do two
    projects. Someone with more than four jobs keeps the newest and the three best jobs and projects after it instead: four
    that say something beat ten with a line each."""
    asked, entries = stems(job), content["entries"]
    left = {i: list(range(len(e["bullets"]))) for i, e in enumerate(entries)}

    def related(*texts: str) -> int:
        return len(stems(" ".join(texts)) & asked)

    def bullets(keep: int) -> list[tuple]:
        return [(related(entries[i]["bullets"][j]), -i, -j) for i, js in left.items() if len(js) > keep for j in js]

    many = sum(e["type"] == "professional" for e in entries) > 4
    order: list[tuple[int, int | None]] = []
    while True:
        projects = [i for i in left if entries[i]["type"] == "project"]
        # past three projects the weakest goes before the best one loses a line
        if len(projects) <= 3 and (found := bullets(2)):
            _, i, j = min(found)
            left[-i].remove(-j)
            order.append((-i, -j))
            continue
        jobs = [i for i in left if entries[i]["type"] == "professional"]
        extra = ((projects if len(projects) > 2 else []) + [i for i in left if entries[i]["type"] == "volunteering"]
                 or (jobs[1:] + projects if many and len(jobs) + len(projects) > 4 else []))
        if extra:
            i = min(extra, key=lambda i: (related(entries[i]["title"], *entries[i]["bullets"], *entries[i]["hard_skills"]), -i))
            del left[i]
            order.append((i, None))
        elif found := bullets(1):
            _, i, j = min(found)
            left[-i].remove(-j)
            order.append((-i, -j))
        else:
            return order


def without(content: dict, cuts: list[tuple[int, int | None]]) -> dict:
    gone = set(cuts)
    return content | {"entries": [
        e | {"bullets": [b for j, b in enumerate(e["bullets"]) if (i, j) not in gone]}
        for i, e in enumerate(content["entries"]) if (i, None) not in gone]}


def one_page(content: dict, job: JobPosting, template: str, tex: str) -> dict:
    """`content` with as little left out as makes it one page. As it is when it already fits, when nothing makes it fit
    (two whole pages beat two gutted ones), or when the worker can't answer: a resume a bit long beats none."""
    if not settings.render_worker_url:
        return content

    def fits(c: dict) -> bool:
        source, body = document(tex, ResumeContent.model_validate(c))
        result = compile_pdf(url=settings.render_worker_url, token=settings.compile_token, template=template, tex=source,
                             body=body, timeout=15)
        pages = page_count(result.pdf) if result.pdf else 0
        if not pages:
            raise ValueError(f"No page count (worker answered {result.status_code})")
        return pages == 1

    try:
        if fits(content):
            return content
        order = cut_order(content, f"{job.title} {job.description}")
        low, high, best = 1, len(order), None
        while low <= high:
            n = (low + high) // 2
            shorter = without(content, order[:n])
            if fits(shorter):
                best, high = shorter, n - 1
            else:
                low = n + 1
        return best or content
    except (httpx.HTTPError, ValueError) as e:
        log.warning("one_page skipped: %s", type(e).__name__ if isinstance(e, httpx.HTTPError) else e)
        return content
