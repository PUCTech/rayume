import { describe, expect, it } from "vitest";
import { headerLinks, isWebUrl, linksIn, sameLink, shown, siteOf, withScheme } from "./links";

describe("profile links", () => {
  it("adds https:// to a bare address and keeps a given scheme", () => {
    expect(withScheme("github.com/you")).toBe("https://github.com/you");
    expect(withScheme("http://you.dev")).toBe("http://you.dev");
    expect(withScheme("javascript:alert(1)")).toBe("javascript:alert(1)");
  });
  it("takes http(s) addresses with a real host only", () => {
    expect(isWebUrl(withScheme("linkedin.com/in/you"))).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("mailto:you@x.com")).toBe(false);
    expect(isWebUrl(withScheme("not a url"))).toBe(false);
    expect(isWebUrl(withScheme("localhost"))).toBe(false);
  });
  it("names the sites it knows, subdomains included, and nothing else", () => {
    expect(siteOf("https://github.com/you")).toBe("GitHub");
    expect(siteOf("https://www.linkedin.com/in/you")).toBe("LinkedIn");
    expect(siteOf("https://br.linkedin.com/in/you")).toBe("LinkedIn");
    expect(siteOf("https://twitter.com/you")).toBe("X");
    expect(siteOf("https://notgithub.com/you")).toBeNull();
    expect(siteOf("https://you.dev")).toBeNull();
  });
  it("shows and compares links without their scheme", () => {
    expect(shown("https://www.github.com/you/")).toBe("github.com/you");
    expect(sameLink("https://github.com/You", "github.com/you/")).toBe(true);
    expect(sameLink("https://github.com/you", "https://github.com/me")).toBe(false);
  });
});

describe("a CV's links", () => {
  it("takes the header's from a PDF, and leaves a project's further down", () => {
    const marks = [
      { url: "mailto:ana@example.com", y: 733 },
      { url: "https://www.linkedin.com/in/ana/", y: 733 },
      { url: "https://ana.dev/", y: 731 },
      { url: "https://github.com/ana", y: 720 },
      { url: "https://someapp.example", y: 480 },
      { url: "https://github.com/ana/someapp", y: 300 },
    ];
    expect(headerLinks(marks)).toEqual(["https://www.linkedin.com/in/ana/", "https://ana.dev/", "https://github.com/ana"]);
  });

  it("reads them in the text: written out at its top, or listed under it", () => {
    const cv = `Ana Souza\nana@example.com | linkedin.com/in/ana | github.com/ana\n${"A line about work\n".repeat(20)}Built https://someapp.example with React\nPortfolio: https://ana.dev`;
    expect(linksIn(cv)).toEqual([
      { label: "LinkedIn", url: "https://linkedin.com/in/ana" },
      { label: "GitHub", url: "https://github.com/ana" },
      { label: "Portfolio", url: "https://ana.dev" },
    ]);
  });

  it("isn't fooled by a repository, a project's link, a repeat or no link at all", () => {
    expect(linksIn(`${"A line\n".repeat(20)}Link: https://someapp.example`)).toEqual([]);
    expect(linksIn("Ana\ngithub.com/ana/app\nhttps://github.com/ana\ngithub.com/ana")).toEqual([{ label: "GitHub", url: "https://github.com/ana" }]);
    expect(linksIn("Ana\nana@example.com")).toEqual([]);
  });
});
