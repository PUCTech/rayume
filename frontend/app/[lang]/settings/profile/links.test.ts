import { describe, expect, it } from "vitest";
import { isWebUrl, sameLink, shown, siteOf, withScheme } from "./links";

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
