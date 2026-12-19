import Link from "next/link";
import { buttonClass } from "@/components/site";
import type { Template } from "./api";
import { usable } from "./data";
import { Viewer } from "./viewer";
import { label } from "./labels";
import { copy, type Lang } from "@/lib/i18n";

const text = copy({
  en: { author: "Author", license: "License", ats: "ATS-friendly", twoColumns: "Two columns can confuse ATS", like: "What it's like", use: "Use this template", imported: "Imported from Overleaf. Rayume can\u2019t fill it with your resume yet.", download: "Download PDF", abstract: "Abstract", ready: "Rayume fills this one in with your resume, and you can switch any time." },
  "pt-BR": { author: "Autor", license: "Licença", ats: "Bom para ATS", twoColumns: "Duas colunas podem confundir o ATS", like: "Como ele é", use: "Usar este modelo", imported: "Importado do Overleaf. O Rayume ainda não consegue preenchê-lo com o seu currículo.", download: "Baixar PDF", abstract: "Resumo", ready: "O Rayume preenche este com o seu currículo, e você troca quando quiser." },
});


// a template's PDF/code viewer and its details, led by the one thing to do here: use it; the full page and
// the grid's drawer both render it. An imported template shows its sample PDF (or only its source, without
// one) and can't be used until it's adapted to the shared body.
export function Detail({ t, tex, lang }: { t: Template; tex: string; lang: Lang }) {
  const w = text[lang];
  const usableHere = usable.has(t.slug);
  const facts = [
    [w.author, t.author],
    [w.license, t.license],
  ].filter(([, v]) => v);
  const subtitle = [t.layout && label(lang, t.layout), t.source].filter(Boolean).join(" · ");
  // the shape is curated by hand; an uncurated template (layout null) has no claims to show
  // ATS-friendly is the one positive claim, so it wears mint; the rest are plain facts
  const chips: [string, string][] = t.layout
    ? [
        [t.ats ? w.ats : w.twoColumns, t.ats ? "bg-mint text-success-text" : "bg-ink/[0.05] text-ink/80"],
        ...[t.color, t.density].filter((v): v is string => Boolean(v)).map((v): [string, string] => [label(lang, v), "bg-ink/[0.05] text-ink/80"]),
      ]
    : [];

  return (
    <div className="flex flex-col lg:h-full lg:flex-row">
      <Viewer file={t.slug} name={t.name} tex={tex} src={t.pdf_url ?? undefined} rendered={!!t.pdf_url} />
      <aside className="shrink-0 border-t border-ink/10 bg-surface p-6 lg:w-[22rem] lg:overflow-y-auto lg:border-l lg:border-t-0 lg:p-8 lg:pt-10">
        <h1 id="tpl-title" className="font-heading max-w-[16ch] text-[30px] leading-[1.1] tracking-[-0.015em] lg:pr-10 sm:text-[34px]">
          {t.name}
        </h1>
        {subtitle && <p className="mt-2 text-[14px] text-ink/70">{subtitle}</p>}
        {chips.length > 0 && (
          <ul aria-label={w.like} className="mt-4 flex flex-wrap gap-1.5">
            {chips.map(([f, tone]) => (
              <li key={f} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] ${tone}`}>
                {tone.includes("mint") && (
                  <svg aria-hidden viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 10.5 3.2 3L15 7" />
                  </svg>
                )}
                {f}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex flex-col gap-2.5">
          {usableHere ? (
            <>
            <p className="mb-1.5 text-[14px] leading-relaxed text-ink/70">{w.ready}</p>
            <Link
              href={`/signup?template=${t.slug}`}
              className={buttonClass({ size: "lg" })}
            >
              {w.use}
            </Link>
            </>
          ) : (
            <p className="rounded-xl bg-ink/[0.04] p-4 text-[14px] leading-relaxed text-ink/75">{w.imported}</p>
          )}
          {t.pdf_url && (
            <a href={t.pdf_url} download={`${t.slug}.pdf`} className={buttonClass({ variant: "secondary", size: "lg" })}>
              {w.download}
            </a>
          )}
        </div>
        {facts.length > 0 && (
          <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10 text-[14px]">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="shrink-0 text-ink/70">{k}</dt>
                <dd className="min-w-0 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {t.abstract && (
          <>
            <h2 className="mt-8 text-[14px] font-medium">{w.abstract}</h2>
            <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-ink/70">{t.abstract}</p>
          </>
        )}
      </aside>
    </div>
  );
}
