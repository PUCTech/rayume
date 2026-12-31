import type { Metadata } from "next";
import { share } from "../share";
import { preview, tabTitle } from "./content";
import { guides } from "./articles";
import { posts } from "./posts";
import { ArticlePage } from "./article";
import { getLang } from "../server-lang";
import { words } from "./words";

// Each guide has its own static route folder (no params to wait on, so the page is fully prerendered);
// these two build its metadata and page from the guide with that slug, linking its neighbours in `guides`.
const at = (slug: string) => {
  const i = guides.en.findIndex((g) => g.slug === slug);
  if (i < 0) throw new Error(`No guide with slug "${slug}" in articles/index.ts`);
  return i;
};

export const guideMeta = (slug: string) => async (): Promise<Metadata> => {
  const lang = await getLang();
  const g = guides[lang][at(slug)];
  return share(tabTitle(g.title, "Rayume"), g.description, preview(g, lang), lang);
};

export async function Guide({ slug }: { slug: string }) {
  const lang = await getLang();
  const w = words[lang];
  const list = guides[lang];
  const i = at(slug);
  const prev = list[i - 1];
  const next = list[i + 1];
  return (
    <ArticlePage
      art
      article={list[i]}
      trail={[{ href: "/resources", label: w.resources }]}
      prev={prev && { href: `/resources/${prev.slug}`, title: prev.title, label: w.prevGuide }}
      // the last guide hands over to the blog, so the series never ends on a dead end
      next={
        next
          ? { href: `/resources/${next.slug}`, title: next.title, label: w.nextGuide, cover: next.slug }
          : posts[lang].length
            ? { href: "/resources/blog", title: w.readBlog, label: w.lastGuide }
            : undefined
      }
    />
  );
}
