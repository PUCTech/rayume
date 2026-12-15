import { describe, expect, it } from "vitest";
import { fromAcceptLanguage, isPublic, localize, unprefix } from "./i18n";

describe("isPublic", () => {
  it("knows the indexed pages from the app", () => {
    for (const p of ["/", "/#how", "/templates", "/templates/jake", "/resources/blog/x", "/legal/terms#opt-out", "/login?redirect_to=/jobs", "/about"])
      expect(isPublic(p), p).toBe(true);
    for (const p of ["/resumes", "/resumes/abc", "/jobs", "/settings/profile", "/onboarding", "/connect", "/templatesx", "/aboutus"])
      expect(isPublic(p), p).toBe(false);
  });
});

describe("localize and unprefix", () => {
  it("prefixes public pages in pt-BR only", () => {
    expect(localize("pt-BR", "/")).toBe("/pt-br");
    expect(localize("pt-BR", "/#how")).toBe("/pt-br#how");
    expect(localize("pt-BR", "/templates")).toBe("/pt-br/templates");
    expect(localize("pt-BR", "/resumes")).toBe("/resumes");
    expect(localize("en", "/templates")).toBe("/templates");
  });
  it("round-trips", () => {
    for (const p of ["/", "/templates", "/legal/terms"]) expect(unprefix(localize("pt-BR", p))).toBe(p);
    expect(unprefix("/pt-brx")).toBe("/pt-brx");
  });
});

describe("fromAcceptLanguage", () => {
  it("takes the first of our two languages by weight", () => {
    expect(fromAcceptLanguage("pt-BR,pt;q=0.9,en;q=0.8")).toBe("pt-BR");
    expect(fromAcceptLanguage("en-US,en;q=0.9,pt;q=0.8")).toBe("en");
    expect(fromAcceptLanguage("fr-FR,fr;q=0.9,pt;q=0.5,en;q=0.4")).toBe("pt-BR");
    expect(fromAcceptLanguage("en;q=0.2,pt-PT;q=0.7")).toBe("pt-BR");
    expect(fromAcceptLanguage("fr")).toBeNull();
    expect(fromAcceptLanguage(null)).toBeNull();
  });
});
