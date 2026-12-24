"""Compare with master (docs/backend/mcp.md): the resume and the Master Resume, each typeset with what
differs marked in the PDF itself, word by word, as GitHub's prose diff and latexdiff do.

The two are diffed as data, not as PDFs: entries match by title, organization and start (the facts the tailor copies
from the database), a resume's bullets pair with their entry's master bullets by likeness, and the words of each
pair are compared. The resume side marks what it added or changed; the master side, what the resume left out.

Marks travel through the escaper as private-use characters (which nothing else writes, and which are stripped from
the user's text first) and become \\rayadd{...} and \\raydel{...} in the body: a tinted box behind each word,
with no new LaTeX package, since xcolor is in every template's cache already.

The editor's Compare matches the same way (frontend/app/[lang]/resumes/diff.ts): change both.
"""

import re
from difflib import SequenceMatcher
from typing import Literal

from pydantic import BaseModel, Field

from .latex import _TAG, build_body, skill_groups
from .schemas import ResumeContent

ADD = (chr(0xE000), chr(0xE001))
DEL = (chr(0xE002), chr(0xE003))
# the space between two marked words, tinted too: the run reads as one band, and the line can still break there
GAP = {ADD: chr(0xE004), DEL: chr(0xE005)}
_SENTINELS = re.compile(f"[{chr(0xE000)}-{chr(0xE005)}]")
_MACROS = {ADD[0]: "\\rayadd{", ADD[1]: "}", DEL[0]: "\\raydel{", DEL[1]: "}", GAP[ADD]: "\\rayaddsp ", GAP[DEL]: "\\raydelsp "}

# the success and error tokens (docs/design/SYSTEM.md): their -text shade on a light tint of the colour.
# Each word's box reaches into the spaces beside it (never past what a space can shrink to), and the space between
# two marked words is tinted glue that stretches with the line; the box is smashed and kerned back, so the marked
# page keeps the plain page's lines and line breaks.
PREAMBLE = r"""\usepackage{xcolor}
\definecolor{rayaddbg}{HTML}{D2E5DC}\definecolor{rayaddfg}{HTML}{135C3C}
\definecolor{raydelbg}{HTML}{F4DBD9}\definecolor{raydelfg}{HTML}{9A1F1A}
\DeclareRobustCommand{\raymark}[3]{\begingroup\setlength{\fboxsep}{0.8pt}\dimen0=\dimexpr(\fontdimen2\font-\fontdimen4\font)/2-\fboxsep\relax\kern-\dimexpr\dimen0+\fboxsep\relax\smash{\colorbox{#1}{\kern\dimen0\vphantom{Ay}\textcolor{#2}{#3}\kern\dimen0}}\kern-\dimexpr\dimen0+\fboxsep\relax\endgroup}
\DeclareRobustCommand{\rayadd}[1]{\raymark{rayaddbg}{rayaddfg}{#1}}
\DeclareRobustCommand{\raydel}[1]{\raymark{raydelbg}{raydelfg}{#1}}
\newcommand{\raygap}[1]{{\color{#1}\leaders\hrule height\dimexpr\fontcharht\font`A+0.8pt\relax depth\dimexpr\fontchardp\font`y+0.8pt\relax\hskip\fontdimen2\font plus\fontdimen3\font minus\fontdimen4\font}}
\newcommand{\rayaddsp}{\raygap{rayaddbg}}\newcommand{\raydelsp}{\raygap{raydelbg}}
"""

Mark = tuple[str, str] | None


def _wrap(word: str, mark: tuple[str, str]) -> str:
    """One word marked; <b>, <i>, <u> tags stay outside the mark, so the braces nest."""
    parts = _TAG.split(word)
    return "".join(p if i % 2 or not p else f"{mark[0]}{p}{mark[1]}" for i, p in enumerate(parts))


def _join(words: list[str], marks: list[Mark]) -> str:
    """The words with their marks; two neighbours with the same mark are joined by its tinted space."""
    out = []
    for i, (word, mark) in enumerate(zip(words, marks)):
        if i:
            out.append(GAP[mark] if mark is not None and mark == marks[i - 1] else " ")
        out.append(_wrap(word, mark) if mark else word)
    return "".join(out)


def _all(text: str, mark: tuple[str, str]) -> str:
    words = text.split()
    return _join(words, [mark] * len(words))


def _key(word: str) -> str:
    # tags, case and the punctuation around a word don't make it a different word
    return _TAG.sub("", word).lower().strip(".,;:!?()\"'")


def _pair(master: str, resume: str) -> tuple[str, str]:
    """(the master's text with what the resume dropped marked, the resume's with what it added marked)"""
    a, b = master.split(), resume.split()
    marks_a: list[Mark] = [None] * len(a)
    marks_b: list[Mark] = [None] * len(b)
    ops = SequenceMatcher(None, [_key(w) for w in a], [_key(w) for w in b], autojunk=False).get_opcodes()
    for op, i1, i2, j1, j2 in ops:
        if op in ("delete", "replace"):
            marks_a[i1:i2] = [DEL] * (i2 - i1)
        if op in ("insert", "replace"):
            marks_b[j1:j2] = [ADD] * (j2 - j1)
    return _join(a, marks_a), _join(b, marks_b)


def _likeness(a: str, b: str) -> float:
    return SequenceMatcher(None, [_key(w) for w in a.split()], [_key(w) for w in b.split()], autojunk=False).ratio()


def _pairs(master: list[str], resume: list[str]) -> dict[int, int]:
    """Each resume bullet's likeliest master bullet, by position (at least half alike), best pairs first."""
    pairs = sorted(((_likeness(m, r), i, j) for i, m in enumerate(master) for j, r in enumerate(resume)), reverse=True)
    out: dict[int, int] = {}
    for score, i, j in pairs:
        if score < 0.5:
            break
        if i not in out.values() and j not in out:
            out[j] = i
    return out


def _bullets(master: list[str], resume: list[str]) -> tuple[list[str], list[str]]:
    """Both sides marked: each resume bullet against its pair; the rest are wholly added or wholly left out."""
    out_m = [_all(b, DEL) for b in master]
    out_r = [_all(b, ADD) for b in resume]
    for j, i in _pairs(master, resume).items():
        out_m[i], out_r[j] = _pair(master[i], resume[j])
    return out_m, out_r


def _clean(content: ResumeContent) -> ResumeContent:
    """A copy with the sentinels taken out of every string the body prints, so only ours become macros."""
    c = content.model_copy(deep=True)
    strip = lambda s: _SENTINELS.sub("", s) if s else s  # noqa: E731
    c.profile.summary = strip(c.profile.summary)
    for e in c.entries:
        e.title, e.organization = strip(e.title), strip(e.organization)
        e.bullets = [strip(b) for b in e.bullets]
        e.hard_skills = [strip(s) for s in e.hard_skills]
        e.soft_skills = [strip(s) for s in e.soft_skills]
    for g in c.skills:
        g.label, g.items = strip(g.label), [strip(s) for s in g.items]
    return c


class Change(BaseModel):
    """One difference between a resume and what it's compared with."""

    where: str = Field(description="headline, summary, skills, or the entry's title and organization")
    kind: Literal["rewritten", "added", "left_out"]
    before: str | None = Field(description="What the other side says; null when added")
    after: str | None = Field(description="What the resume says; null when left out")
    entry: int | None = Field(None, description="The entry's number in get_resume; null when the resume leaves the whole entry out")
    bullet: int | None = Field(None, description="The bullet's number in that entry; null for a bullet left out")
    experience_id: str | None = Field(None, description="The Master Resume entry left out whole")


def entry_key(e) -> tuple:
    return (e.title, e.organization, e.start)


def changes(master: ResumeContent, resume: ResumeContent, ids: dict[tuple, str] | None = None) -> list[Change]:
    """What `resume` says differently from `master`, as data: the same matching as marked_bodies. Order isn't compared.
    `ids` are the master entries' experience_ids, by entry_key."""
    def one(where: str, before: str | None, after: str | None, **at) -> list[Change]:
        words = lambda s: [_key(w) for w in (s or "").split()]  # noqa: E731
        if words(before) == words(after):
            return []
        return [Change(where=where, kind="rewritten" if before and after else "added" if after else "left_out",
                       before=before or None, after=after or None, **at)]

    out = one("headline", master.profile.profession, resume.profile.profession) + one("summary", master.profile.summary, resume.profile.summary)
    in_master, seen = {entry_key(e): e for e in master.entries}, set()
    for n, e in enumerate(resume.entries):
        where, twin = ", ".join(filter(None, [e.title, e.organization])), in_master.get(entry_key(e))
        seen.add(entry_key(e))
        mine = twin.bullets if twin else []
        pairs = _pairs(mine, e.bullets)
        if twin is None and not e.bullets:
            out.append(Change(where=where, kind="added", before=None, after=where, entry=n))
        for j, text in enumerate(e.bullets):
            out += one(where, mine[pairs[j]] if j in pairs else None, text, entry=n, bullet=j)
        for i, text in enumerate(mine):
            if i not in pairs.values():
                out += one(where, text, None, entry=n)
    for e in master.entries:
        if entry_key(e) not in seen:
            where = ", ".join(filter(None, [e.title, e.organization]))
            out.append(Change(where=where, kind="left_out", before="\n".join(e.bullets) or where, after=None,
                              experience_id=(ids or {}).get(entry_key(e))))
    has_m, has_r = ({s.lower(): s for _, items in skill_groups(c) for s in items} for c in (master, resume))
    gone, new = [s for k, s in has_m.items() if k not in has_r], [s for k, s in has_r.items() if k not in has_m]
    return out + one("skills", ", ".join(gone), None) + one("skills", None, ", ".join(new))


def marked_bodies(master: ResumeContent, resume: ResumeContent) -> tuple[str, str]:
    """(the master's body.tex, the resume's), each with its marks as \\raydel / \\rayadd. Set on copies that skip
    validation: a marked bullet is longer than the 300 characters a saved one may be."""
    m, r = _clean(master), _clean(resume)
    in_master = {entry_key(e): e for e in m.entries}
    in_resume = {entry_key(e) for e in r.entries}

    if m.profile.summary and r.profile.summary:
        m.profile.summary, r.profile.summary = _pair(m.profile.summary, r.profile.summary)
    elif m.profile.summary:
        m.profile.summary = _all(m.profile.summary, DEL)
    elif r.profile.summary:
        r.profile.summary = _all(r.profile.summary, ADD)

    for e in r.entries:
        twin = in_master.get(entry_key(e))
        if twin is None:
            e.title, e.organization = _all(e.title, ADD), e.organization and _all(e.organization, ADD)
            e.bullets = [_all(b, ADD) for b in e.bullets]
        else:
            twin.bullets, e.bullets = _bullets(twin.bullets, e.bullets)
    for e in m.entries:
        if entry_key(e) not in in_resume:
            e.title, e.organization = _all(e.title, DEL), e.organization and _all(e.organization, DEL)
            e.bullets = [_all(b, DEL) for b in e.bullets]

    # skills by name across the whole resume, as the body lists them: one the other side lacks anywhere
    has_m = {s.lower() for _, items in skill_groups(m) for s in items}
    has_r = {s.lower() for _, items in skill_groups(r) for s in items}
    for c, other, mark in ((m, has_r, DEL), (r, has_m, ADD)):
        keep = lambda items: [s if s.lower() in other else _all(s, mark) for s in items]  # noqa: E731
        for g in c.skills:
            g.items = keep(g.items)
        if not c.skills:  # the one line of every entry's hard skills
            for e in c.entries:
                e.hard_skills = keep(e.hard_skills)

    to_tex = lambda body: _SENTINELS.sub(lambda x: _MACROS[x.group()], body)  # noqa: E731
    return to_tex(build_body(m)), to_tex(build_body(r))


def with_marks(tex: str) -> str:
    """The styled template with the mark macros, defined last in the preamble."""
    return tex.replace("\\begin{document}", PREAMBLE + "\\begin{document}", 1)


def reverted(before: ResumeContent, resume: ResumeContent, change: Change) -> ResumeContent | None:
    """`resume` with one of its changes() put back as `before` has it. None when there is no single right place for it:
    skills, whose groups each side draws in its own way, and a line that would be the entry's ninth."""
    out = resume.model_copy(deep=True)
    out.tex = None  # hand-written LaTeX was for the old words
    if change.where == "skills":
        return None
    if change.where in ("headline", "summary") and change.entry is None:
        setattr(out.profile, "profession" if change.where == "headline" else "summary", change.before)
        return out
    if change.entry is None:  # the whole entry was left out: back before the first of its kind that is older
        name = lambda e: ", ".join(filter(None, [e.title, e.organization]))  # noqa: E731
        kept = {entry_key(e) for e in out.entries}
        old = next((e for e in before.entries if name(e) == change.where and entry_key(e) not in kept), None)
        if old is None:
            return None
        age = lambda e: (e.end or ("9999" if e.start else ""), e.start or "")  # noqa: E731
        at = next((i for i, e in enumerate(out.entries) if e.type == old.type and age(e) < age(old)), len(out.entries))
        out.entries.insert(at, old.model_copy(deep=True))
        return out
    entry = out.entries[change.entry]
    if change.before is None:
        if change.bullet is None:
            del out.entries[change.entry]
        else:
            del entry.bullets[change.bullet]
    elif change.after is not None:
        entry.bullets[change.bullet] = change.before
    else:
        if len(entry.bullets) >= 8:
            return None
        # back where it was among the lines that are still there
        old = next((e.bullets for e in before.entries if entry_key(e) == entry_key(entry)), [])
        pairs = _pairs(old, entry.bullets)
        place = old.index(change.before) if change.before in old else len(old)
        entry.bullets.insert(sum(i < place for i in pairs.values()), change.before)
    return out
