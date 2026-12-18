import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Code } from "./code";
import { anchor } from "./pages";

const serif = GeistSerifRegular.className;

const text = (node: React.ReactNode): string =>
  typeof node === "string" || typeof node === "number" ? String(node) : Array.isArray(node) ? node.map(text).join("") : node && typeof node === "object" && "props" in node ? text((node.props as { children?: React.ReactNode }).children) : "";

// A docs page's Markdown on the site's prose (prose-rayume, as the guides): headings carry the anchors the contents
// list uses, links to the site go through next/link, and fenced code is a block with Copy. Raw HTML isn't rendered.
const components: Components = {
  h2: ({ children }) => {
    const id = anchor(text(children));
    return (
      <h2 id={id} className={`${serif} scroll-mt-28`}>
        <a href={`#${id}`} className="text-inherit no-underline">
          {children}
        </a>
      </h2>
    );
  },
  h3: ({ children }) => <h3 id={anchor(text(children))} className="scroll-mt-28">{children}</h3>,
  a: ({ href = "", children }) =>
    href.startsWith("/") && !/\.\w+$/.test(href) ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>,
  pre: ({ children }) => <Code code={text(children).replace(/\n$/, "")} />,
  table: ({ children }) => (
    // tables wrap their cells rather than scroll the page sideways
    <table className="w-full table-fixed text-[14px] [&_td]:break-words [&_td]:align-top">{children}</table>
  ),
};

export function Markdown({ body }: { body: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {body}
    </ReactMarkdown>
  );
}
