import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { changedPages } from "./indexnow.mjs";

const site = "https://rayume.com";
const urls = ["/", "/?lang=pt-br", "/docs", "/docs/tailoring", "/docs/tailoring?lang=pt-br", "/resources/blog", "/resources/blog/verbs", "/resources/ats", "/about", "/templates/jake"].map((p) => site + p);
const pages = (...files: string[]) => changedPages(files.map((f) => `frontend/${f}`), urls).map((u: string) => u.slice(site.length));

test("a changed file sends its page, in both languages", () => {
  expect(pages("app/[lang]/docs/content/pt-BR/tailoring.md")).toEqual(["/docs/tailoring", "/docs/tailoring?lang=pt-br"]);
  expect(pages("app/[lang]/docs/content/en/index.md")).toEqual(["/docs"]);
  expect(pages("app/[lang]/resources/posts/pt-BR/verbs.tsx", "app/[lang]/resources/posts/index.ts")).toEqual(["/resources/blog", "/resources/blog/verbs"]);
  expect(pages("app/[lang]/resources/articles/ats.tsx", "app/[lang]/about/page.tsx")).toEqual(["/resources/ats", "/about"]);
  expect(pages("app/[lang]/(home)/sections/faq.tsx")).toEqual(["/", "/?lang=pt-br"]);
  expect(pages("app/[lang]/share.ts")).toEqual(["/", "/?lang=pt-br"]); // the home page's title
});

test("files that write no public page send nothing", () => {
  expect(pages("app/[lang]/jobs/jobs.tsx", "lib/i18n.ts", "package.json")).toEqual([]);
});

test("the key has its file, which is how the engine knows it's ours", () => {
  const key = readFileSync("scripts/indexnow.mjs", "utf8").match(/const key = "(\w+)"/)![1];
  expect(readFileSync(`public/${key}.txt`, "utf8")).toBe(key);
});
