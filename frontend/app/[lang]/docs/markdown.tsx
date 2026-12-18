import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Code } from "./code";
import { anchor } from "./pages";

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
// links to the site go through next/link, numbered lists are steps, tables are cards, and fenced code is a block
// with Copy. Raw HTML isn't rendered.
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
  pre: ({ children }) => <Code code={text(children).replace(/\n$/, "")} />,
  // steps: the number in a quiet circle, the text hanging beside it
  ol: ({ children }) => (
    <ol className="list-none space-y-3 pl-0 [counter-reset:step] [&>li]:relative [&>li]:my-0 [&>li]:pl-10 [&>li]:[counter-increment:step] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.2em] [&>li]:before:grid [&>li]:before:size-6 [&>li]:before:place-items-center [&>li]:before:rounded-full [&>li]:before:bg-ink/[0.06] [&>li]:before:text-[13px] [&>li]:before:font-medium [&>li]:before:text-ink [&>li]:before:content-[counter(step)]">
      {children}
    </ol>
  ),
  table: ({ children }) => (
    // a card; cells wrap rather than scroll the page sideways
    <div className="not-prose my-7 overflow-hidden rounded-2xl bg-surface shadow-card">
      <table className="w-full table-fixed text-left text-[14px] leading-relaxed [&_code]:rounded [&_code]:bg-ink/[0.06] [&_code]:px-1 [&_code]:text-[0.9em] [&_strong]:font-medium [&_td]:break-words [&_td]:border-t [&_td]:border-ink/10 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td:first-child]:font-medium [&_th]:bg-ink/[0.03] [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-[13px] [&_th]:font-medium [&_th]:text-ink/70">
        {children}
      </table>
    </div>
  ),
};

// "- [Title](/docs/x): what it's for" lines, a whole list of them, become a row of link cards
const CARDS = /((?:^- \[[^\]]+\]\([^)]+\): .+(?:\n|$))+)/m;
const card = /^- \[([^\]]+)\]\(([^)]+)\): (.+)$/;

function Cards({ block }: { block: string }) {
  return (
    <ul className="not-prose my-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {block
        .trim()
        .split("\n")
        .map((l) => l.match(card)!)
        .map(([, title, href, about]) => (
          <li key={href} className="first:sm:col-span-2">
            {go(
              href,
              <>
                <span className="flex items-center justify-between gap-3 font-heading text-[20px] leading-tight">
                  {title}
                  <Chevron className="size-4 shrink-0 text-ink/40 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                </span>
                <span className="mt-1.5 block max-w-[44ch] text-[14px] leading-relaxed text-ink/70">{about[0].toUpperCase() + about.slice(1).replace(/\.$/, "")}.</span>
              </>,
              "group block h-full rounded-2xl bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-px hover:shadow-float active:scale-[0.99]",
            )}
          </li>
        ))}
    </ul>
  );
}

export function Markdown({ body }: { body: string }) {
  return body.split(CARDS).map((part, i) =>
    i % 2 ? (
      <Cards key={i} block={part} />
    ) : (
      <ReactMarkdown key={i} remarkPlugins={[remarkGfm]} components={components}>
        {part}
      </ReactMarkdown>
    ),
  );
}
