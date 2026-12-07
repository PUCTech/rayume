import { describe, expect, it } from "vitest";
import { esc, fromTex, href, safe, toTex } from "./tex";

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
