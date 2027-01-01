import { describe, expect, it } from "vitest";
import { fromAcceptLanguage, isPublic, toLang } from "./i18n";

describe("isPublic", () => {
  it("knows the indexed pages from the app", () => {
    for (const p of ["/", "/#how", "/templates", "/templates/jake", "/resources/blog/x", "/legal/terms#opt-out", "/login?redirect_to=/jobs", "/about", "/pricing", "/resume-mcp", "/docs", "/docs/mcp"])
      expect(isPublic(p), p).toBe(true);
    for (const p of ["/home", "/resumes", "/resumes/abc", "/jobs", "/calendar", "/settings/profile", "/onboarding", "/connect", "/templatesx", "/aboutus", "/docsx", "/resume-mcpx"])
      expect(isPublic(p), p).toBe(false);
  });
});

describe("toLang", () => {
  it("reads ?lang= in any case, and nothing else", () => {
    expect(toLang("pt-br")).toBe("pt-BR");
    expect(toLang("PT-BR")).toBe("pt-BR");
    expect(toLang("pt")).toBe("pt-BR");
    expect(toLang("en")).toBe("en");
    expect(toLang("fr")).toBeNull();
    expect(toLang(null)).toBeNull();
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
