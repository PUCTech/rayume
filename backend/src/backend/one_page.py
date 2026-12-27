"""A resume set tighter, then cut, until its typeset page count is one (docs/direction.md, Length)."""

import logging
import re
import zlib

import httpx

from .compile_client import compile_pdf
from .config import settings
from .latex import document
from .models import JobPosting
from .resume_tailor import for_internship, says, stems
from .schemas import ResumeContent

log = logging.getLogger(__name__)
PUT_BACK = 4  # each try is a compile
# tried before any line is cut: small margins cost the reader less than a missing project
TIGHTER = ({"margin": "narrow"}, {"margin": "narrow", "size": "10"})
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
    return user_stage != "experienced" or for_internship(job)


def cut_order(content: dict, job: str) -> list[tuple[int, int | None]]:
    """What to leave out, first to last, as (entry, bullet), or (entry, None) for a whole one. What says least to the job
    goes first, and of two alike the older: a word in common counts one, a tool of the entry's counts two, or "helped
    students with their classes" outlasts "FastAPI and JWT". Every job and degree stays, with at least a bullet, and so do two
    projects. Someone with more than four jobs keeps the two newest (a side role they still have mustn't push out their last job) and the two best jobs and projects after them instead: four
    that say something beat ten with a line each."""
    asked, entries = stems(job), content["entries"]
    left = {i: list(range(len(e["bullets"]))) for i, e in enumerate(entries)}

    def related(i: int, *texts: str) -> int:
        said = " ".join(texts)
        return len(stems(said) & asked) + 2 * sum(says(said.lower(), s.lower()) for s in entries[i]["hard_skills"])

    def bullets(keep: int) -> list[tuple]:
        # an entry's second line is worth a little more than another's third
        return [(related(i, entries[i]["bullets"][j]) + 3 * (len(js) == 2), -i, -j) for i, js in left.items() if len(js) > keep for j in js]

    many = sum(e["type"] == "professional" for e in entries) > 4
    newest = sorted((i for i in left if entries[i]["type"] == "professional"),
                 key=lambda i: (entries[i]["end"] or ("9999" if entries[i]["start"] else ""), entries[i]["start"] or "", -i))[-2:]
    order: list[tuple[int, int | None]] = []
    while True:
        projects = [i for i in left if entries[i]["type"] == "project"]
        # past three projects the weakest goes before the best one loses a line
        if len(projects) <= 3 and bullets(2):
            _, i, j = min(bullets(1))
            left[-i].remove(-j)
            order.append((-i, -j))
            continue
        jobs = [i for i in left if entries[i]["type"] == "professional"]
        extra = ((projects if len(projects) > 2 else []) + [i for i in left if entries[i]["type"] == "volunteering"]
                 or ([i for i in jobs if i not in newest] + projects if many and len(jobs) + len(projects) > 4 else []))
        if extra:
            i = min(extra, key=lambda i: (related(i, entries[i]["title"], *entries[i]["bullets"], *entries[i]["hard_skills"]), -i))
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


def tighter(content: dict) -> list[dict]:
    """`content` in each look worth trying before a cut. What the person chose in its setup stays."""
    mine = {k: v for k, v in (content.get("setup") or {}).items() if v}
    looks = [content | {"setup": look | mine} for look in TIGHTER]
    return [c for i, c in enumerate(looks) if c["setup"] != mine and c not in looks[:i]]


def one_page(content: dict, job: JobPosting | None, template: str, tex: str) -> dict:
    """`content` on one page: in smaller margins and type where that does it, else also with as little left out as it takes. As it is when it already fits, when nothing makes it fit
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

    whole = content
    try:
        if fits(content):
            return content
        for content in tighter(whole):
            if fits(content):
                return content
        order = cut_order(content, f"{job.title} {job.description}" if job else "")
        low, high, best = 1, len(order), 0
        while low <= high:
            n = (low + high) // 2
            if fits(without(content, order[:n])):
                best, high = n, n - 1
            else:
                low = n + 1
        # the last cut may have freed more than was missing: put back what fits, the best first
        cuts = order[:best]
        for cut in order[:best][:-1][::-1][:PUT_BACK]:
            if fits(without(content, fewer := [c for c in cuts if c != cut])):
                cuts = fewer
        return without(content, cuts) if cuts else whole
    except (httpx.HTTPError, ValueError) as e:
        log.warning("one_page skipped: %s", type(e).__name__ if isinstance(e, httpx.HTTPError) else e)
        return whole
