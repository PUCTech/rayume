import Link from "next/link";
import type { Metadata } from "next";
import { Toc } from "../resources/toc";
import { getLang } from "../server-lang";
import { share } from "../share";
import { Chevron, Markdown } from "./markdown";
import { doc, href, slugs } from "./pages";

export async function docMeta(slug: string): Promise<Metadata> {
  const lang = await getLang();
  const d = doc(slug, lang);
  return share(slug ? `${d.title} · Rayume docs` : d.title, d.description, undefined, lang);
}

// the docs' reading column: serif headings, 16px body at a 68ch measure, quiet inline code, links in accent text
const prose = [
  "prose prose-rayume max-w-[68ch] text-[16px] leading-[1.7]",
  "prose-headings:font-heading prose-headings:font-normal prose-headings:text-ink",
  "prose-h2:mb-3 prose-h2:mt-14 prose-h2:text-[26px] prose-h2:leading-tight prose-h2:tracking-[-0.015em]",
  "prose-h3:mb-2 prose-h3:mt-9 prose-h3:font-sans prose-h3:text-[17px] prose-h3:font-medium",
  "prose-p:my-4 prose-ul:my-4 prose-li:my-1.5 prose-strong:font-medium prose-strong:text-ink [&>*:first-child]:mt-0",
  "prose-a:font-normal prose-a:underline prose-a:decoration-accent-text/30 prose-a:underline-offset-4 hover:prose-a:decoration-accent-text",
  "prose-code:rounded-md prose-code:bg-ink/[0.06] prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[0.86em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none",
].join(" ");

// One docs page: its title and lede, the Markdown, the previous and next pages, and "On this page" from xl
export async function DocPage({ slug }: { slug: string }) {
  const lang = await getLang();
  const d = doc(slug, lang);
  const i = slugs.indexOf(slug);
  const [prev, next] = [slugs[i - 1], slugs[i + 1]].map((s) => (s === undefined ? null : { href: href(s), title: doc(s, lang).title }));
  // the first paragraph is the lede, set larger under the title
  const [lede, rest = ""] = d.body.split(/\n\n([\s\S]*)/);
  return (
    <div className="grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_11rem] xl:gap-14">
      <article className="min-w-0 transition duration-500 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none">
        <h1 className="max-w-[18ch] font-heading text-[clamp(2.4rem,4.4vw,3.25rem)] leading-[1.04] tracking-[-0.025em]">{d.title}</h1>
        <div className="prose prose-rayume mt-5 max-w-[56ch] text-[18px] leading-[1.6] prose-p:my-0 prose-p:text-ink/70 prose-a:text-accent-text prose-a:underline-offset-4">
          <Markdown body={lede} lang={lang} />
        </div>
        <div className={`mt-12 ${prose}`}>
          <Markdown body={rest} lang={lang} />
        </div>
        {/* the way on: two quiet links on a hairline, not two more cards */}
        <nav aria-label={lang === "en" ? "More docs" : "Mais documentação"} className="mt-20 grid max-w-[68ch] grid-cols-2 gap-6 border-t border-ink/10 pt-6">
          {prev && (
            <Link href={prev.href} className="group -m-2 rounded-xl p-2 transition duration-200 hover:bg-ink/[0.03] active:scale-[0.99]">
              <span className="flex items-center gap-1 text-[13px] text-ink/70">
                <Chevron back className="size-3.5 transition group-hover:-translate-x-0.5" />
                {lang === "en" ? "Previous" : "Anterior"}
              </span>
              <span className="mt-1 block text-[15px] font-medium leading-snug text-ink">{prev.title}</span>
            </Link>
          )}
          {next && (
            <Link href={next.href} className="group col-start-2 -m-2 rounded-xl p-2 text-right transition duration-200 hover:bg-ink/[0.03] active:scale-[0.99]">
              <span className="flex items-center justify-end gap-1 text-[13px] text-ink/70">
                {lang === "en" ? "Next" : "Próxima"}
                <Chevron className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
              <span className="mt-1 block text-[15px] font-medium leading-snug text-ink">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      <div className="pt-2 max-xl:hidden">{d.headings.length > 1 && <Toc items={d.headings} />}</div>
    </div>
  );
}
