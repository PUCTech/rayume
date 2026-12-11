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


def _month(ym: str) -> str:
    year, month = ym.split("-")
    return f"{_MONTHS[int(month) - 1]} {year}"


def dates(start: str | None, end: str | None) -> str:
    """'February 2025 -- Present'; the same form the frontend's dates() writes."""
    if start is None:
        return ""
    return f"{_month(start)} -- {_month(end) if end else 'Present'}"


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


def _role(entry) -> str:
    return (f"\\role{{{tex_text(entry.organization or '')}}}{{{tex_text(entry.location or '')}}}"
            f"{{{tex_text(entry.title)}}}{{{tex_text(dates(entry.start, entry.end))}}}\n{_bullets(entry.bullets)}")


def _project(entry) -> str:
    stack = ", ".join(entry.hard_skills)
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if stack:
        head += f" $\\bullet$ {tex_text(stack)}"
    return f"{head}\n{_bullets(entry.bullets)}"


def _education(entry) -> str:
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    return f"{head}\\hfill {tex_text(dates(entry.start, entry.end))}\n{_bullets(entry.bullets)}"


def _certification(entry) -> str:
    head = f"\\textbf{{{tex_text(entry.title)}}}"
    if entry.organization:
        head += f" -- {tex_text(entry.organization)}"
    when = _month(entry.start) if entry.start else ""  # the month it was issued: a certification has no "Present"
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


def build_body(content: ResumeContent) -> str:
    """The body.tex for a resume: what every template \\input{body}s."""
    profile = content.profile
    lines = [f"\\resheader{{{tex_text(profile.name)}}}{{{_contact(content)}}}"]
    if profile.summary:
        lines.append(f"\\par {tex_text(profile.summary)}")
    for kind, title, write in _SECTIONS:
        entries = [e for e in content.entries if e.type == kind]
        if not entries:
            continue
        lines.append(f"\\ressection{{{title}}}")
        lines.extend(f"{write(e)}\n\\vspace{{3pt}}" for e in entries)
    hard = _unique([s for e in content.entries for s in e.hard_skills])
    soft = _unique([s for e in content.entries for s in e.soft_skills])
    if hard or soft:
        lines.append("\\ressection{Technical Skills}")
        if hard:
            lines.append(f"\\textbf{{Hard skills:}} {tex_text(', '.join(hard))}\\\\")
        if soft:
            lines.append(f"\\textbf{{Soft skills:}} {tex_text(', '.join(soft))}\\\\")
    return "\n".join(lines) + "\n"


# templates whose body macros are the ones build_body writes: all six define \resheader, \ressection and \role
# (frontend/resumes/*.tex). A template added without them has no builder, and its renders fail "can't be
# rendered yet".
BODY_TEMPLATES = {slug: build_body for slug in ("classic", "modern", "jake", "awesome", "altacv", "moderncv")}
