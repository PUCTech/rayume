import type { Metadata } from "next";
import { share } from "../../share";
import Link from "next/link";
import { TemplateDetail } from "../detail";
import { Similar } from "../similar";
import { getTemplate } from "../api";
import { copy, } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { label } from "../labels";

const text = copy({
  en: {
    title: (name: string) => `${name}${/template/i.test(name) ? (/latex/i.test(name) ? "" : " in LaTeX") : ", a LaTeX resume template"} · Rayume`,
    description: (name: string, layout: string | null, by: string | null) =>
      `${name}, ${layout ? `a ${layout.toLowerCase()} ` : "a "}LaTeX resume template${by ? ` by ${by}` : ""}, shown filled in with a real resume. Make yours with Rayume.`,
    alt: (name: string) => `The ${name} resume template, filled in with a real resume, on Rayume`,
    all: "All templates",
  },
  "pt-BR": {
    title: (name: string) => `${name}, modelo de currículo em LaTeX · Rayume`,
    description: (name: string, layout: string | null, by: string | null) =>
      `${name}, um modelo de currículo em LaTeX${layout ? ` de ${layout.toLowerCase()}` : ""}${by ? ` por ${by}` : ""}, preenchido com um currículo de verdade. Faça o seu com o Rayume.`,
    alt: (name: string) => `O modelo de currículo ${name}, preenchido com um currículo de verdade, no Rayume`,
    all: "Todos os modelos",
  },
});

// metadata reads the slug, which only exists at request time, so this page blocks (its fetch is cached for minutes)
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/templates/[id]">): Promise<Metadata> {
  const t = await getTemplate((await params).id);
  const lang = await getLang();
  const w = text[lang];
  // a sentence for whoever the link is sent to; the page itself shows the template's own abstract
  const by = t.source === "Rayume" ? null : t.author;
  return share(w.title(t.name), w.description(t.name, t.layout && label(lang, t.layout), by), {
    // its own banner (opengraph-image.tsx here, the "card" its generateImageMetadata names)
    og: `/templates/${t.slug}/opengraph-image/card`,
    x: `/templates/${t.slug}/twitter-image/card`,
    alt: w.alt(t.name),
  }, lang);
}

export default async function TemplatePage({ params }: PageProps<"/[lang]/templates/[id]">) {
  const lang = await getLang();
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Link href={"/templates"} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[14px] font-medium text-ink/70 transition hover:text-ink">
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15 7 10l5-5" />
        </svg>
        {text[lang].all}
      </Link>
      <div className="mt-4 overflow-hidden rounded-2xl bg-paper shadow-float lg:h-[calc(100vh-10rem)]">
        <TemplateDetail params={params} />
      </div>
      <Similar params={params} lang={lang} />
    </div>
  );
}
