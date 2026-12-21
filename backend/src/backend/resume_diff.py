"""Compare with master (docs/backend/endpoints/mcp.md): the resume and the Master Resume, each typeset with what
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

from .latex import _TAG, build_body, skill_groups
from .schemas import ResumeContent

ADD = (chr(0xE000), chr(0xE001))
DEL = (chr(0xE002), chr(0xE003))
# the space between two marked words, tinted too: the run reads as one band, and the line can still break there
GAP = {ADD: chr(0xE004), DEL: chr(0xE005)}
_SENTINELS = re.compile(f"[{chr(0xE000)}-{chr(0xE005)}]")
_MACROS = {ADD[0]: "\\rayadd{", ADD[1]: "}", DEL[0]: "\\raydel{", DEL[1]: "}", GAP[ADD]: "\\rayaddsp ", GAP[DEL]: "\\raydelsp "}

# the success and error tokens (docs/design/README.md): their -text shade on a light tint of the colour.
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


def _bullets(master: list[str], resume: list[str]) -> tuple[list[str], list[str]]:
    """Each resume bullet with its likeliest master bullet (at least half alike), best pairs first; the rest are
    wholly added or wholly left out."""
    out_m = [_all(b, DEL) for b in master]
    out_r = [_all(b, ADD) for b in resume]
    pairs = sorted(((_likeness(m, r), i, j) for i, m in enumerate(master) for j, r in enumerate(resume)), reverse=True)
    used_m, used_r = set(), set()
    for score, i, j in pairs:
        if score < 0.5:
            break
        if i in used_m or j in used_r:
            continue
        used_m.add(i)
        used_r.add(j)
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


def marked_bodies(master: ResumeContent, resume: ResumeContent) -> tuple[str, str]:
    """(the master's body.tex, the resume's), each with its marks as \\raydel / \\rayadd. Set on copies that skip
    validation: a marked bullet is longer than the 300 characters a saved one may be."""
    m, r = _clean(master), _clean(resume)
    key = lambda e: (e.title, e.organization, e.start)  # noqa: E731
    in_master = {key(e): e for e in m.entries}
    in_resume = {key(e) for e in r.entries}

    if m.profile.summary and r.profile.summary:
        m.profile.summary, r.profile.summary = _pair(m.profile.summary, r.profile.summary)
    elif m.profile.summary:
        m.profile.summary = _all(m.profile.summary, DEL)
    elif r.profile.summary:
        r.profile.summary = _all(r.profile.summary, ADD)

    for e in r.entries:
        twin = in_master.get(key(e))
        if twin is None:
            e.title, e.organization = _all(e.title, ADD), e.organization and _all(e.organization, ADD)
            e.bullets = [_all(b, ADD) for b in e.bullets]
        else:
            twin.bullets, e.bullets = _bullets(twin.bullets, e.bullets)
    for e in m.entries:
        if key(e) not in in_resume:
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
