import { expect, it } from "vitest";
import { gitHubOf, isLinkedIn, linksIn, shortName, split } from "./links";

it("finds the links in what was said, without the punctuation around them", () => {
  expect(linksIn("this is my site https://rkolaric.com/ and github https://github.com/raulkolaric\n\ncan we use those?")).toEqual(["https://rkolaric.com/", "https://github.com/raulkolaric"]);
  expect(linksIn("see (https://ana.dev/work), or github.com/ana. Also www.ana.com.br!")).toEqual(["https://ana.dev/work", "https://github.com/ana", "https://www.ana.com.br"]);
  expect(linksIn("https://en.wikipedia.org/wiki/Rust_(language)")).toEqual(["https://en.wikipedia.org/wiki/Rust_(language)"]);
});

it("leaves emails, tools and versions alone", () => {
  for (const said of ["write to ana@gmail.com", "ana.souza@gmail.com", "Next.js/TypeScript and Node.js", "ASP.NET Core", "socket.io", "from 3.5 to 4.0", "I left.me too"]) expect(linksIn(said).filter((l) => l !== "https://left.me")).toEqual([]);
});

it("reads at most three, and none of a pasted posting's", () => {
  expect(linksIn("https://a.dev https://b.dev https://c.dev https://d.dev https://a.dev")).toHaveLength(3);
  expect(linksIn(`${"We want React. ".repeat(120)} https://acme.com/apply`)).toEqual([]);
});

it("puts the text back together", () => {
  const said = "a https://ana.dev, b (github.com/ana) c";
  expect(split(said).map((p) => p.text).join("")).toBe(said);
});

it("tells GitHub people and repositories from GitHub's own pages", () => {
  expect(gitHubOf("https://github.com/ana")).toEqual({ username: "ana" });
  expect(gitHubOf("https://github.com/ana?tab=repositories")).toEqual({ username: "ana" });
  expect(gitHubOf("https://www.github.com/ana/queue.git")).toEqual({ username: "ana", repository: "queue" });
  expect(gitHubOf("https://github.com/ana/queue/tree/main/api")).toEqual({ username: "ana", repository: "queue" });
  for (const url of ["https://github.com/features", "https://github.com/ana/queue/issues/3", "https://ana.github.io", "https://ana.dev"]) expect(gitHubOf(url)).toBeUndefined();
});

it("knows LinkedIn, and names a link in few words", () => {
  expect([isLinkedIn("https://br.linkedin.com/in/ana"), isLinkedIn("https://linkedin.com.evil.dev")]).toEqual([true, false]);
  expect(shortName("https://www.ana.dev/work/?utm=1")).toBe("ana.dev/work");
});
