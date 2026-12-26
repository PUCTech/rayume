"""Lists every template for the image build to compile, and writes the hand-set ones once per editor setting: font, type size, margins.

The worker runs Tectonic with -C (cached files only), so a font file or a size file the editor can ask for
must be fetched at build time, or the live preview fails on it. The choices are frontend/resumes/setup.json;
this mirrors `styled` in frontend/app/resumes/tex.ts, which writes them into a template the same way.

Usage: python3 variants.py <dir with the templates and setup.json>   (writes <template>--<setting>.tex there)
"""

import json
import re
import sys
from pathlib import Path


def templates(folder):
    """The templates set by hand: every .tex beside setup.json but the shared parts."""
    return sorted(p.stem for p in Path(folder).glob("*.tex") if p.stem not in ("common", "body") and "--" not in p.stem)


def adapted(folder):
    """The Overleaf imports scripts/overleaf/adapt.py rewrote. Compiled at its own size and each of the editor's, as some fonts have
    a file per size; the settings' fonts and margins use the files the templates above already cache."""
    return sorted((Path(folder) / "overleaf").glob("*.tex"))


def font_tex(f):
    up, bold, italic, both = f["faces"]
    family = (f"{{{f['file']}}}[Extension=.otf,UprightFont=*{up},BoldFont=*{bold},"
              f"ItalicFont=*{italic},BoldItalicFont=*{both}]")
    return f"\\usepackage{{fontspec}}\\setmainfont{family}\\setsansfont{family}"


def margin_tex(m):
    return (f"\\makeatletter\\@ifpackageloaded{{geometry}}{{\\geometry{{margin={m}}}}}"
            f"{{\\usepackage[margin={m}]{{geometry}}}}\\makeatother")


def sized(template, size):
    if re.search(r"\\documentclass\[[^\]]*?\b\d+pt\b", template):
        return re.sub(r"(\\documentclass\[[^\]]*?)\b\d+pt\b", rf"\g<1>{size}pt", template, count=1)
    return re.sub(r"\\documentclass(\[?)", lambda m: f"\\documentclass[{size}pt{',' if m[1] else ']'}", template, count=1)


def preamble(template, extra):
    return template.replace("\\begin{document}", f"{extra}\n\\begin{{document}}", 1)


def alphabets(folder):
    """{name: tex} loading every font of rayume-alphabets.sty: a serif and a sans template, each with and without [japanese]."""
    words = "Опыт άνοιξη 软件 소프트"
    faces = f"{words} \\textbf{{{words}}} \\textit{{{words}}} \\textbf{{\\textit{{{words}}}}}"
    return {f"{t}--alphabets{option.strip('[]')}": preamble((Path(folder) / f"{t}.tex").read_text(),
            f"\\usepackage{option}{{rayume-alphabets}}").replace("\\input{body}", f"\\input{{body}}\n{faces}")
            for t in ("classic", "modern") for option in ("", "[japanese]")}


def main(folder):
    folder = Path(folder)
    setup = json.loads((folder / "setup.json").read_text())
    for t in templates(folder):
        source = (folder / f"{t}.tex").read_text()
        variants = {f"font-{k}": preamble(source, font_tex(f)) for k, f in setup["fonts"].items()}
        variants |= {f"size-{s}": sized(source, s) for s in setup["sizes"]}
        variants |= {f"margin-{k}": preamble(source, margin_tex(m)) for k, m in setup["margins"].items()}
        print(t)
        for name, tex in variants.items():
            (folder / f"{t}--{name}.tex").write_text(tex)
            print(f"{t}--{name}")
    for name, tex in alphabets(folder).items():
        (folder / f"{name}.tex").write_text(tex)
        print(name)
    for source in adapted(folder):
        own = source.read_text()
        variants = {f"size-{s}": sized(own, s) for s in setup["sizes"]}
        if own not in variants.values():
            variants["own"] = own  # one set at a size the editor doesn't offer, like 9pt
        for name, tex in variants.items():
            (folder / f"{source.stem}--{name}.tex").write_text(tex)
            print(f"{source.stem}--{name}")


if __name__ == "__main__":
    main(sys.argv[1])
