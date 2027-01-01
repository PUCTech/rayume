import type { MetadataRoute } from "next";
import { indexed, langs } from "../lib/i18n";
import { listTemplates } from "./[lang]/templates/api";
import { guides } from "./[lang]/resources/articles";
import { posts } from "./[lang]/resources/posts";
import { slugs as docs } from "./[lang]/docs/pages";

// Every public, indexed page, each with its two languages' addresses (indexed(), as proxy.ts's hreflang and canonical).
// Signed-in pages, login and the recovery pages stay out (robots.ts). Served here, not by [lang] (proxy.ts skips dots).
const site = "https://rayume.com";

// one entry per language, at the address each page names as its canonical, listing the whole hreflang set
const page = (path: string, lastModified?: string): MetadataRoute.Sitemap => {
  const languages = { ...Object.fromEntries(langs.map((l) => [l, indexed(site + path, l)])), "x-default": site + path };
  return langs.map((l) => ({ url: indexed(site + path, l), ...(lastModified && { lastModified }), alternates: { languages } }));
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    ...page("/"),
    ...page("/templates"),
    ...(await listTemplates()).flatMap((t) => page(`/templates/${t.slug}`, t.updated_at)),
    ...page("/resources"),
    ...guides.en.flatMap((g) => page(`/resources/${g.slug}`, g.updated)),
    ...page("/resources/blog"),
    ...posts.en.flatMap((p) => page(`/resources/blog/${p.slug}`, p.updated)),
    ...docs.flatMap((s) => page(s ? `/docs/${s}` : "/docs")),
    ...["", "/privacy", "/terms", "/cookies", "/accessibility"].flatMap((s) => page(`/legal${s}`)),
    ...page("/pricing"),
    ...page("/resume-mcp"),
    ...page("/about"),
    ...page("/contact"),
  ];
}
