import { describe, expect, it } from "vitest";
import { templates } from "../templates/data";
import { readFileSync } from "node:fs";
import { dates, esc, fromTex, href, inline, safe, styled, toTex, undates, withDoc, wordsFor, type Doc } from "./tex";
import { plain } from "./regions";

// The escaper is the LaTeX-injection boundary (docs/security/README.md): typed text must never run a command.
describe("esc", () => {
  it("escapes every character LaTeX reads as markup", () => {
    expect(esc("50% & $5 #1 a_b {x}")).toBe("50\\% \\& \\$5 \\#1 a\\_b \\{x\\}");
    expect(esc("\\input{/etc/passwd}")).toBe("\\textbackslash{}input\\{/etc/passwd\\}");
    expect(esc("~^")).toBe("\\textasciitilde{}\\textasciicircum{}");
  });

  it("spells typographic punctuation the LaTeX way and collapses spaces", () => {
    expect(esc("  2019 – 2021 … ok  ")).toBe("2019 -- 2021 \\ldots{} ok");
  });

  it("reads back as typed", () => {
    for (const s of ["C# & C++ {fast}", "a\\b ~ c^d", "100% on_time $"]) expect(fromTex(esc(s))).toBe(s);
  });
});

describe("toTex", () => {
  it("turns paired <b>, <i>, <u> into commands and escapes the rest", () => {
    expect(toTex("<b>Led</b> a team of 5 &amp; shipped")).toBe("\\textbf{Led} a team of 5 \\& shipped");
  });

  it("drops unpaired tags so braces stay balanced", () => {
    expect(toTex("<b>open only")).toBe("open only");
  });
});

describe("href", () => {
  it("keeps web, mail and phone links, adding https when there's no scheme", () => {
    expect(href("github.com/me")).toBe("https://github.com/me");
    expect(href("mailto:me@x.com")).toBe("mailto:me@x.com");
    expect(href("tel:+5511999999999")).toBe("tel:+5511999999999");
  });

  it("rejects other schemes", () => {
    expect(href("javascript:alert(1)")).toBe("");
    expect(href("file:///etc/passwd")).toBe("");
  });

  it("leaves nothing LaTeX reads as markup bare", () => {
    expect(href("https://x.com/a_b#c%20d")).toBe("https://x.com/a\\_b\\#c\\%20d");
    expect(href("https://x.com/}\\input{x}")).toBe("https://x.com/\\%7D/input\\%7Bx\\%7D");
  });
});

describe("safe", () => {
  it("lets only <b>, <i> and <u> through as HTML", () => {
    expect(safe("<b>ok</b><img src=x onerror=alert(1)>")).toBe("<b>ok</b>&lt;img src=x onerror=alert(1)>");
  });
});

// The toolbar's font, size and margins, written into a template's preamble (latex-worker/warm/variants.py does the
// same for the image's offline cache, and must stay in step).
describe("styled", () => {
  const template = (name: string) => readFileSync(`resumes/${name}.tex`, "utf8");

  it("sets the size wherever the class options have it", () => {
    expect(styled(template("jake"), { size: "12" })).toContain("\\documentclass[letterpaper,12pt]{article}");
    expect(styled(template("awesome"), { size: "11" })).toContain("\\documentclass[11pt, a4paper]{rayume-awesome-cv}");
    expect(styled("\\documentclass[letterpaper]{article}", { size: "12" })).toBe("\\documentclass[12pt,letterpaper]{article}");
    expect(styled("\\documentclass{article}", { size: "11" })).toBe("\\documentclass[11pt]{article}");
  });

  it("sets a font from its OpenType files, as main and sans font, before the document", () => {
    const tex = styled(template("moderncv"), { font: "charter" });
    expect(tex).toMatch(/\\usepackage\{fontspec\}\\setmainfont\{XCharter\}\[Extension=\.otf,UprightFont=\*-Roman,.*\]\\setsansfont\{XCharter\}.*\n\\begin\{document\}/);
  });

  it("sets margins through geometry, loading it when the template doesn't", () => {
    expect(styled(template("jake"), { margin: "wide" })).toContain("\\@ifpackageloaded{geometry}{\\geometry{margin=0.7in}}{\\usepackage[margin=0.7in]{geometry}}");
  });

  it("leaves the template as it is with nothing set, or a value it doesn't offer", () => {
    for (const name of ["classic", "jake", "altacv"]) expect(styled(template(name), { font: "comic", size: "9", margin: "huge" })).toBe(template(name));
  });

  it("works on every template: each sets the shared body", () => {
    for (const name of templates.map((t) => t.file)) expect(template(name)).toContain("\\input{body}");
  });
});

// Source Sans (Awesome CV) maps its hyphen to U+2011: the page's text still matches the LaTeX's "-"
describe("hyphens a font maps elsewhere", () => {
  it("read as hyphens in the page's text", () => {
    expect(plain("pix\u2011kit")).toBe("pix-kit");
  });

  it("find the LaTeX's own hyphen when the run is rewritten", () => {
    const doc: Doc = { bullets: {}, runs: { "0:pix\u2011kit": "pix-kit v2" }, added: [] };
    expect(withDoc("\\textbf{pix-kit} $\\bullet$ TypeScript\n", doc, [])).toContain("\\textbf{pix-kit v2}");
  });
});

describe("a resume's words in its own language", () => {
  it.each([
    ["es", "Experiencia", "Actualidad"],
    ["pt", "Experiência", "Atual"],
    ["pt-PT", "Experiência", "Presente"],
    ["ja", "Experience", "Present"],
  ])("%s", (lang, heading, present) => {
    expect(wordsFor(lang).headings.Experience).toBe(heading);
    expect(dates("2024-09", null, lang)).toMatch(new RegExp(`${present}$`));
  });
  it("reads dates back in any language it prints", () => {
    expect(undates(dates("2024-09", "2025-02", "de"))).toEqual({ start: "2024-09", end: "2025-02" });
    expect(undates(dates("2024-09", null, "fr"))).toEqual({ start: "2024-09", end: null });
  });
});

// the same cases as latex.py's with_alphabets (backend/tests/test_latex.py)
describe("alphabets", () => {
  const load = (option = "") => `\\IfFileExists{rayume-alphabets.sty}{\\usepackage${option}{rayume-alphabets}}{}\n\\begin{document}`;
  it.each([
    ["Ação, Zażółć, Nguyễn, €5 → “ok” 🚀", "\\begin{document}"],
    ["Москва", load()],
    ["Αθήνα", load()],
    ["北京", load()],
    ["서울", load()],
    ["東京のチーム", load("[japanese]")],
  ])("%s", (text, begin) => {
    expect(inline("\\begin{document}\n\\input{body}", text)).toBe(`${begin}\n${text}`);
  });
});
