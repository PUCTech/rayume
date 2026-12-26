import { Children, Fragment, isValidElement, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import type { Article } from "./content";
import { Checklist, Cite, DoDont, Example, Note, Steps, Takeaways, labels } from "./parts";
import { words } from "./words";

// A guide or a post as Markdown, for AI tools (app/md). It reads the same JSX the page renders. An element it doesn't
// know stops the build, so a new part in parts.tsx needs its case here.
type Props = Record<string, unknown> & { children?: ReactNode };
type Item = { title?: ReactNode; label?: ReactNode; detail?: ReactNode };

// an item's later lines line up with its text; a checkbox is part of the text, and four spaces past it would be code
const list = (items: string[], mark: (i: number) => string = () => "- ") =>
  items.map((it, i) => mark(i) + it.trim().replace(/\n+/g, (n) => n + " ".repeat(mark(i).indexOf(" ") + 1))).join("\n");
const numbered = (i: number) => `${i + 1}. `;
const quote = (s: string) => s.trim().replace(/^/gm, "> ").replace(/^> $/gm, ">");
const block = (s: string) => `\n\n${s.trim()}\n\n`;

function write(node: ReactNode, lang: Lang): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((n) => write(n, lang)).join("");
  if (!isValidElement<Props>(node)) return "";
  const { type, props: p } = node;
  const md = (n: unknown) => write(n as ReactNode, lang);
  const line = (n: unknown) => md(n).trim().replace(/\s+/g, " ");
  const kids = () => Children.toArray(p.children).filter((c) => isValidElement<Props>(c)).map((c) => (c.props as Props).children);
  const t = labels[lang];
  const steps = (items: Item[], mark?: (i: number) => string) =>
    list(items.map((it) => `**${line(it.title ?? it.label)}**${it.detail ? `\n\n${md(it.detail).trim()}` : ""}`), mark);

  switch (type) {
    case Fragment: return md(p.children);
    case "p": return block(md(p.children));
    case "h3": return block(`### ${line(p.children)}`);
    case "strong": return `**${md(p.children)}**`;
    case "em": return `*${md(p.children)}*`;
    case "code": return `\`${md(p.children)}\``;
    case "blockquote": return block(quote(md(p.children)));
    case "ul": return block(list(kids().map(md)));
    case "ol": return block(list(kids().map(md), numbered));
    case "table": return block(md(p.children));
    case "thead": return `${md(p.children)}|${" --- |".repeat(Children.count((kids()[0])))}\n`;
    case "tbody": return md(p.children);
    case "tr": return `| ${kids().map((c) => line(c).replaceAll("|", "\\|")).join(" | ")} |\n`;
    case Cite: return ` [${p.n}]`;
    case Example:
      return block(quote([`**${line(p.beforeLabel ?? t.before)}:** ${md(p.before).trim()}`, `**${line(p.afterLabel ?? t.after)}:** ${md(p.after).trim()}`, p.note ? md(p.note).trim() : ""].filter(Boolean).join("\n\n")));
    case Note: return block(quote(`**${line(p.title ?? (p.kind === "warning" ? t.warning : t.tip))}:** ${md(p.children).trim()}`));
    case Takeaways: return block(`**${line(p.title ?? t.short)}**\n\n${list((p.items as ReactNode[]).map(md))}`);
    case Steps: return block(steps(p.items as Item[], numbered));
    case Checklist: return block(steps(p.items as Item[], () => "- [ ] "));
    case DoDont: return block(`**${t.do}**\n\n${list((p.do as ReactNode[]).map(md))}\n\n**${t.dont}**\n\n${list((p.dont as ReactNode[]).map(md))}`);
  }
  // next/link, whose type is only a reference on the server, and plain links
  if (typeof p.href === "string") return `[${md(p.children)}](${p.href})`;
  throw new Error(`resources/markdown.ts doesn't know <${typeof type === "string" ? type : type.name}>`);
}

export function articleMarkdown(a: Article, lang: Lang) {
  const w = words[lang];
  return [
    `# ${a.title}`,
    a.description,
    `${w.by(a.author)}. ${w.updated} ${a.updated}.`,
    ...a.sections.map((s) => `## ${s.title}\n\n${write(s.body, lang)}`),
    ...(a.sources?.length ? [`## ${w.sources}\n\n${list(a.sources.map((s) => `[${s.title}](${s.url}), ${s.publisher}`), numbered)}`] : []),
  ].join("\n\n").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n") + "\n";
}
