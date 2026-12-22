import type { MetadataRoute } from "next";
import { langParam } from "../lib/i18n";
import { listTemplates } from "./[lang]/templates/api";
import { guides } from "./[lang]/resources/articles";
import { posts } from "./[lang]/resources/posts";
import { slugs as docs } from "./[lang]/docs/pages";

// Every public, indexed page, each with its two languages' addresses (?lang=, as proxy.ts's hreflang and canonical).
// Signed-in pages, login and the recovery pages stay out (robots.ts). Served here, not by [lang] (proxy.ts skips dots).
const site = "https://rayume.com";

// one entry per language, at the ?lang= address each page names as its canonical, listing the whole hreflang set
const page = (path: string, lastModified?: string): MetadataRoute.Sitemap => {
  const languages = { ...Object.fromEntries(Object.entries(langParam).map(([l, p]) => [l, `${site}${path}?lang=${p}`])), "x-default": site + path };
  return Object.values(langParam).map((p) => ({ url: `${site}${path}?lang=${p}`, ...(lastModified && { lastModified }), alternates: { languages } }));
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
    ...["", "/privacy", "/terms", "/cookies"].flatMap((s) => page(`/legal${s}`)),
    ...page("/pricing"),
    ...page("/about"),
    ...page("/contact"),
  ];
}
