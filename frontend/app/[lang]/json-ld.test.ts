import { describe, expect, it } from "vitest";
import { articleLd, ldJson } from "./json-ld";
import type { Article } from "./resources/content";

describe("ldJson", () => {
  it("escapes < so a string can't close the script tag", () => {
    const out = ldJson({ headline: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).headline).toBe("</script><script>alert(1)</script>");
  });
});

describe("articleLd", () => {
  const post = { slug: "resume-verbs", title: "Verbos", description: "Desc", updated: "2026-11-15", minutes: 5, author: "Time do Rayume", sections: [] } satisfies Article;
  const trail = [
    { href: "/resources", label: "Recursos" },
    { href: "/resources/blog", label: "Blog" },
  ];

  it("describes a post in its language at its canonical address", () => {
    const [p, crumbs] = articleLd(post, "/resources/blog/resume-verbs", trail, "pt-BR")["@graph"];
    expect(p).toMatchObject({
      "@type": "BlogPosting",
      headline: "Verbos",
      description: "Desc",
      dateModified: "2026-11-15T00:00:00Z",
      author: { "@type": "Organization", name: "Time do Rayume" },
      publisher: { name: "Rayume" },
      inLanguage: "pt-BR",
      mainEntityOfPage: "https://rayume.com/resources/blog/resume-verbs?lang=pt-br",
    });
    expect(p).not.toHaveProperty("datePublished");
    expect(crumbs.itemListElement!.map((c) => c.item)).toEqual([
      "https://rayume.com/resources?lang=pt-br",
      "https://rayume.com/resources/blog?lang=pt-br",
      "https://rayume.com/resources/blog/resume-verbs?lang=pt-br",
    ]);
  });

  it("calls a guide an Article", () => {
    const [guide] = articleLd(post, "/resources/resume-verbs", trail.slice(0, 1), "en")["@graph"];
    expect(guide).toMatchObject({ "@type": "Article", mainEntityOfPage: "https://rayume.com/resources/resume-verbs" });
  });
});
