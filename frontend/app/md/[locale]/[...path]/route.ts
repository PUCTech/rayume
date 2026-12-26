import { indexed, isLang, langs, type Lang } from "@/lib/i18n";
import { doc, href, slugs } from "../../../[lang]/docs/pages";
import { guides } from "../../../[lang]/resources/articles";
import { articleMarkdown } from "../../../[lang]/resources/markdown";
import { posts } from "../../../[lang]/resources/posts";

// The docs, guides and posts as Markdown, for AI tools: a page's address plus .md, with ?lang=pt-br for Portuguese
// (next.config.ts sends those here, lib/i18n.ts's markdownOf names them). All prerendered.
const site = "https://rayume.com";

const pages = (lang: Lang): Record<string, () => string> => ({
  ...Object.fromEntries(slugs.map((s) => [href(s), () => { const d = doc(s, lang); return `# ${d.title}\n\n${d.body.trim()}\n`; }])),
  ...Object.fromEntries(guides[lang].map((a) => [`/resources/${a.slug}`, () => articleMarkdown(a, lang)])),
  ...Object.fromEntries(posts[lang].map((a) => [`/resources/blog/${a.slug}`, () => articleMarkdown(a, lang)])),
});

// links leave with the whole address, in the page's language; a file has only one
const absolute = (md: string, lang: Lang) =>
  md.replace(/\]\((\/[^)#]*)(#[^)]*)?\)/g, (_, path: string, hash = "") => `](${path.includes(".") ? site + path : indexed(site + path, lang)}${hash})`);

export const generateStaticParams = () => langs.flatMap((locale) => Object.keys(pages(locale)).map((p) => ({ locale, path: p.slice(1).split("/") })));

export async function GET(_: Request, { params }: { params: Promise<{ locale: string; path: string[] }> }) {
  const { locale, path } = await params;
  const page = `/${path.join("/")}`;
  const all = isLang(locale) ? pages(locale) : {};
  if (!isLang(locale) || !Object.hasOwn(all, page)) return new Response("Not found\n", { status: 404 });
  return new Response(absolute(all[page](), locale), {
    // the page itself is the one to index
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Language": locale, Link: `<${indexed(site + page, locale)}>; rel="canonical"` },
  });
}
