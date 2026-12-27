"""LaTeX text for the templates: the backend's own escaper and body builder.

Mirrors frontend/app/resumes/tex.ts (esc, toTex, href) and the macros of frontend/resumes/body.tex
(\\resheader, \\ressection, \\role), which every template \\inputs and defines in its own style.
Every string from the database or the model goes through here before it reaches a template
(docs/security/README.md, "LaTeX injection"). The browser's escaper is not a trust boundary.
"""

import json
import re
from pathlib import Path
from urllib.parse import urlsplit

from .schemas import ResumeContent

# the characters the escaper spells, the same set as tex.ts's `escaped`
_SPECIAL = {
    "\\": r"\textbackslash{}", "{": r"\{", "}": r"\}", "$": r"\$", "&": r"\&", "#": r"\#", "%": r"\%",
    "_": r"\_", "~": r"\textasciitilde{}", "^": r"\textasciicircum{}",
    "–": "--", "—": "---", "‘": "`", "’": "'", "“": "``", "”": "''", "…": r"\ldots{}",
    "→": r"$\rightarrow$", "≈": r"$\approx$", "≥": r"$\geq$", "≤": r"$\leq$",
    "×": r"\texttimes{}", "±": r"\textpm{}", "°": r"\textdegree{}",
}
_SPECIAL_RE = re.compile("[" + re.escape("".join(_SPECIAL)) + "]")
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")  # everything but tab and newline
_TAG = re.compile(r"(</?[biu]>)")
_OPEN = {"<b>": r"\textbf{", "<i>": r"\textit{", "<u>": r"\underline{"}
_CLOSE = {"</b>": "}", "</i>": "}", "</u>": "}"}
# the words a resume prints in its own language: headings, "Present", month names (frontend/resumes/words.json, which
# tex.ts reads; test_latex checks this copy matches). A language not in it prints English words.
_TABLE = json.loads((Path(__file__).parent / "words.json").read_text(encoding="utf-8"))


def words_for(lang: str | None) -> dict:
    """The table's words for a language: the exact tag, else one of the same base language ("pt" or "pt-AO" →
    pt-BR's), else English. Keys are the English headings, plus months, present and Skills."""
    found = _TABLE.get(lang or "en") or next((v for k, v in _TABLE.items() if k.split("-")[0] == (lang or "").split("-")[0].lower()), _TABLE["en"])
    return {"months": found["months"], "present": found["present"], "Skills": found["skills"], **found["headings"]}



def _collapse(s: str) -> str:
    return " ".join(_CONTROL.sub("", s).split())


def _escape_chars(s: str) -> str:
    """One pass over the characters, so the backslashes it inserts are never escaped again."""
    return _SPECIAL_RE.sub(lambda m: _SPECIAL[m.group()], _CONTROL.sub("", s))


def tex_escape(s: str) -> str:
    return _collapse(_escape_chars(s))


def tex_text(s: str) -> str:
    """Text that may carry <b>, <i>, <u> (bullets do). Like toTex: tags are kept only if they pair up."""
    parts = _TAG.split(s)
    tags = parts[1::2]
    opens = sum(1 for t in tags if not t.startswith("</"))
    paired = opens * 2 == len(tags)
    out = []
    for i, part in enumerate(parts):
        if i % 2:
            if paired:
                out.append(_OPEN.get(part) or _CLOSE.get(part, ""))
        else:
            out.append(_escape_chars(part))  # no trimming here: the spaces around a tag are real
    return _collapse("".join(out))


_URL_ENCODE = re.compile(r"[\\{}^$~\s\x00-\x1f\x7f]")
_URL_ESCAPE = re.compile(r"[%#&_]")
_HAS_SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:", re.IGNORECASE)


def href(url: str) -> str | None:
    """A URL for \\href: web, mailto and tel only; percent-encoded so LaTeX reads it as one argument.
    None for anything else, so the caller prints the label without a link."""
    raw = url.strip()
    if not _HAS_SCHEME.match(raw):
        raw = "https://" + raw
    try:
        parts = urlsplit(raw)
    except ValueError:
        return None
    scheme = parts.scheme.lower()
    if scheme not in ("http", "https", "mailto", "tel"):
        return None
    if scheme in ("http", "https") and not parts.netloc:
        return None
    encoded = _URL_ENCODE.sub(lambda m: f"%{ord(m.group()):02X}", raw)
    return _URL_ESCAPE.sub(lambda m: "\\" + m.group(), encoded)


def _month(ym: str, lang: str | None = None) -> str:
    """'February 2025', or '2025' for a date that has only its year."""
    if "-" not in ym:
        return ym
    year, month = ym.split("-")
    return f"{words_for(lang)['months'][int(month) - 1]} {year}"


def dates(start: str | None, end: str | None, lang: str | None = None) -> str:
    """'February 2025 -- Present' ('Fevereiro 2025 -- Atual'); the same form the frontend's dates() writes."""
    if start is None:
        return ""
    if end == start:
        return _month(start, lang)  # "2024", not "2024 -- 2024"
    return f"{_month(start, lang)} -- {_month(end, lang) if end else words_for(lang)['present']}"


def _bullets(items: list[str]) -> str:
    if not items:
        return ""
    body = "\n".join(f"\\item {tex_text(b)}" for b in items)
    return f"\\begin{{itemize}}\n{body}\n\\end{{itemize}}"


def _contact(content: ResumeContent) -> str:
    profile = content.profile
    items = []
    if profile.address:
        items.append(tex_text(profile.address))
    link = href(f"mailto:{profile.email}")
    items.append(f"\\href{{{link}}}{{\\underline{{{tex_escape(profile.email)}}}}}" if link
                 else f"\\underline{{{tex_escape(profile.email)}}}")
    if profile.phone:
        items.append(f"\\underline{{{tex_escape(profile.phone)}}}")
    for item in profile.links:
        url = href(str(item.url))
        label = tex_text(item.label)
        items.append(f"\\href{{{url}}}{{\\underline{{{label}}}}}" if url else f"\\underline{{{label}}}")
    return " $\\bullet$\n".join(items)


SAME = "\\relax"


def under_one(entries: list) -> list:
    """The entries as they print one after another: a role at the employer of the one before it (or a course at its school)
    is a title and dates under it, unless it was in another city (tex.ts's underOne). SAME says so to the template, which sets
    that title as it sets one under a company; an empty company is a role that has none, whose title stands alone."""
    out, above = [], None
    for e in entries:
        role = e.type in ("professional", "volunteering", "education")
        if (role and above and e.organization and e.organization.casefold() == (above.organization or "").casefold()
                and (not e.location or e.location == above.location)):
            out.append(e.model_copy(update={"organization": SAME, "location": None}))
        else:
            above = e if role else None
            out.append(e)
    return out


def _role(entry, lang: str | None = None) -> str:
    org = SAME if entry.organization == SAME else tex_text(entry.organization or "")
    return (f"\\role{{{org}}}{{{tex_text(entry.location or '')}}}"
            f"{{{tex_text(entry.title)}}}{{{tex_text(dates(entry.start, entry.end, lang))}}}\n{_bullets(entry.bullets)}")


def _project(entry, lang: str | None = None) -> str:
    stack = ", ".join(entry.hard_skills)
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if stack:
        head += f" $\\bullet$ {tex_text(stack)}"
    return f"{head}\n{_bullets(entry.bullets)}"


def _at_right(when: str) -> str:
    """The dates at the line's right edge; when the line has no room left for them, whole on a line of their own."""
    return f"\\hfill\\allowbreak\\hspace*{{\\fill}}\\mbox{{{tex_text(when)}}}" if when else ""


def _award(entry, lang: str | None = None) -> str:
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    return f"{head}{_at_right(dates(entry.start, entry.end, lang))}\n{_bullets(entry.bullets)}"


def certified(title: str, code: str | None) -> str:
    """A certification's name with its exam's code (model.ts's certified)."""
    if not code:
        return title
    return f"{title[:-1]}, {code})" if title.endswith(")") else f"{title} ({code})"


def _certification(entry, lang: str | None = None) -> str:
    title, link = tex_text(certified(entry.title, entry.code)), entry.url and href(entry.url)
    head = f"\\textbf{{\\href{{{link}}}{{\\underline{{{title}}}}}}}" if link else f"\\textbf{{{title}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    when = _month(entry.start, lang) if entry.start else ""  # the month it was issued: a certification has no "Present"
    return f"{head}{_at_right(when)}\n"


# (entry type, section title, how one entry is written), in the order the sections appear
_SECTIONS = [
    ("professional", "Experience", _role),
    ("project", "Projects", _project),
    ("education", "Education", _role),
    ("certification", "Certifications", _certification),
    ("volunteering", "Volunteering", _role),
]


def sections(content: ResumeContent) -> list:
    return sorted(_SECTIONS, key=lambda s: s[0] != "education") if content.education_first else _SECTIONS


def _named(entry, lang: str | None = None) -> str:
    """An entry under a heading of its own: a role or a course as a job prints, anything else as its title, who gave it and when."""
    if entry.type in ("professional", "volunteering", "education"):
        return _role(entry, lang)
    if entry.type == "certification":
        return f"{_certification(entry, lang)}{_bullets(entry.bullets)}"
    return _award(entry, lang)


def grouped(content: ResumeContent) -> list[tuple[str, list, object]]:
    """(heading, its entries, how one is written) in the order they print. Sections with a name of their own come after
    Projects, in the order they first appear (model.ts's groupsOf)."""
    named: dict[str, list] = {}
    for e in content.entries:
        if e.section:
            named.setdefault(e.section.casefold(), []).append(e)
    out = []
    for kind, title, write in sections(content):
        out.append((words_for(content.language)[title], [e for e in content.entries if e.type == kind and not e.section], write))
        if kind == "project":
            out.extend((entries[0].section, entries, _named) for entries in named.values())
    return [g for g in out if g[1]]


def _unique(items: list[str]) -> list[str]:
    seen: dict[str, None] = {}
    for item in items:
        seen.setdefault(item, None)
    return list(seen)


def skill_groups(content: ResumeContent) -> list[tuple[str, list[str]]]:
    """The Technical Skills lines: the resume's own groups, else every entry's hard skills on one line. Soft
    skills are never listed: a resume shows them in its bullets."""
    if content.skills:
        return [(g.label, g.items) for g in content.skills]
    hard = _unique([s for e in content.entries for s in e.hard_skills])
    return [("Skills", hard)] if hard else []


def build_body(content: ResumeContent) -> str:
    """The body.tex for a resume: what every template \\input{body}s."""
    profile = content.profile
    words = words_for(content.language)
    lines = [f"\\resheader{{{tex_text(profile.name)}}}{{{_contact(content)}}}"]
    if profile.summary:
        lines += [f"\\ressection{{{words['Summary']}}}", f"\\par {tex_text(profile.summary)}"]
    for title, entries, write in grouped(content):
        lines.append(f"\\ressection{{{tex_text(title)}}}")
        lines.extend(f"{write(e, content.language)}\n\\vspace{{3pt}}" for e in under_one(entries))
    if groups := skill_groups(content):
        lines.append(f"\\ressection{{{words['Technical Skills']}}}")
        # the one line of every entry's skills is labelled in the resume's language; the AI's own groups as written
        lines.extend(f"\\textbf{{{tex_text(words['Skills'] if label == 'Skills' and not content.skills else label)}:}} "
                     f"{tex_text(', '.join(items))}\\\\" for label, items in groups)
    return "\n".join(lines) + "\n"


# ---- the document: the template with the resume's font, size and margins (tex.ts `styled`) -------------------------

# frontend/resumes/setup.json, which the worker's image also caches (latex-worker/warm/); test_latex checks they match
SETUP_FONTS = {
    "times": ("texgyretermes", ("-regular", "-bold", "-italic", "-bolditalic")),
    "palatino": ("texgyrepagella", ("-regular", "-bold", "-italic", "-bolditalic")),
    "charter": ("XCharter", ("-Roman", "-Bold", "-Italic", "-BoldItalic")),
    "modern": ("lmroman10", ("-regular", "-bold", "-italic", "-bolditalic")),
    "helvetica": ("texgyreheros", ("-regular", "-bold", "-italic", "-bolditalic")),
}
SETUP_SIZES = ("10", "11", "12")
SETUP_MARGINS = {"narrow": "0.3in", "wide": "0.7in"}


def _font_tex(font: str) -> str:
    file, (up, bold, italic, both) = SETUP_FONTS[font]
    family = f"{{{file}}}[Extension=.otf,UprightFont=*{up},BoldFont=*{bold},ItalicFont=*{italic},BoldItalicFont=*{both}]"
    return f"\\usepackage{{fontspec}}\\setmainfont{family}\\setsansfont{family}"


def _margin_tex(m: str) -> str:
    return f"\\makeatletter\\@ifpackageloaded{{geometry}}{{\\geometry{{margin={m}}}}}{{\\usepackage[margin={m}]{{geometry}}}}\\makeatother"


def styled(template: str, setup) -> str:
    """The template with the setup: its size in the class options, its font and margins last in the preamble."""
    if setup is None:
        return template
    if setup.size in SETUP_SIZES:
        if re.search(r"\\documentclass\[[^\]]*?\b\d+pt\b", template):
            template = re.sub(r"(\\documentclass\[[^\]]*?)\b\d+pt\b", lambda m: f"{m[1]}{setup.size}pt", template, count=1)
        else:
            template = re.sub(r"\\documentclass(\[?)", lambda m: f"\\documentclass[{setup.size}pt{',' if m[1] else ']'}",
                              template, count=1)
    extra = [t for t in (setup.font in SETUP_FONTS and _font_tex(setup.font),
                         setup.margin in SETUP_MARGINS and _margin_tex(SETUP_MARGINS[setup.margin])) if t]
    if extra:
        template = template.replace("\\begin{document}", "\n".join(extra) + "\n\\begin{document}", 1)
    return template


# Greek, Cyrillic, Chinese, Japanese and Korean, which the resume's fonts don't have; tex.ts has the same two lists
_ALPHABETS = re.compile("[\u0370-\u052f\u1100-\u11ff\u1f00-\u1fff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]")
_KANA = re.compile("[\u3040-\u30ff]")


def with_alphabets(tex: str, text: str) -> str:
    """The template, loading rayume-alphabets.sty (the worker has it) when the text has letters its font lacks. XeTeX
    drops a missing letter without an error. A .tex taken elsewhere, without that file, still compiles."""
    if not _ALPHABETS.search(text):
        return tex
    option = "[japanese]" if _KANA.search(text) else ""
    load = f"\\IfFileExists{{rayume-alphabets.sty}}{{\\usepackage{option}{{rayume-alphabets}}}}{{}}"
    return tex.replace("\\begin{document}", f"{load}\n\\begin{{document}}", 1)


def document(template_tex: str, content: ResumeContent) -> tuple[str, str | None]:
    """What the worker compiles for a resume: (tex, body). Hand-written LaTeX goes as it is, with no body; otherwise
    the styled template and its body, for a template that sets one (Template.fills)."""
    if content.tex:
        return content.tex, None
    body = build_body(content)
    return with_alphabets(styled(template_tex, content.setup), body), body


def inline(tex: str, body: str | None) -> str:
    """The body written into the document (tex.ts `inline`), so it reads and compiles as one file."""
    return tex if body is None else tex.replace("\\input{body}", body, 1)
