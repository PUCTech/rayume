import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Lang } from "@/lib/i18n";
import { Code, CopyButton } from "./code";
import { anchor, mcp } from "./pages";

// a server-safe chevron (the icon set needs the client); points right, or left with `back`
export const Chevron = ({ back = false, className = "" }: { back?: boolean; className?: string }) => (
  <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={back ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);

const text = (node: React.ReactNode): string =>
  typeof node === "string" || typeof node === "number" ? String(node) : Array.isArray(node) ? node.map(text).join("") : node && typeof node === "object" && "props" in node ? text((node.props as { children?: React.ReactNode }).children) : "";

const go = (href: string, children: React.ReactNode, className?: string) =>
  href.startsWith("/") && !/\.\w+$/.test(href) ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );

// A docs page's Markdown on the site's prose: headings carry the anchors "On this page" uses (with a # on hover),
// links to the site go through next/link, numbered lists are steps, tables are hairline rows, a quote is a callout
// on a faint tint, and fenced code is a light block with Copy. Raw HTML isn't rendered.
const components: Components = {
  h2: ({ children }) => {
    const id = anchor(text(children));
    return (
      <h2 id={id} className="group scroll-mt-28">
        <a href={`#${id}`} className="font-normal text-inherit !no-underline">
          {children}
          <span aria-hidden className="ml-2 text-ink/30 opacity-0 transition group-hover:opacity-100">
            #
          </span>
        </a>
      </h2>
    );
  },
  h3: ({ children }) => (
    <h3 id={anchor(text(children))} className="scroll-mt-28">
      {children}
    </h3>
  ),
  a: ({ href = "", children }) => go(href, children),
  // a picture of the product: x.webp, and x-dark.webp for the dark theme (only the one shown is downloaded)
  img: ({ src = "", alt }) => (
    <span className="not-prose my-6 block overflow-hidden rounded-2xl shadow-card">
      {["", "-dark"].map((dark) => (
        // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
        <img key={dark} src={String(src).replace(/\.webp$/, `${dark}.webp`)} alt={alt} width={1600} height={1000} loading="lazy" className={`h-auto w-full ${dark ? "hidden in-data-[theme=dark]:block" : "in-data-[theme=dark]:hidden"}`} />
      ))}
    </span>
  ),
  blockquote: ({ children }) => <aside className="not-prose my-6 rounded-xl bg-wash px-4 py-3 text-[15px] leading-relaxed text-ink/80 [&_p]:my-1">{children}</aside>,
  pre: ({ children }) => <Code code={text(children).replace(/\n$/, "")} />,
  // steps: the number in a small tinted circle, the text hanging beside it
  ol: ({ children }) => (
    <ol className="list-none space-y-2.5 pl-0 [counter-reset:step] [&>li]:relative [&>li]:my-0 [&>li]:pl-9 [&>li]:[counter-increment:step] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.22em] [&>li]:before:grid [&>li]:before:size-[22px] [&>li]:before:place-items-center [&>li]:before:rounded-full [&>li]:before:bg-tint [&>li]:before:text-[12px] [&>li]:before:font-medium [&>li]:before:text-accent-text [&>li]:before:content-[counter(step)]">
      {children}
    </ol>
  ),
  table: ({ children }) => (
    // hairline rows on the paper, no box; cells wrap rather than scroll the page sideways
    <div className="not-prose my-6">
      <table className="w-full table-fixed text-left text-[14px] leading-relaxed text-ink/80 [&_code]:rounded [&_code]:bg-ink/[0.05] [&_code]:px-1 [&_code]:text-[0.9em] [&_strong]:font-medium [&_strong]:text-ink [&_td]:break-words [&_td]:border-t [&_td]:border-ink/10 [&_td]:py-3 [&_td]:pr-4 [&_td]:align-top [&_td:first-child]:font-medium [&_td:first-child]:text-ink [&_td:last-child]:pr-0 [&_th:first-child]:w-[40%] [&_th]:pb-2.5 [&_th]:pr-4 [&_th]:text-[13px] [&_th]:font-normal [&_th]:text-ink/70">
        {children}
      </table>
    </div>
  ),
};

// "- [Title](/docs/x): what it's for" lines, a whole list of them, become the paths through the docs, ranked: the
// first is the main path, set apart on a wash with the MCP address to copy; the rest are quiet rows under it.
const CARDS = /((?:^- \[[^\]]+\]\([^)]+\): .+(?:\n|$))+)/m;
const card = /^- \[([^\]]+)\]\(([^)]+)\): (.+)$/;
const sentence = (s: string) => `${s[0].toUpperCase()}${s.slice(1).replace(/\.$/, "")}.`;

function Paths({ block, lang }: { block: string; lang: Lang }) {
  const [[, title, href, about], ...rest] = block
    .trim()
    .split("\n")
    .map((l) => l.match(card)!);
  return (
    <div className="not-prose my-8">
      <div className="rounded-2xl bg-tint p-5 sm:p-6">
        {go(
          href,
          <>
            <span className="flex items-center gap-2 font-heading text-[24px] leading-tight tracking-[-0.01em] text-ink">
              {title}
              <Chevron className="size-4 shrink-0 text-ink/50 transition group-hover:translate-x-0.5 group-hover:text-ink" />
            </span>
            <span className="mt-1.5 block max-w-[46ch] text-[15px] leading-relaxed text-ink/70">{sentence(about)}</span>
          </>,
          "group block rounded-lg",
        )}
        <div className="mt-5 flex min-h-11 items-center gap-2 rounded-full bg-surface py-1 pl-4 pr-1 shadow-card">
          <span className="shrink-0 text-[13px] text-ink/70 max-sm:sr-only">{lang === "en" ? "MCP address" : "Endereço MCP"}</span>
          <code className="min-w-0 flex-1 truncate font-mono text-[13px]">{mcp}</code>
          <CopyButton value={mcp} />
        </div>
      </div>
      <ul className="mt-3 divide-y divide-ink/10">
        {rest.map(([, title, href, about]) => (
          <li key={href}>
            {go(
              href,
              <>
                <span className="min-w-0">
                  <span className="block text-[16px] font-medium leading-snug text-ink">{title}</span>
                  <span className="mt-1 block max-w-[60ch] text-[14px] leading-relaxed text-ink/70">{sentence(about)}</span>
                </span>
                <Chevron className="size-4 shrink-0 text-ink/40 transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </>,
              "group flex items-center justify-between gap-4 rounded-lg py-4",
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Markdown({ body, lang }: { body: string; lang: Lang }) {
  return body.split(CARDS).map((part, i) =>
    i % 2 ? (
      <Paths key={i} block={part} lang={lang} />
    ) : (
      <ReactMarkdown key={i} remarkPlugins={[remarkGfm]} components={components}>
        {part}
      </ReactMarkdown>
    ),
  );
}
