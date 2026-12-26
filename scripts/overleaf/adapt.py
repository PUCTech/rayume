"""Writes the Overleaf templates Rayume fills: frontend/resumes/overleaf/<slug>.tex and the gallery's overleaf.json.

Each template here was compared by eye with its original's sample PDF: paper, margins, type size, font, header, section
titles, entries and bullets are the original's, set as the three commands the shared body uses (\\resheader, \\ressection,
\\role). One that can't be made faithful that way (a photo, dates in the margin, tables) stays out, as a sample only.

Usage, from the repo's root: python3 -I scripts/overleaf/adapt.py   (reads scripts/overleaf/data/manifest.jsonl)
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend/resumes/overleaf"
JSON = ROOT / "frontend/app/[lang]/templates/overleaf.json"

HEAD = r"""% {name} ({author}, Overleaf, {license}), set on the shared content (body.tex) by
% scripts/overleaf/adapt.py: the original's page, type and layout, rewritten as the body's three commands.
\documentclass[{options}]{{{cls}}}
\usepackage[{page}]{{geometry}}
{font}
\usepackage{{enumitem}}
\usepackage{{xcolor}}
\usepackage[hidelinks]{{hyperref}}
\pagestyle{{empty}}
\raggedbottom
\raggedright
\setlength{{\parindent}}{{0pt}}
\setlength{{\parskip}}{{0pt}}
"""

# The body gives the header's contact line as one text, its items split by $\bullet$. This reads it into the address,
# the email and phone, and the links, for a header that sets them apart or with an icon each.
CONTACT = r"""
\ExplSyntaxOn
\seq_new:N \l_ry_all_seq
\seq_new:N \l_ry_direct_seq
\seq_new:N \l_ry_links_seq
\tl_new:N \contactaddress
\cs_new_protected:Npn \ry_sort:n #1
  {
    \regex_match:nnTF { @ } {#1} { \seq_put_right:Nn \l_ry_direct_seq { \contactitem{mail}{#1} } }
      { \regex_match:nnTF { \c{underline} } {#1}
          { \regex_match:nnTF { \A \c{underline} . [\+\(\d] [\d\s\(\)\-\.]{5} } {#1}
              { \seq_put_right:Nn \l_ry_direct_seq { \contactitem{phone}{#1} } }
              { \regex_match:nnTF { (?i)linkedin } {#1} { \seq_put_right:Nn \l_ry_links_seq { \contactitem{linkedin}{#1} } }
                  { \regex_match:nnTF { (?i)github } {#1} { \seq_put_right:Nn \l_ry_links_seq { \contactitem{github}{#1} } }
                      { \seq_put_right:Nn \l_ry_links_seq { \contactitem{link}{#1} } } } } }
          { \tl_set:Nn \contactaddress {#1} } }
  }
\NewDocumentCommand \readcontact { m }
  { \seq_set_split:Nnn \l_ry_all_seq { $\bullet$ } {#1} \seq_map_function:NN \l_ry_all_seq \ry_sort:n }
\NewDocumentCommand \contactdirect { m } { \seq_use:Nn \l_ry_direct_seq {#1} }
\NewDocumentCommand \contactlinks { m } { \seq_use:Nn \l_ry_links_seq {#1} }
\NewDocumentCommand \contactlist { m }
  { \seq_concat:NNN \l_ry_all_seq \l_ry_direct_seq \l_ry_links_seq \seq_use:Nn \l_ry_all_seq {#1} }
\NewDocumentCommand \contactall { m }
  { \tl_if_empty:NF \contactaddress { \seq_put_left:NV \l_ry_direct_seq \contactaddress } \contactlist {#1} }
\NewDocumentCommand \ifaddress { +m } { \tl_if_empty:NF \contactaddress {#1} }
\NewDocumentCommand \iflinks { +m } { \seq_if_empty:NF \l_ry_links_seq {#1} }
\ExplSyntaxOff
\newcommand{\contactitem}[2]{#2}
% an underline can't wrap: a linked name wider than its column goes without one
\let\ruled\underline
\renewcommand{\underline}[1]{\begingroup\sbox0{#1}\ifdim\wd0>\linewidth\endgroup#1\else\endgroup\ruled{#1}\fi}
"""
# a section's icon goes by its heading, in every language words.json has
def section_icons():
    words = [w["headings"] for w in json.loads((ROOT / "frontend/resumes/words.json").read_text()).values()]
    icons = {"Experience": "faBuilding", "Projects": "faCode", "Education": "faGraduationCap", "Certifications": "faCertificate",
             "Volunteering": "faHeart", "Technical Skills": "faCogs"}
    names = {section: dict.fromkeys(w[section].replace(" ", "~") for w in words) for section in icons}
    return "\n".join("  " + " ".join(f"{{{name}}}{{\\{icons[section]}}}" for name in found) for section, found in names.items())


ICONS = r"""\usepackage{fontawesome5}
\newcommand{\iconof}[1]{\csname icon#1\endcsname}
\newcommand{\iconmail}{\faEnvelope}\newcommand{\iconphone}{\faPhone*}\newcommand{\iconlink}{\faLink}
\newcommand{\iconlinkedin}{\faLinkedin}\newcommand{\icongithub}{\faGithub}
"""


def item(text, inside=""):
    """How a contact item is set: #1 its kind, #2 itself. inside: what its underline becomes, ##1 the text."""
    plain = f"\\renewcommand{{\\underline}}[1]{{{inside}}}" if inside else ""
    return f"\\renewcommand{{\\contactitem}}[2]{{{{{plain}{text}}}}}\n"


ICONED = ICONS + item("\\mbox{\\iconof{#1}\\ #2}")
PLAIN = item("#2", "##1")
LM = "% Computer Modern, as Latin Modern: the class's own"


def otf(file, faces="UprightFont=*-regular,BoldFont=*-bold,ItalicFont=*-italic,BoldItalicFont=*-bolditalic"):
    return f"\\usepackage{{fontspec}}\\setmainfont{{{file}}}[Extension=.otf,{faces}]"


PALATINO = otf("texgyrepagella")
CHARTER = otf("XCharter", "UprightFont=*-Roman,BoldFont=*-Bold,ItalicFont=*-Italic,BoldItalicFont=*-BoldItalic")
UPPER = "\\MakeUppercase{#1}"


def title(style, before="6pt", after="3pt", rule="", indent="0pt", text="#1"):
    """A section title over a full-width rule; the text under it is set in by indent."""
    rule = f"{{{rule}\\hrule}}" if rule else "\\hrule"
    return (f"\\newcommand{{\\ressection}}[1]{{\\par\\leftskip=0pt\\vspace{{{before}}}{{{style} {text}\\par}}\\nobreak\\vspace{{2.5pt}}"
            f"{rule}\\nobreak\\vspace{{{after}}}\\vspace{{2.5pt}}\\leftskip={indent}}}\n")


def role(a, b, c, d, gap="", first="dates"):
    """An entry's two lines, each part's style: organization and what stands right of it, title and what stands right of
    it. first: what the first line has on the right. The organization comes first, as the editor finds an entry by it;
    an entry with none puts its title there, and a second role under one (latex.py's SAME) is set as a title is."""
    right, under = ("#4", "#2") if first == "dates" else ("#2", "#4")
    return (f"\\newcommand{{\\role}}[4]{{{gap}\\ifx\\relax#1\\relax\n"
            f"  \\ifx\\relax#1\\empty{{{c} #3}}\\else{{{a} #3}}\\fi\\hfill{{{b} #4}}\\par\\if\\relax\\detokenize{{#2}}\\relax\\else{{{c} #2}}\\par\\fi\n"
            f"  \\else{{{a} #1}}\\hfill{{{b} {right}}}\\par{{{c} #3}}\\hfill{{{d} {under}}}\\par\\fi}}\n")


def items(left="1.5em", opts="", label="\\textbullet"):
    return f"\\setlist[itemize]{{leftmargin={left},label={label},itemsep=1pt,parsep=0pt,topsep=2pt,partopsep=0pt{',' + opts if opts else ''}}}\n"


def head(name, line, after="0pt", centre=True, text="#1"):
    """The name and the lines under it."""
    c = "\\centering" if centre else ""
    return f"\\newcommand{{\\resheader}}[2]{{\\readcontact{{#2}}{{{c}{{{name} {text}\\par}}{line}\\par}}\\vspace{{{after}}}}}\n"


DOT = "{\\raisebox{0.15ex}{\\scriptsize\\textbullet}}"
BAR = "\\AtBeginDocument{\\let\\bullet\\mid}\n"  # "Project | its stack", where the body writes a bullet
ADDRESS = "\\ifaddress{\\contactaddress\\par}"
SIDES = ("\\begin{minipage}[t]{0.5\\textwidth}\\raggedright %s\\end{minipage}"
         "\\begin{minipage}[t]{0.5\\textwidth}\\raggedleft %s\\end{minipage}")

JAKE = "letterpaper,left=0.4in,right=0.4in,top=0.22in,bottom=0.5in"
SB2NOV = "letterpaper,left=0.5in,right=0.5in,top=0.5in,bottom=0.5in"


def jake(section="\\large\\bfseries", rule="", gap="", first="dates", contact=ICONED, text="#1"):
    """Jake's Resume and what grew from it: narrow margins, an icon by each contact, small text in the bullets."""
    return dict(options="letterpaper,11pt", page=JAKE, font=LM, macros=BAR + contact
                + head("\\Huge\\scshape", f"\\vspace{{1pt}}{ADDRESS}\\vspace{{1pt}}{{\\small\\contactlist{{\\quad}}\\par}}")
                + title(section, "5pt", "3pt", rule, text=text)
                + role("\\bfseries", "\\small\\bfseries", "\\small\\itshape", "\\small\\itshape", gap, first)
                + items("0.32in", "before=\\small", DOT))


def sb2nov(font, name, contact, section="\\large\\scshape", first="dates", extra="", size="11pt"):
    """sb2nov's resume and its kin: entries set in under full-width section rules."""
    return dict(options=f"letterpaper,{size}", page=SB2NOV, font=font, macros=BAR + extra
                + head(name, f"\\vspace{{2pt}}{{\\small{contact}\\par}}") + title(section, "7pt", "4pt", indent="0.15in")
                + role("\\bfseries", "", "\\small\\itshape", "\\small\\itshape", first=first) + items("0.45in", "before=\\small", DOT))


BASKERVILLE = r"""\usepackage{baskervillef}
% an 8-bit font: outside the accented letters, its slots aren't Unicode's
\newcommand{\letter}[2]{\catcode`#1=\active\begingroup\lccode`~=`#1\lowercase{\endgroup\protected\def~}{#2}}
\letter{ª}{\textsuperscript{a}}\letter{º}{\textsuperscript{o}}\letter{°}{\textdegree}
\letter{«}{\guillemotleft}\letter{»}{\guillemotright}\letter{¿}{\textquestiondown}\letter{¡}{\textexclamdown}
\letter{ß}{\ss}\letter{œ}{\oe}\letter{Œ}{\OE}\letter{ł}{\l}\letter{Ł}{\L}"""


def complexity(name):
    """Complexity Explorer's CV: the address and the links at either side under a centred name, light italic titles."""
    return (PLAIN + f"\\newcommand{{\\resheader}}[2]{{\\readcontact{{#2}}{{\\centering{name} #1\\par}}\\vspace{{8pt}}{{\\large"
            + SIDES % ("\\ifaddress{\\contactaddress\\\\}\\contactdirect{\\\\}", "\\contactlinks{\\\\}") + "\\par}\\vspace{6pt}}\n"
            + title("\\itshape", "9pt", "4pt", indent="0.15in") + role("\\bfseries", "", "\\small\\itshape", "\\small\\itshape")
            + items("0.45in", "before=\\small,itemsep=0pt", DOT))


# Rover and Maths Volunteers: Inter, brown titles with a grey rule running to the margin
ROVER = "a4paper,top=1.8cm,bottom=1in,left=2.5cm,right=2.5cm"
# Every text the body gives is set whole and in a font of its own, or a drawn or math mark apart from the next: the
# editor finds each on the page by its run (frontend/app/[lang]/resumes/regions.ts, overlay.tsx).
INTER = "\\usepackage{inter}\n\\renewcommand{\\familydefault}{\\sfdefault}"
BROWN = ("\\definecolor{sepia}{HTML}{671800}\n" + ICONS + item("\\mbox{{\\color{gray}\\iconof{#1}}\\ #2}", "{\\color{sepia}##1}")
         + "\\renewcommand{\\iconmail}{\\faEnvelope[regular]}\\renewcommand{\\iconphone}{\\faIcon{mobile-alt}}\n"
         "\\newcommand{\\ressection}[1]{\\par\\vspace{11pt}{\\color{sepia}\\large\\interheavy\\MakeUppercase{#1}}~"
         "{\\color{gray}\\leaders\\hrule height 0.75ex depth -0.6ex\\hfill}\\null\\par\\nobreak\\vspace{3pt}}\n")
NINE = dict(cls="extarticle", options="9pt", font=LM)
CAPITALS = title("\\large\\bfseries", "9pt", "8pt", text=UPPER)
# a mark before an entry; drawn, as the editor reads a "•" as a bullet's start
MARK = "\\newcommand{\\entrymark}{\\raisebox{0.45ex}{\\rule{2.2pt}{2.2pt}}\\hspace{3pt}}\n"
MARKED = role("\\entrymark\\bfseries", "\\footnotesize\\itshape", "\\hspace*{5pt}\\footnotesize\\itshape", "\\footnotesize")


def colors(**names):
    return "".join(f"\\definecolor{{{n}}}{{HTML}}{{{c}}}\n" for n, c in names.items())


def named(file, faces, ext="otf"):
    """A family by its files: upright, bold, italic, bold italic."""
    up, bold, italic, both = faces.split()
    return otf(file, f"UprightFont=*{up},BoldFont=*{bold},ItalicFont=*{italic},BoldItalicFont=*{both}").replace(".otf", f".{ext}")


HEROS = otf("texgyreheros")
LMSANS = named("lmsans10", "-regular -bold -oblique -boldoblique")
LATO = named("Lato", "-Light -Bold -LightItalic -BoldItalic", "ttf")
SECTIONICON = "\\ExplSyntaxOn\n\\NewDocumentCommand \\sectionicon { m } { \\str_case:nnF {#1} {\n" + section_icons() + "\n  } {\\faUser} }\n\\ExplSyntaxOff\n"
# contacts in two even columns; one too wide for its half takes the room it needs
CELLS = ("\\newcommand{\\cell}[1]{\\sbox0{#1}\\ifdim\\wd0<0.48\\linewidth\\makebox[0.5\\linewidth][l]{\\usebox0}\\else\\mbox{\\usebox0\\ }\\fi\\allowbreak}\n"
         + ICONS + item("\\cell{\\iconof{#1}\\ \\ #2}", "{\\color{link}##1}"))


def beside(name, contact, left, valign="c"):
    """The name on the left, in left of the width, and the contacts beside it."""
    return (f"\\newcommand{{\\resheader}}[2]{{\\readcontact{{#2}}\\begin{{minipage}}[{valign}]{{{left}\\textwidth}}\\raggedright {name} #1\\par\\end{{minipage}}"
            f"\\begin{{minipage}}[{valign}]{{\\dimexpr\\textwidth-{left}\\textwidth}}\\raggedright {contact}\\end{{minipage}}\\par\\vspace{{6pt}}")


def line(sep, title, right="", tail=""):
    """An entry on one line: the organization in bold, the title after sep, the dates at the right."""
    return (f"\\newcommand{{\\role}}[4]{{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty{{{title}{' ' if title else ''}#3}}\\else\\textbf{{#3}}\\fi\\else\\textbf{{#1}}{sep}{{{title}{' ' if title else ''}#3}}\\fi"
            f"\\if\\relax\\detokenize{{#2}}\\relax\\else{tail}\\fi"
            # dates that don't fit go to the next line whole, still at the right
            f"\\hfill\\penalty50\\hskip1em\\null\\nobreak\\hfill\\mbox{{{right}{' ' if right else ''}#4}}\\par}}\n")


def columns(ratio, wide, narrow, side=1, gap="0.3in"):
    """Two columns, for a header to open with \\opencolumns: the short sections in the narrow one (side), the rest in the
    other. wide, narrow: the section title in each. A section of the person's own goes in the wide one."""
    words = [w["headings"] for w in json.loads((ROOT / "frontend/resumes/words.json").read_text()).values()]
    names = dict.fromkeys(w[s].replace(" ", "~") for s in ("Education", "Certifications", "Volunteering", "Technical Skills") for w in words)
    listed = "\n".join("  " + " ".join(f"{{{n}}}{{}}" for n in list(names)[i:i + 6]) for i in range(0, len(names), 6))
    return ("\\usepackage{paracol}\n\\ExplSyntaxOn\n\\NewDocumentCommand \\ifside { m m m } { \\str_case:nnTF {#1} {\n" + listed + "\n  } {#2} {#3} }\n\\ExplSyntaxOff\n"
            f"\\newcommand{{\\opencolumns}}{{\\setlength{{\\columnsep}}{{{gap}}}\\columnratio{{{ratio}}}\\begin{{paracol}}{{2}}\\raggedright}}\n"
            + wide.replace("\\ressection", "\\widesection") + narrow.replace("\\ressection", "\\narrowsection")
            + f"\\newcommand{{\\ressection}}[1]{{\\par\\ifside{{#1}}{{\\switchcolumn[{side}]\\raggedright\\narrowsection{{#1}}}}{{\\switchcolumn[{1 - side}]\\raggedright\\widesection{{#1}}}}}}\n")


def bare(style, before, after, text=UPPER):
    """A section title with no rule."""
    return f"\\newcommand{{\\ressection}}[1]{{\\par\\vspace{{{before}}}{{{style} {text}\\par}}\\nobreak\\vspace{{{after}}}}}\n"


# A band of color across the page's top, as tall as what it holds (#1), whatever the margins
BAND = ("\\newsavebox{\\bandbox}\\newlength{\\bandheight}\\newlength{\\bandtop}\n"
        "\\newcommand{\\band}[1]{\\sbox{\\bandbox}{\\parbox{\\textwidth}{\\centering #1}}"
        "\\setlength{\\bandtop}{\\dimexpr1in+\\voffset+\\topmargin+\\headheight+\\headsep}"
        "\\setlength{\\bandheight}{\\dimexpr\\bandtop+\\ht\\bandbox+\\dp\\bandbox+14pt}"
        "\\AddToHookNext{shipout/background}{\\put(0,-\\bandheight){\\color{band}\\rule{\\paperwidth}{\\bandheight}}}"
        "\\usebox{\\bandbox}\\par\\vspace{18pt}}\n")


def deedy(header, extra="", sections=""):
    """Deedy's resume: a hairline name over a rule across the page, light grey titles, organizations in capitals."""
    return (PLAIN + colors(ink="333333", soft="5E5E5E") + "\\newfontfamily{\\raleway}{Raleway-Medium.otf}[Ligatures=TeX]\n" + extra + "\\AtBeginDocument{\\color{ink}}\n"
            + "\\newcommand{\\resheader}[2]{\\readcontact{#2}{\\centering{\\fontsize{36}{40}\\selectfont #1\\par}\\vspace{5pt}"
            "{\\raleway\\color{soft}\\contactall{ | }\\par}\\vspace{5pt}\\makebox[\\textwidth][c]{\\rule{\\paperwidth}{0.4pt}}\\par}\\vspace{4pt}" + header + "}\n"
            + sections + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty{\\raleway #3}\\else{\\large\\bfseries #3}\\fi\\else{\\large\\bfseries\\MakeUppercase{#1}} {\\raleway| }{\\raleway #3}\\fi\\par"
            "{\\raleway\\small\\color{soft}#4\\if\\relax\\detokenize{#2}\\relax\\else{ | }#2\\fi\\par}}\n" + items("1.9em", "itemsep=0pt,topsep=3pt"))


# by slug, as the gallery's rows have it
TEMPLATES = {
    "70-plus-ats-rating-resume-template": dict(
        options="a4paper,11pt", page="a4paper,left=1.4cm,top=1.2cm,right=1.2cm,bottom=1cm",
        font="\\usepackage{fontspec}\\newfontfamily{\\boldcaps}{lmromancaps10-regular.otf}[FakeBold=2]",
        macros=BAR + ICONS + item("{\\footnotesize\\iconof{#1}}\\ #2", "##1") + MARK + "\\newcommand{\\resheader}[2]{\\readcontact{#2}"
        + SIDES % ("{\\Large\\bfseries #1\\par}\\contactaddress", "\\contactlist{\\\\}") + "\\par\\vspace{4pt}}\n"
        + title("\\large\\boldcaps", "6pt", "4pt") + MARKED + items("1.7em", "before=\\small,itemsep=0pt", DOT)),
    "abey-resume-template": jake(text=UPPER),
    "academic-cv-template": dict(
        options="letterpaper,11pt", page="letterpaper,left=1in,right=1in,bottom=0.7in,top=0.75in", font="\\usepackage{libertine}",
        macros="\\definecolor{olive}{HTML}{3C8031}\n" + item("\\makebox[0.33\\textwidth][l]{\\csname label#1\\endcsname #2}", "##1")
        + "\\newcommand{\\labelmail}{\\textbf{Email}: }\\newcommand{\\labelphone}{\\textbf{Phone}: }\n"
        + head("\\Huge", "\\vspace{12pt}" + ADDRESS + "\\contactlist{\\allowbreak}", "8pt", False)
        + "% the title stands in a column of its own, beside the section's first line\n"
        "\\newcommand{\\ressection}[1]{\\par\\vspace{11pt}\\leftskip=1.4in\\everypar{\\global\\everypar{}\\llap{\\makebox[1.4in][l]{\\normalfont\\color{olive}#1}}}}\n" + role("\\bfseries", "", "", "", first="place") + items("1.62in", "", DOT)),
    "academic-cv-template-3": dict(
        options="a4paper,11pt", page="a4paper,left=1.4cm,top=0.9cm,right=1.2cm,bottom=1cm", font=PALATINO,
        macros=BAR + "\\usepackage{fontawesome5}\n\\definecolor{darkblue}{RGB}{0,0,139}\n" + item("\\csname social#1\\endcsname #2", "{\\color{darkblue}##1}")
        + "\\newcommand{\\sociallinkedin}{\\faLinkedin\\ }\\newcommand{\\socialgithub}{\\faGithub\\ }\n" + MARK
        + head("\\Huge\\bfseries", "{\\small\\contactdirect{ $|$ }\\par\\iflinks{\\vspace{2pt}\\contactlinks{ $|$ }\\par}\\vspace{2pt}" + ADDRESS + "}")
        + title("\\large\\bfseries\\scshape", "6pt", "4pt") + MARKED + items("1.3em", "before=\\small", DOT)),
    "algouniversity-student-resume-template": jake("\\large\\bfseries\\color{brick}", "\\color{brick}", contact=ICONED + "\\definecolor{brick}{HTML}{B6321C}\n"),
    "ats-friendly-technical-resume": sb2nov("\\usepackage[sfdefault]{roboto}", "\\Huge\\bfseries", "\\contactall{ $|$ }", "\\Large\\bfseries\\scshape",
                                            extra=PLAIN, size="10pt"),
    "austerecv": dict(
        options="letterpaper,10pt", page=SB2NOV, font="\\usepackage[default]{sourcesanspro}", macros=BAR + PLAIN
        + head("\\large\\bfseries", "{\\itshape\\contactall{ {\\upshape|} }\\par}", centre=False) + title("\\large\\scshape", "2pt", "2pt", indent="0.15in")
        + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty\\textit{#3}\\else\\textbf{#3}\\fi\\else\\textbf{#1} | \\textit{#3}\\fi\\hfill\\textit{#4}\\par"
        "\\if\\relax\\detokenize{#2}\\relax\\else{\\small #2}\\par\\fi}\n" + items("0.38in", "itemsep=0pt,topsep=0pt")),
    "coles-resume-template": dict(
        **NINE, page="a4paper,margin=0.75in", macros=PLAIN + head("\\Large\\bfseries", "\\vspace{3pt}\\contactall{\\hspace{0.5em}\\rule[0.5ex]{0.9em}{0.4pt}\\hspace{0.5em}}", text=UPPER)
        + CAPITALS + role("\\bfseries", "", "\\itshape", "", first="place") + items("2.2em", "itemsep=0pt,topsep=5pt")),
    "cs-slash-it-slash-swe-resume-template": sb2nov(LM, "\\Huge\\bfseries", "\\contactall{ $|$ }", first="place"),
    "cv-estudiante-microthali": sb2nov("\\usepackage[default]{sourcesanspro}", "\\Huge\\bfseries", "\\contactall{ $|$ }", first="place", size="12pt")
    | {"page": SB2NOV.replace("top=0.5in", "top=0.62in")},
    "cv-template": dict(
        options="a4paper,12pt", page="a4paper,left=1.18in,right=0.79in,top=1.25in,bottom=1.2in", font=LM, macros=PLAIN
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}{\\centering{\\Large\\bfseries #1\\par}{\\large Curriculum Vitae\\par}}"
        "\\vspace{10pt}\\textbf{Contact Information}\\par\\contactall{\\\\}\\par}\n"
        "\\newcommand{\\ressection}[1]{\\par\\vspace{0.22in}{\\centering\\bfseries\\MakeUppercase{#1}\\par}\\nobreak\\vspace{12pt}}\n"
        + role("\\bfseries", "", "", "") + items("2em", "topsep=6pt")),
    "cv-template-2024": dict(
        options="a4paper,10pt", page="a4paper,margin=1in", font=LM, macros=ICONS + "\\definecolor{olive}{RGB}{85,107,47}\n"
        + item("\\mbox{\\iconof{#1}\\ #2}", "##1")
        + head("\\Huge\\bfseries", "\\vspace{2mm}" + ADDRESS + "\\vspace{3mm}\\contactlist{\\hspace{7mm plus 4mm}}", "4pt")
        + SECTIONICON + title("\\large\\bfseries\\color{olive}\\sectionicon{#1}\\ ", "11pt", "7pt", "\\color{olive}")
        + "\\newcommand{\\role}[4]{{\\bfseries\\color{olive}#1\\hfill #4$\\mathbf{:}$} \\textit{#3}\\par\\if\\relax\\detokenize{#2}\\relax\\else #2\\par\\fi}\n" + items("1.6em")),
    "dis-cv-template": dict(options="a4paper,11pt", page="a4paper,left=1in,right=1in,top=1.2in,bottom=1in", font="\\usepackage[sfdefault]{inter}",
                            macros=complexity("\\huge")),
    "eth-juniors-cv-template": sb2nov("\\usepackage[default]{lato}", "\\Huge\\bfseries", "\\contactall{\\quad$|$\\quad}", "\\large"),
    "ethans-resume-template": dict(
        options="letterpaper,11pt", page=SB2NOV, font=PALATINO, macros=PLAIN + "\\linespread{1.05}\n"
        + head("\\LARGE\\bfseries\\scshape", "\\vspace{1pt}{\\small\\contactall{ $\\ \\diamond\\ $ }\\par}") + title("\\large\\scshape", "9pt", "4pt")
        + role("\\bfseries", "", "\\small", "\\small", first="place") + items("0.27in", "before=\\small", DOT)),
    "jakes-resume-anonymous": jake(),
    "maths-volunteers": dict(
        options="a4paper,11pt", page=ROVER, font=INTER, macros=BROWN
        + head("\\fontsize{28}{28}\\selectfont", "\\vspace{12pt}\\small\\ifaddress{{\\color{gray}\\faMapMarker*}\\ \\contactaddress\\quad}\\contactlist{\\quad}")
        + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty{\\color{gray}\\bfseries #3}\\else\\textbf{#3}\\fi\\hfill #4\\par\\else\\textbf{#1}\\hfill #4\\par{\\color{gray}\\bfseries #3\\par}\\fi"
        "\\if\\relax\\detokenize{#2}\\relax\\else{\\color{gray}#2\\par}\\fi}\n" + items("2.2em")),
    "off-campus-template": dict(
        options="a4paper,11pt", page="a4paper,left=0.85cm,top=0.9cm,right=0.85cm,bottom=0.6cm", font=LM, macros=BAR + ICONS + item("\\mbox{\\iconof{#1}\\ #2}", "##1")
        + head("\\LARGE\\bfseries", "\\vspace{3pt}{\\small\\contactall{ $|$ }\\par}") + title("\\large\\scshape", "4pt", "4pt")
        + role("\\small\\bfseries", "\\small", "\\small", "\\small") + items("1.6em", "before=\\small,itemsep=0pt")),
    "phd-application-cv-template": dict(
        **NINE, page="letterpaper,margin=0.75in", macros=PLAIN + head("\\LARGE\\bfseries", "\\vspace{3pt}" + ADDRESS + "\\contactlist{\\hspace{0.5em}\\rule[0.5ex]{0.9em}{0.4pt}\\hspace{0.5em}}", centre=False)
        + CAPITALS + role("\\bfseries", "", "\\itshape", "", first="place") + items("2.2em", "itemsep=0pt,topsep=5pt")),
    "resume-2": dict(
        options="letterpaper,10pt", page=SB2NOV, font="\\usepackage[default]{sourcesanspro}", macros=BAR + PLAIN
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}{\\centering\\LARGE #1\\par}\\vspace{8pt}"
        + SIDES % ("\\contactlinks{\\\\}", "\\ifaddress{\\contactaddress\\\\}\\contactdirect{\\\\}") + "\\par\\vspace{8pt}}\n"
        + title("\\centering", "6pt", "4pt", indent="0.15in") + role("\\bfseries", "", "\\small\\itshape", "\\small\\itshape") + items("0.45in", "before=\\small", DOT)),
    "resume-professional-template-software-engineer": dict(
        options="letterpaper,11pt", page=JAKE, font=CHARTER, macros=BAR + "\\definecolor{airforce}{rgb}{0.36,0.54,0.66}\n" + item("#2", "{\\color{blue}##1}")
        + head("\\huge", "\\vspace{2pt}\\contactall{\\ \\ $-$\\ }") + title("\\large\\bfseries\\color{airforce}", "8pt", "4pt", text=UPPER)
        + role("\\bfseries", "\\small\\bfseries", "\\itshape", "\\small\\itshape", first="place") + items("0.13in", "itemsep=2pt,labelsep=3pt", DOT)),
    "resume-template": jake(contact=ICONS + item("\\mbox{\\color{blue}\\iconof{#1}\\ #2}", "##1")),
    "resume-template-by-kajal-gada": dict(
        options="letterpaper,10pt", page=SB2NOV, font=LM, macros=BAR + PLAIN + head("\\large\\bfseries", "\\contactall{ $\\mid$ }\\par\\vspace{6pt}\\hrule", "2pt")
        + "\\newcommand{\\ressection}[1]{\\par\\vspace{10pt}\\textbf{\\underline{\\MakeUppercase{#1}}}\\par\\nobreak\\vspace{1pt}}\n"
        + role("\\bfseries", "", "\\itshape", "", first="place") + items("1.1em", "itemsep=0pt,topsep=0pt,after=\\vspace{6pt}")),
    "rover-resume": dict(
        options="a4paper,11pt", page=ROVER, font=INTER, macros=BAR + BROWN
               + "\\renewcommand{\\iconlinkedin}{\\faLinkedinIn}\n"
        # the original's first name is thin: one weight here, as the editor changes a name as one text
        + head("\\fontsize{36}{36}\\selectfont\\interheavy", "\\vspace{10pt}\\small\\contactall{ $|$ }", text=UPPER)
        + role("\\large\\fontseries{sb}\\selectfont", "\\large\\fontseries{sb}\\selectfont", "\\large\\fontseries{medium}\\selectfont", "\\large\\fontseries{medium}\\selectfont")
        + items("1.5em", "itemsep=0pt")),
    "sfiucr-template-cv-slash-resume": dict(
        options="letterpaper,11pt", page="letterpaper,left=1in,right=1in,top=1.2in,bottom=1in", font=BASKERVILLE, macros=complexity("\\LARGE")),
    "swe-resume-template": sb2nov("\\usepackage[default]{lato}", "\\Huge\\bfseries", "\\contactall{\\quad}", "\\large", extra=ICONED),
    "tech-resume": jake(first="place", gap="\\vspace{2pt}"),
    "adaptive-cv": dict(
        options="a4paper,10pt", page="a4paper,left=57pt,right=57pt,top=22pt,bottom=0.6in", font=named("Roboto", "-Light -Bold -LightItalic -BoldItalic"),
        macros=colors(band="343E48", salmon="E8503A", ink="555555") + ICONS + item("\\mbox{\\iconof{#1}\\ #2}", "{\\color{salmon}##1}") + BAND + "\\AtBeginDocument{\\color{ink}}\n"
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}\\band{\\color{white}\\fontsize{25}{30}\\selectfont #1\\ifaddress{\\par\\vspace{4pt}\\large\\contactaddress}}"
        "{\\centering\\contactlist{\\quad}\\par}\\vspace{6pt}}\n" + bare("\\Large\\bfseries\\color{salmon}", "9pt", "4pt", "#1")
        + line(", ", "", tail=", #2") + items("1.4em", "itemsep=0pt")),
    "asu-resume-template": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.5in,right=0.5in,top=0.45in,bottom=0.5in", font=HEROS, macros=PLAIN
        + head("\\fontsize{23}{27}\\selectfont\\bfseries", "\\vspace{2pt}\\hrule\\vspace{5pt}\\contactall{ \\textbf{\\textbullet} }", text=UPPER)
        + title("\\bfseries", "7pt", "2pt", text=UPPER) + role("\\bfseries", "", "", "") + items("2em")),
    "cv-template-2": dict(
        options="letterpaper,11pt", page="letterpaper,left=0.5in,right=0.5in,top=0.5in,bottom=0.5in", font=named("CormorantGaramond", "-Regular -Bold -Italic -BoldItalic", "ttf"),
        macros=BAR + PLAIN + head("\\LARGE\\scshape", "\\vspace{3pt}\\contactall{ \\textbullet\\ }") + title("\\large\\scshape", "3pt", "2pt")
        + role("\\bfseries\\scshape", "\\small", "\\small\\itshape", "\\small\\itshape") + items("0.7em", "labelsep=0.35em,itemsep=0pt")),
    "data-science-tech-resume-template": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.5in,right=0.5in,top=0.55in,bottom=0.5in", font="\\usepackage[default,semibold]{sourcesanspro}",
        macros=colors(steel="3D5A80") + item("#2", "{\\color{steel}##1}")
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}\\begin{minipage}{0.27\\textwidth}\\raggedright\\contactdirect{\\\\}\\end{minipage}"
        "\\begin{minipage}{0.46\\textwidth}\\centering{\\fontsize{25}{28}\\selectfont\\bfseries #1\\par}\\ifaddress{\\vspace{2pt}\\Large\\color{steel}\\contactaddress\\par}\\end{minipage}"
        "\\begin{minipage}{0.27\\textwidth}\\raggedleft\\contactlinks{\\\\}\\end{minipage}\\par\\vspace{5pt}{\\color{steel}\\hrule height 1pt}\\vspace{7pt}}\n"
        + title("\\large\\scshape\\color{steel}", "6pt", "1pt", "\\color{steel}") + role("\\bfseries", "\\bfseries", "\\itshape", "\\itshape") + items("1.2em", "itemsep=0pt,topsep=4pt")),
    "dodi-resume-and-cv-template": dict(
        options="letterpaper,10pt", page="letterpaper,margin=0.5in", font=HEROS, close="\\end{paracol}\n", macros=PLAIN + colors(ocean="0B5394", soft="595959")
        + columns("0.65", bare("\\large\\bfseries\\color{ocean}", "10pt", "4pt"), bare("\\large\\bfseries\\color{ocean}", "10pt", "4pt"), gap="0.5in")
        + beside("\\fontsize{34}{37}\\selectfont\\bfseries\\color{ocean}", "\\contactall{\\\\}", "0.68") + "\\opencolumns}\n"
        "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty\\textit{#3}\\else\\textbf{#3}\\fi\\else\\textbf{#1} -- \\textit{#3}\\fi\\if\\relax\\detokenize{#2}\\relax\\else, #2\\fi\\par{\\small\\color{soft}\\MakeUppercase{#4}\\par}}\n"
        + items("1em", "before=\\small\\color{soft}")),
    "elegant-resume": dict(
        options="a4paper,10pt", page="a4paper,margin=1.2cm", font="\\usepackage[default]{lato}", macros=colors(sky="3F6FE0", ink="333333") + "\\AtBeginDocument{\\color{ink}}\n"
        + ICONS + item("\\mbox{{\\color{sky}\\iconof{#1}}\\ \\ #2}", "##1")
        + head("\\Large\\bfseries\\addfontfeatures{LetterSpace=8}", "\\vspace{6pt}{\\footnotesize\\bfseries\\ifaddress{{\\color{sky}\\faMapMarker*}\\ \\ \\contactaddress\\qquad}\\contactlist{\\qquad}\\par}", "2pt", text=UPPER)
        + title("\\small\\bfseries\\addfontfeatures{LetterSpace=8}\\color{sky}", "11pt", "6pt", "\\color{sky}", text=UPPER).replace("\\hrule", "\\hrule height 1.2pt")
        + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\textbf{#3}\\else\\textbf{\\MakeUppercase{#1}}\\hfill\\textbf{#3}\\fi\\par"
        "\\if\\relax\\detokenize{#2}\\relax\\else{\\color{sky}\\faMapMarker*}\\ \\ #2\\fi\\hfill{\\color{sky}\\faCalendar[regular]}\\ \\ #4\\par\\vspace{1pt}}\n"
        + items("1.3em", "", "{\\color{sky}\\textbullet}")),
    "elegant-resume-template": dict(
        options="letterpaper,11pt", page="letterpaper,left=0.75in,right=0.75in,top=0.6in,bottom=0.6in", font=LM, macros=colors(navy="00367B") + PLAIN
        + head("\\LARGE\\bfseries\\itshape\\color{navy}", "\\vspace{9pt}\\contactall{ {\\color{navy}$\\ast$} }", "2pt") + title("\\bfseries\\itshape\\color{navy}", "9pt", "5pt", "\\color{navy}", "0.22in")
        + role("\\bfseries", "\\itshape", "\\itshape", "\\itshape") + items("0.5in", "itemsep=2pt,topsep=4pt", DOT)),
    "faangpath-simple-template": dict(
        options="letterpaper,11pt", page="letterpaper,left=0.4in,right=0.4in,top=0.4in,bottom=0.4in", font=LM, macros=item("\\mbox{#2}", "{\\color{blue}##1}")
        + head("\\LARGE\\bfseries", "\\vspace{5pt}\\contactall{ $\\diamond$ }", "2pt", text=UPPER) + title("\\bfseries", "9pt", "4pt", text=UPPER)
        + role("\\bfseries", "", "", "\\itshape") + items("2.1em", "itemsep=3pt,topsep=4pt")),
    "first-year-resume-template-for-cs": dict(
        options="a4paper,11pt", page="a4paper,left=60pt,right=60pt,top=0.45in,bottom=0.5in", font=LMSANS, macros=colors(blue="3873B3", soft="5F5F5F")
        + ICONS + item("\\mbox{\\iconof{#1}\\ #2}", "##1") + head("\\Huge\\bfseries\\color{blue}", "\\vspace{2pt}\\color{soft}\\small\\contactall{\\ \\ \\raisebox{0.3ex}{\\rule{2.5pt}{2.5pt}}\\ \\ }", "4pt")
        + title("\\Large\\bfseries\\color{blue}", "8pt", "4pt", "\\color{blue}") + role("\\bfseries", "\\bfseries", "\\itshape", "") + items("1.1em", "before=\\small", "{\\color{blue}\\textbullet}")),
    "kyvernetes-cv": dict(
        options="letterpaper,11pt", page="letterpaper,left=0.49in,right=0.49in,top=0.35in,bottom=0.45in", font=named("IBMPlexSans", "-Light -Bold -LightItalic -BoldItalic"),
        macros=colors(deep="005389", link="032BC6") + CELLS + beside("\\fontsize{31}{34}\\selectfont\\bfseries\\color{deep}", "\\small\\contactlist{}\\ifaddress{\\cell{\\faFlag\\ \\ \\contactaddress}}", "0.48") + "}\n"
        + title("\\bfseries\\itshape\\color{deep}", "8pt", "5pt", "\\color{deep}", "0.23in") + role("\\bfseries", "\\itshape", "\\itshape", "\\itshape") + items("0.53in", "topsep=4pt")),
    "libre-cv": dict(
        options="letterpaper,12pt", page="letterpaper,hmargin=1.75cm,top=2cm,bottom=1.8cm", close="\\end{paracol}\n",
        font="\\usepackage{fontspec}\\setmainfont{LinBiolinum}[Extension=.otf,UprightFont=*_R,BoldFont=*_RB,ItalicFont=*_RI,BoldItalicFont=*_RB,BoldItalicFeatures={FakeSlant=0.2}]",
        macros=ICONS + item("\\mbox{\\makebox[1.6em][l]{\\iconof{#1}}#2}", "##1")
        + columns("0.65", title("\\LARGE\\scshape", "12pt", "4pt", text="\\MakeLowercase{#1}"), title("\\LARGE\\scshape", "12pt", "4pt", text="\\MakeLowercase{#1}"))
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}\\begin{minipage}{0.63\\textwidth}\\centering{\\Huge #1\\par}\\ifaddress{\\vspace{8pt}\\large\\contactaddress\\par}\\end{minipage}\\hfill"
        "\\begin{minipage}{0.33\\textwidth}\\small\\contactlist{\\\\[2pt]}\\end{minipage}\\par\\vspace{10pt}\\opencolumns}\n"
        + role("\\bfseries", "", "", "", first="place") + items("1em", "before=\\small,itemsep=2pt,topsep=4pt")),
    "modern-simple-ats-friendly-latex-cv": dict(
        options="a4paper,11pt", page="a4paper,left=25pt,right=25pt,top=0.4in,bottom=0.4in", font=LMSANS, macros=ICONS + item("\\mbox{\\iconof{#1}\\ #2}", "{\\color{blue}##1}")
        + head("\\Huge\\bfseries", "\\vspace{2pt}\\ifaddress{\\textbf{\\contactaddress}\\par\\vspace{5pt}}\\contactlist{\\quad}", "2pt") + title("\\Large\\bfseries", "8pt", "4pt")
        + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty{\\itshape\\color{blue}#3}\\else\\textbf{#3}\\fi\\else\\textbf{#1},\\ {\\itshape\\color{blue}#3}\\fi\\hfill"
        "\\if\\relax\\detokenize{#2}\\relax\\else\\textbf{#2}\\ \\ \\fi{\\itshape #4}\\par}\n"
        + items("1.5em", "before=\\small,itemsep=2pt")),
    "modified-deedy-resume": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.49in,right=0.49in,top=0.3in,bottom=0.4in", font=LATO, close="\\end{paracol}\n",
        macros=deedy("\\opencolumns", columns("0.67", bare("\\Large\\color{soft}", "9pt", "3pt"), bare("\\Large\\color{soft}", "9pt", "3pt"), gap="0.2in"))),
    "modular-professional-cv": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.49in,right=0.49in,top=0.45in,bottom=0.5in", font=named("FiraSans", "-Light -Bold -LightItalic -BoldItalic"),
        macros=colors(link="0069D9", slate="3C454D") + CELLS + SECTIONICON + beside("\\LARGE\\bfseries", "\\small\\contactlist{}\\ifaddress{\\cell{\\faHome\\ \\ \\contactaddress}}", "0.48", "t") + "}\n"
        + title("\\bfseries\\color{link}\\sectionicon{#1}\\ ", "9pt", "5pt", "\\color{link}", "0.14in") + role("\\bfseries", "\\small\\color{slate}", "\\small\\itshape\\color{slate}", "\\small\\itshape\\color{slate}")
        + items("0.32in", "before=\\small")),
    "naman-cv": dict(
        options="a4paper,12pt", page="a4paper,left=30pt,right=30pt,top=0.45in,bottom=0.5in", font=LM, macros=colors(navy="003399") + ICONS + item("\\mbox{\\color{navy}\\iconof{#1}\\ #2}", "##1")
        + head("\\Huge", "\\vspace{4pt}{\\small\\contactall{ $|$ }\\par}", "2pt") + title("\\Large\\scshape", "8pt", "5pt") + role("\\bfseries", "", "", "") + items("1.2em", "itemsep=2pt")),
    "resume-public": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.52in,right=0.52in,top=0.35in,bottom=0.4in", font=otf("texgyretermes"), macros=BAR + PLAIN + colors(blue="4472C4", soft="414141")
        + head("\\Large\\bfseries", "\\vspace{3pt}{\\footnotesize\\contactall{\\quad|\\quad}\\par}", "3pt", text=UPPER)
        + "\\newcommand{\\ressection}[1]{\\par\\vspace{9pt}{\\bfseries\\color{blue}\\MakeUppercase{#1}}~{\\color{soft}\\leaders\\hrule height 0.5pt\\hfill}\\null\\par\\nobreak\\vspace{3pt}}\n"
        + line(", ", "\\itshape", "\\small\\color{soft}", "\\ | #2") + items("1em", "itemsep=0pt,topsep=1pt")),
    "resume-slash-cv": dict(
        options="a4paper,10pt", page="a4paper,left=6mm,right=6mm,top=7mm,bottom=7mm", font=named("SourceSerifPro", "-Regular -Bold -RegularIt -BoldIt"), close="\\end{paracol}\n",
        macros=PLAIN + colors(band="262626", soft="4C4D4C") + "\\newfontfamily{\\garamond}{CormorantGaramond}[Ligatures=TeX,Extension=.ttf,UprightFont=*-Regular,BoldFont=*-Bold]\n" + BAND
        + columns("0.3", bare("\\Large\\garamond\\bfseries", "9pt", "4pt", "\\underline{\\MakeUppercase{#1}}"), bare("\\Large\\garamond\\bfseries", "9pt", "4pt", "\\underline{\\MakeUppercase{#1}}"), 0)
        + "\\newcommand{\\resheader}[2]{\\readcontact{#2}\\band{\\garamond\\color{white}{\\fontsize{26}{30}\\selectfont #1\\par}\\vspace{4pt}\\large\\contactall{ | }}\\opencolumns}\n"
        + line(" -- ", "", "\\color{soft}", ", #2") + items("1em", "itemsep=0pt,topsep=1pt")),
    "resume-template-by-orest": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.5in,right=0.5in,top=0.45in,bottom=0.5in", font=HEROS, macros=PLAIN + colors(blue="006EB8")
        + head("\\Huge\\bfseries\\scshape\\color{blue}", "\\vspace{3pt}\\contactall{ {\\color{gray}|} }") + title("\\large\\bfseries\\scshape", "5pt", "3pt")
        + role("\\bfseries", "\\itshape", "", "") + items("1.2em", "itemsep=0pt,topsep=1pt")),
    "single-column-deedy-cv-slash-resume-template": dict(
        options="letterpaper,10pt", page="letterpaper,left=0.49in,right=0.49in,top=0.3in,bottom=0.4in", font=LATO, macros=deedy("", sections=bare("\\Large\\color{soft}", "9pt", "3pt"))),
    "two-column-cv-template-with-moderncv": dict(
        options="a4paper,11pt", page="a4paper,left=29pt,right=29pt,top=0.45in,bottom=0.45in", font=PALATINO, close="\\end{paracol}\n", macros=colors(blue="3873B3", soft="5F5F5F")
        + ICONS + item("\\mbox{\\iconof{#1}\\ \\ #2}", "##1")
        + columns("0.63", title("\\large\\bfseries\\color{blue}", "7pt", "4pt", "\\color{blue}", text=UPPER), title("\\large\\bfseries\\color{blue}", "7pt", "4pt", "\\color{blue}", text=UPPER), gap="0.22in")
        + head("\\Huge\\bfseries\\color{blue}", "\\ifaddress{{\\color{soft}\\contactaddress\\par}}\\vspace{7pt}\\contactlist{\\hspace{2.5em}}", "2pt").rstrip("}\n") + "}\\opencolumns}\n"
        + "\\newcommand{\\role}[4]{\\ifx\\relax#1\\relax\\ifx\\relax#1\\empty{\\itshape #3}\\else{\\bfseries #3}\\fi\\hfill{\\itshape #4}\\par\\else{\\bfseries\\color{blue}#1}{\\color{blue}\\scriptsize\\dotfill}\\null\\par"
        "{\\itshape #3}\\hfill\\penalty50\\hskip1em\\null\\nobreak\\hfill{\\itshape\\mbox{#4}\\if\\relax\\detokenize{#2}\\relax\\else, #2\\fi}\\par\\fi}\n" + items("1.1em", "itemsep=0pt", DOT)),
}


def main():
    rows = {r["id"]: r for r in map(json.loads, (ROOT / "scripts/overleaf/data/manifest.jsonl").open())}
    listed = {t["file"]: t for t in json.loads(JSON.read_text())}
    for old in OUT.glob("*.tex"):
        old.unlink()
    for slug, t in TEMPLATES.items():
        # its sample's picture is named by the original's Overleaf id, which tells apart two that share a slug
        r, t = rows[Path(listed[slug]["picture"]).stem], {"cls": "article", "close": ""} | t
        tex = HEAD.format(name=r["name"], author=r["author"], license=r["license"], **{k: t[k] for k in ("options", "cls", "page", "font")})
        (OUT / f"{slug}.tex").write_text(f"{tex}{CONTACT}{t['macros']}\n\\begin{{document}}\n\\input{{body}}\n{t['close']}\\end{{document}}\n")
    lines = ",\n".join("  " + json.dumps(listed[slug], ensure_ascii=False) for slug in TEMPLATES)
    JSON.write_text(f"[\n{lines}\n]\n")
    print(len(TEMPLATES), "templates")


if __name__ == "__main__":
    main()
