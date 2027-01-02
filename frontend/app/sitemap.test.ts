import { describe, expect, it, vi } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

vi.mock("./[lang]/templates/api", () => ({ listTemplates: async () => [{ slug: "jake", updated_at: "2026-12-01T00:00:00Z" }] }));
// the real indexes pull in the articles' JSX, which needs the app's @/ imports
vi.mock("./[lang]/resources/articles", () => ({ guides: { en: [{ slug: "resume-guide", updated: "2026-11-01" }] } }));
vi.mock("./[lang]/resources/posts", () => ({ posts: { en: [{ slug: "resume-verbs", updated: "2026-11-15" }] } }));
vi.mock("./[lang]/docs/pages", () => ({ slugs: ["", "mcp"] }));

describe("sitemap", () => {
  it("lists public pages with both languages and no private ones", async () => {
    const pages = await sitemap();
    const jake = pages.filter((p) => p.url.startsWith("https://rayume.com/templates/jake"));
    expect(jake.map((p) => p.url)).toEqual(["https://rayume.com/templates/jake", "https://rayume.com/templates/jake?lang=pt-br"]);
    expect(jake[1].alternates?.languages).toEqual({
      en: "https://rayume.com/templates/jake",
      "pt-BR": "https://rayume.com/templates/jake?lang=pt-br",
      "x-default": "https://rayume.com/templates/jake",
    });
    expect(pages.map((p) => p.url)).toContain("https://rayume.com/docs?lang=pt-br");
    expect(pages.some((p) => /\/(home|resumes|jobs|settings|onboarding|connect|login|signup)\b/.test(p.url))).toBe(false);
  });
});

describe("robots", () => {
  it("lets crawlers read the noindex of signed-in pages and points at the sitemap", () => {
    const { rules, sitemap } = robots();
    const disallow = [rules].flat()[0].disallow;
    for (const p of ["/home", "/resumes", "/jobs", "/settings", "/onboarding", "/connect"]) expect(disallow).not.toContain(p);
    expect(disallow).toContain("/api/");
    expect(sitemap).toBe("https://rayume.com/sitemap.xml");
  });
});
