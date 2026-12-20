"""LaTeX text for the templates: the backend's own escaper and body builder.

Mirrors frontend/app/resumes/tex.ts (esc, toTex, href) and the macros of frontend/resumes/body.tex
(\\resheader, \\ressection, \\role), which every template \\inputs and defines in its own style.
Every string from the database or the model goes through here before it reaches a template
(docs/security/README.md, "LaTeX injection"). The browser's escaper is not a trust boundary.
"""

import re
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
_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
           "October", "November", "December"]
_MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro",
          "Novembro", "Dezembro"]
# the words a resume prints in its own language (frontend tex.ts `words` writes the same)
WORDS = {
    "en": {"months": _MONTHS, "present": "Present", "Experience": "Experience", "Projects": "Projects",
           "Education": "Education", "Certifications": "Certifications", "Volunteering": "Volunteering",
           "Technical Skills": "Technical Skills", "Skills": "Skills"},
    "pt-BR": {"months": _MESES, "present": "Atual", "Experience": "Experiência", "Projects": "Projetos",
              "Education": "Formação", "Certifications": "Certificações", "Volunteering": "Voluntariado",
              "Technical Skills": "Habilidades Técnicas", "Skills": "Habilidades"},
}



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
    return f"{WORDS[lang or 'en']['months'][int(month) - 1]} {year}"


def dates(start: str | None, end: str | None, lang: str | None = None) -> str:
    """'February 2025 -- Present' ('Fevereiro 2025 -- Atual'); the same form the frontend's dates() writes."""
    if start is None:
        return ""
    if end == start:
        return _month(start, lang)  # "2024", not "2024 -- 2024"
    return f"{_month(start, lang)} -- {_month(end, lang) if end else WORDS[lang or 'en']['present']}"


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


def _role(entry, lang: str | None = None) -> str:
    return (f"\\role{{{tex_text(entry.organization or '')}}}{{{tex_text(entry.location or '')}}}"
            f"{{{tex_text(entry.title)}}}{{{tex_text(dates(entry.start, entry.end, lang))}}}\n{_bullets(entry.bullets)}")


def _project(entry, lang: str | None = None) -> str:
    stack = ", ".join(entry.hard_skills)
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if stack:
        head += f" $\\bullet$ {tex_text(stack)}"
    return f"{head}\n{_bullets(entry.bullets)}"


def _education(entry, lang: str | None = None) -> str:
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    return f"{head}\\hfill {tex_text(dates(entry.start, entry.end, lang))}\n{_bullets(entry.bullets)}"


def _certification(entry, lang: str | None = None) -> str:
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    when = _month(entry.start, lang) if entry.start else ""  # the month it was issued: a certification has no "Present"
    return f"{head}\\hfill {tex_text(when)}\\\\"


# (entry type, section title, how one entry is written), in the order the sections appear
_SECTIONS = [
    ("professional", "Experience", _role),
    ("project", "Projects", _project),
    ("education", "Education", _education),
    ("certification", "Certifications", _certification),
    ("volunteering", "Volunteering", _role),
]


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
    words = WORDS[content.language or "en"]
    lines = [f"\\resheader{{{tex_text(profile.name)}}}{{{_contact(content)}}}"]
    if profile.summary:
        lines.append(f"\\par {tex_text(profile.summary)}")
    for kind, title, write in _SECTIONS:
        entries = [e for e in content.entries if e.type == kind]
        if not entries:
            continue
        lines.append(f"\\ressection{{{words[title]}}}")
        lines.extend(f"{write(e, content.language)}\n\\vspace{{3pt}}" for e in entries)
    if groups := skill_groups(content):
        lines.append(f"\\ressection{{{words['Technical Skills']}}}")
        # the one line of every entry's skills is labelled in the resume's language; the AI's own groups as written
        lines.extend(f"\\textbf{{{tex_text(words['Skills'] if label == 'Skills' and not content.skills else label)}:}} "
                     f"{tex_text(', '.join(items))}\\\\" for label, items in groups)
    return "\n".join(lines) + "\n"


# templates whose body macros are the ones build_body writes: all six define \resheader, \ressection and \role
# (frontend/resumes/*.tex). A template added without them has no builder, and its renders fail "can't be
# rendered yet".
BODY_TEMPLATES = {slug: build_body for slug in ("classic", "modern", "jake", "awesome", "altacv", "moderncv")}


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


def document(template_slug: str, template_tex: str, content: ResumeContent) -> tuple[str, str | None]:
    """What the worker compiles for a resume: (tex, body). Hand-written LaTeX goes as it is, with no body; otherwise
    the styled template and its body. KeyError when the template has no body builder."""
    if content.tex:
        return content.tex, None
    return styled(template_tex, content.setup), BODY_TEMPLATES[template_slug](content)


def inline(tex: str, body: str | None) -> str:
    """The body written into the document (tex.ts `inline`), so it reads and compiles as one file."""
    return tex if body is None else tex.replace("\\input{body}", body, 1)
