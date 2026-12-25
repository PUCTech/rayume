import { readFileSync } from "node:fs";
import path from "node:path";
import type { Lang } from "@/lib/i18n";

// The docs (rayume.com/docs): one Markdown file per page and language in content/<lang>/<slug>.md, listed here in
// sidebar order. The same files are the pages, /llms.txt's links and /llms-full.txt, so people and AI tools read
// the same words. "" is the overview at /docs. A page's title is its file's first "# " line.
export const groups: { title: Record<Lang, string>; slugs: string[] }[] = [
  { title: { en: "Get started", "pt-BR": "Comece aqui" }, slugs: ["", "tailoring"] },
  { title: { en: "AI apps", "pt-BR": "Apps de IA" }, slugs: ["connect", "chat", "email", "tools"] },
  { title: { en: "Developers", "pt-BR": "Para devs" }, slugs: ["mcp"] },
];
export const slugs = groups.flatMap((g) => g.slugs);
// the overview's name in the sidebar (its page title is "Rayume docs")
export const overview: Record<Lang, string> = { en: "Overview", "pt-BR": "Visão geral" };

const dir = path.join(process.cwd(), "app/[lang]/docs/content");
// where AI apps connect (docs/backend/mcp.md), written {{mcp}} in the Markdown
export const mcp = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

export type Heading = { id: string; title: string };
export type Doc = { slug: string; title: string; description: string; body: string; headings: Heading[] };

// "Claude Code" → "claude-code": a heading's anchor, the same for the page and its contents
export const anchor = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function doc(slug: string, lang: Lang): Doc {
  const md = readFileSync(path.join(dir, lang, `${slug || "index"}.md`), "utf8").replaceAll("{{mcp}}", mcp);
  const [, title = "", rest = ""] = md.match(/^# (.+)\n+([\s\S]*)$/) ?? [];
  // the first paragraph is the page's lede and its description for search and link previews
  const description = rest.split(/\n\n/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`]/g, "").trim();
  const headings = [...rest.matchAll(/^## (.+)$/gm)].map((m) => ({ id: anchor(m[1]), title: m[1] }));
  return { slug, title, description, body: rest, headings };
}

export const href = (slug: string) => (slug ? `/docs/${slug}` : "/docs");
