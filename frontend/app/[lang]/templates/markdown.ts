import type { Lang } from "@/lib/i18n";
import { findTemplate, listTemplates, type Template } from "./api";
import { templateOf } from "./data";
import { label } from "./labels";
import { gallery, panel } from "./words";

// The gallery and each template as Markdown, for AI tools (app/md). Names and abstracts come from their authors, so
// what Markdown would read as markup is escaped.
const plain = (s: string) => s.trim().replace(/\s+/g, " ").replace(/[\\`*_[\]<>|#]/g, "\\$&");

const shape = (t: Template, lang: Lang) => [t.layout, t.color, t.density].flatMap((v) => (v ? [label(lang, v)] : []));
const ats = (t: Template, lang: Lang) => (t.layout && t.ats ? panel[lang].ats : t.layout === "Two column" ? panel[lang].twoColumns : null);

// the templates the page lists: those Rayume can fill
export async function galleryMarkdown(lang: Lang) {
  const w = gallery[lang];
  const rows = (await listTemplates()).filter((t) => templateOf(t.slug)).map((t) => `- [${plain(t.name)}](/templates/${t.slug}): ${[...shape(t, lang), ats(t, lang)].filter(Boolean).join(", ")}`);
  return `# ${w.title}\n\n${w.lead}\n\n${rows.join("\n").replace(/: $/gm, "")}\n`;
}

export async function templateMarkdown(slug: string, lang: Lang) {
  const t = await findTemplate(slug);
  if (!t) return null;
  const w = panel[lang];
  const fills = !!templateOf(slug);
  const facts = [...shape(t, lang), ats(t, lang), t.source, t.author && `${w.author}: ${plain(t.author)}`, t.license && `${w.license}: ${plain(t.license)}`].filter(Boolean);
  return [
    `# ${plain(t.name)}`,
    facts.map((f) => `- ${f}`).join("\n"),
    ...(fills ? [] : [w.imported]),
    ...(t.abstract ? [`## ${w.abstract}`, plain(t.abstract)] : []),
    ...(t.pdf_url ? [`[${fills ? w.sample : w.pdf}](${t.pdf_url})`] : []),
  ].filter(Boolean).join("\n\n") + "\n";
}
