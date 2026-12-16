import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import type { Metadata } from "next";
import { Toc } from "../resources/toc";
import { getLang } from "../server-lang";
import { share } from "../share";
import { Markdown } from "./markdown";
import { doc, href, slugs } from "./pages";

const serif = GeistSerifRegular.className;

export async function docMeta(slug: string): Promise<Metadata> {
  const lang = await getLang();
  const d = doc(slug, lang);
  return share(slug ? `${d.title} · Rayume docs` : d.title, d.description, undefined, lang);
}

// One docs page: its title, the Markdown, the previous and next pages, and "On this page" from xl
export async function DocPage({ slug }: { slug: string }) {
  const lang = await getLang();
  const d = doc(slug, lang);
  const i = slugs.indexOf(slug);
  const [prev, next] = [slugs[i - 1], slugs[i + 1]].map((s) => (s === undefined ? null : { href: href(s), title: doc(s, lang).title }));
  return (
    <div className="grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,1fr)_13rem]">
      <article className="min-w-0 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none">
        <h1 className={`${serif} text-[clamp(2.4rem,4.6vw,3.4rem)] leading-[1.05] tracking-[-0.03em]`}>{d.title}</h1>
        <div className="prose prose-rayume mt-6 max-w-none prose-h2:mt-14 prose-h2:text-[1.6rem] prose-h2:font-normal prose-headings:tracking-[-0.01em] prose-p:text-[16px] prose-li:text-[16px]">
          <Markdown body={d.body} />
        </div>
        <nav className="mt-16 grid grid-cols-1 gap-3 border-t border-ink/10 pt-8 sm:grid-cols-2">
          {prev && (
            <Link href={prev.href} className="rounded-2xl px-4 py-3 transition hover:bg-ink/5">
              <span className="block text-[13px] text-ink/65">{lang === "en" ? "Previous" : "Anterior"}</span>
              <span className="font-medium">{prev.title}</span>
            </Link>
          )}
          {next && (
            <Link href={next.href} className="rounded-2xl px-4 py-3 text-right transition hover:bg-ink/5 sm:col-start-2">
              <span className="block text-[13px] text-ink/65">{lang === "en" ? "Next" : "Próxima"}</span>
              <span className="font-medium">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
      <div className="max-xl:hidden">
        <Toc items={d.headings} />
      </div>
    </div>
  );
}
