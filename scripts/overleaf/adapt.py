#!/usr/bin/env python3
"""Rewrites imported Overleaf templates so Rayume can fill them: python3 -I scripts/overleaf/adapt.py (from the repo root)

A template keeps its own preamble (its fonts, colours, margins and section titles) and gets the three commands the
shared content is written with (body.tex): \\resheader, \\ressection and \\role. The sample content goes. Only one that
stands on its own is taken: a public class, no file of its project missing, and a licence that allows changes. OUT are
the ones that failed to compile or lost their look, seen beside the original (README.md, "Filling an import").

Writes frontend/resumes/overleaf/<slug>.tex and the list the site reads (frontend/app/[lang]/templates/overleaf.json).
"""

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).parents[2]
RESUMES = ROOT / "frontend" / "resumes"
OUT = set("""
academic-cv-by-diego alt4mr-awesome-latex-template-for-multipage-resume anti-cv ats-compatible-arabic-cv-template bubblecv
curriculum-vitae-latex design-your-cv minimal-cv modular-resume naman-cv one-row-academic-cv pirate-engineer-template
plantilla-cv-espanol resume-cv resume-template-by-anubhav persian-resume-cv-template resume-template-cjk-support resume
scismics-recommended-cv-template-for-biotech-and-pharma-jobs simple-academic-cv-version-2 simple-academic-cv-with-photo
simple-academic-cv simple-cv smu-pg-resume-template templatecv two-row-academic-cv thien-tran-duys-cv
2-page-non-tech-resume-for-undergraduates brian-kamrass-resume-template bullet-material-cv clean-academic-cv-template
curriculum-vitae cv-for-workdays geometry-course-curriculum-vitae-cv-template john-miller-cv libre-cv luxsleek-cv
modular-professional-cv nit-jamshedpur-resume resume-template-short-cv robin-template scalable-cv-template
cv-template-3 resume-3 software-engineer-resume-zh-cn very-compact-resume-template wilmer-gonzalezs-resume-template yan-jian-li
""".split())
LICENSES = {"Creative Commons CC BY 4.0", "LaTeX Project Public License 1.3c"}
CLASSES = {"article", "extarticle", "scrartcl"}
# fonts XeTeX can't take from these packages, as the OpenType ones the bundle holds
FACES = {
    "texgyretermes": ("times", "mathptmx", "newtxtext", "txfonts", "tgtermes"),
    "texgyreheros": ("helvet", "tgheros", "arial", "uarial"),
    "texgyrepagella": ("palatino", "mathpazo", "newpxtext", "tgpagella", "pxfonts"),
    "XCharter": ("charter", "XCharter", "bera"),
}
SHAPES = {"XCharter": "UprightFont=*-Roman,BoldFont=*-Bold,ItalicFont=*-Italic,BoldItalicFont=*-BoldItalic"}
SYSTEM = {"times new roman": "texgyretermes", "times": "texgyretermes", "arial": "texgyreheros", "helvetica": "texgyreheros",
          "helvetica neue": "texgyreheros", "palatino": "texgyrepagella", "charter": "XCharter", "georgia": "XCharter"}
# pdfTeX's own, or of no use to a resume that is only text
DROP = {"inputenc", "fontenc", "cmap", "glyphtounicode", "pdfx", "lmodern", "microtype", "babel", "polyglossia", "fullpage",
        "graphicx", "tikz", "biblatex", "natbib", "lipsum", "blindtext", "bibentry", "academicons", "svg", "media9", "pdfpages"}


def uncomment(s):
    return re.sub(r"(?<!\\)%.*", "", s)


def face(name):
    shapes = SHAPES.get(name, "UprightFont=*-regular,BoldFont=*-bold,ItalicFont=*-italic,BoldItalicFont=*-bolditalic")
    return f"{{{name}}}[Extension=.otf,{shapes}]"


def packages(pre):
    """The preamble with the packages XeTeX can't use taken out, and the family their fonts stand for."""
    found = []

    def keep(m):
        names = [n.strip() for n in m[2].split(",") if n.strip()]
        found.extend(f for f, olds in FACES.items() for n in names if n in olds)
        left = [n for n in names if n not in DROP and not any(n in olds for olds in FACES.values())]
        return f"\\usepackage{m[1] or ''}{{{','.join(left)}}}" if left else ""

    pre = re.sub(r"\\(?:usepackage|RequirePackage)\s*(\[[^\]]*\])?\s*\{([^}]*)\}", keep, pre)

    def system(m):
        name = SYSTEM.get(m[3].strip().lower())
        return f"\\{m[1]}{face(name)}" if name else m[0]

    pre = re.sub(r"\\(set(?:main|sans|roman)font)\s*(\[[^\]]*\])?\s*\{([^}]*)\}(\s*\[[^\]]*\])?", system, pre)
    return pre, found


def header(body):
    """How the original sets its name: where it stands, its size and its colour."""
    top = re.split(r"\\(?:section|begin\{rSection\}|resumeSection|cvsection)", body, maxsplit=1)[0][:2500]
    size = next((s for s in ("Huge", "huge", "LARGE", "Large") if re.search(rf"\\{s}\b", top)), "Huge")
    centred = bool(re.search(r"\\begin\{center\}|\\centering|\\centerline|\\maketitle", top))
    colour = re.search(r"\\(?:textcolor|color)\s*\{(\w+)\}", top)
    style = "".join(f"\\{c}" for c, there in (
        ("scshape", r"\\scshape|\\textsc"), ("bfseries", r"\\bfseries|\\textbf|\\bf\b"), ("sffamily", r"\\sffamily|\\textsf"),
    ) if re.search(there, top))
    return size, centred, colour and colour[1], style


def adapt(row, source):
    s = uncomment(source)
    m = re.search(r"\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}", s)
    if not m or m[2].strip() not in CLASSES or "\\begin{document}" not in s:
        return None, "class"
    pre, body = s[m.end():].split("\\begin{document}", 1)
    pre, faces = packages(pre)
    pre = re.sub(r"\\input\s*\{?glyphtounicode(?:\.tex)?\}?|\\pdfgentounicode\s*=\s*\d|\\pdf(?:minorversion|compresslevel|objcompresslevel)\s*=?\s*\d+|"
                 r"\\(?:addbibresource|bibliography|graphicspath)\{+[^}]*\}+|\\selectlanguage\{[^}]*\}|\\usetikzlibrary\{[^}]*\}", "", pre)
    if re.search(r"\\(?:input|include|includegraphics|newfontfamily|setmainfont|setsansfont)\b(?!\{(?:texgyre|XCharter))", pre):
        return None, "missing files"
    size, centred, colour, style = header(body)
    # section titles in a grey bar, where the template has them, else its own \\section
    bar = re.search(r"\\newcommand\{?\\(\w*head\w*|\w*[sS]ection\w*)\}?\s*\[1\]\s*\{[^\n]*(?:\n[^\n]*)?\\colorbox\{mygrey\}", pre)
    title = f"\\par\\vspace{{6pt}}\\noindent\\{bar[1]}{{#1}}\\par\\vspace{{3pt}}" if bar else "\\section*{#1}"
    options = [o.strip() for o in (m[1] or "").split(",") if o.strip() and o.strip() not in ("draft", "twocolumn", "twoside")]
    if not any(re.fullmatch(r"\d+pt", o) for o in options):
        options.append("10pt")
    family = f"\\usepackage{{fontspec}}\\setmainfont{face(faces[0])}\\setsansfont{face(faces[0])}\n" if faces else ""
    paint = f"\\color{{{colour}}}" if colour else ""
    align = "\\centering" if centred else "\\raggedright"
    pre = re.sub(r"\n\s*\n+", "\n", pre).strip()
    credit = f"% {row['name']} ({row.get('author') or 'Overleaf'}, Overleaf, {row['license']}), set on the shared content (body.tex) by\n" \
             "% scripts/overleaf/adapt.py: its preamble is the original's, the sample content is gone.\n"
    return f"""{credit}\\documentclass[{','.join(options)}]{{{m[2].strip()}}}
{pre}
{family}\\makeatletter
\\@ifpackageloaded{{xcolor}}{{}}{{\\@ifpackageloaded{{color}}{{}}{{\\usepackage{{xcolor}}}}}}
\\@ifpackageloaded{{enumitem}}{{}}{{\\usepackage{{enumitem}}}}
\\@ifpackageloaded{{geometry}}{{}}{{\\usepackage[margin=0.7in]{{geometry}}}}
\\@ifpackageloaded{{hyperref}}{{}}{{\\usepackage[hidelinks]{{hyperref}}}}
\\makeatother
\\pagestyle{{empty}}
\\urlstyle{{same}}
\\raggedbottom
\\setlength{{\\parindent}}{{0pt}}
\\setlength{{\\parskip}}{{0pt}}
\\setlist[itemize]{{leftmargin=1.4em,label=\\textbullet,itemsep=1pt,parsep=0pt,topsep=2pt}}

% The shared content's commands, in this template's style
\\let\\resheader\\undefined\\let\\ressection\\undefined\\let\\role\\undefined
\\newcommand{{\\resheader}}[2]{{{{{align}{{\\{size}{style}{paint} #1}}\\par\\vspace{{5pt}}{{\\small #2}}\\par}}\\vspace{{2pt}}}}
\\newcommand{{\\ressection}}[1]{{{title}}}
\\newcommand{{\\role}}[4]{{\\textbf{{#1}}\\hfill #2\\par\\textit{{#3}}\\hfill\\textit{{#4}}\\par}}

\\begin{{document}}
\\input{{body}}
\\end{{document}}
""", None


def main():
    # the loader's own naming (backend/src/backend/load_overleaf.py): the hand-written ones skipped, repeats numbered
    ours = {p.stem for p in RESUMES.glob("*.tex")}
    used, why, listed = set(ours), Counter(), []
    out = RESUMES / "overleaf"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.tex"):
        old.unlink()
    shapes = json.loads((ROOT / "scripts/overleaf/shapes.json").read_text())
    for row in map(json.loads, (ROOT / "scripts/overleaf/data/manifest.jsonl").open()):
        slug, n, source = row["slug"], 1, (row.get("tex") or "").strip()
        if slug in ours or not source:
            continue
        while slug in used:
            n += 1
            slug = f"{row['slug']}-{n}"
        used.add(slug)
        tex, no = adapt(row, source) if row.get("license") in LICENSES else (None, "licence")
        if slug in OUT:
            tex, no = None, "in OUT"
        if not tex:
            why[no] += 1
            continue
        (out / f"{slug}.tex").write_text(tex)
        shape = shapes.get(row["id"]) or {}
        listed.append({"file": slug, "name": row["name"], "layout": "One column", "color": shape.get("color"),
                       "picture": f"/previews/{row['id']}.jpg"})
    listed.sort(key=lambda t: t["file"])
    rows = ",\n".join("  " + json.dumps(t, ensure_ascii=False) for t in listed)
    (ROOT / "frontend/app/[lang]/templates/overleaf.json").write_text(f"[\n{rows}\n]\n")
    print(len(listed), "written; left out:", dict(why))


if __name__ == "__main__":
    main()
