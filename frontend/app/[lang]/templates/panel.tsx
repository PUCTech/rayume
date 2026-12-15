import { GeistSerifRegular } from "geist/font/serif/regular";
import Link from "next/link";
import type { Template } from "./api";
import { usable } from "./data";
import { Viewer } from "./viewer";
import { label } from "./labels";
import { copy, localize, type Lang } from "@/lib/i18n";

const text = copy({
  en: { author: "Author", license: "License", ats: "ATS-friendly", twoColumns: "Two columns can confuse ATS", like: "What it's like", use: "Use this template", imported: "Imported from Overleaf. Rayume can\u2019t fill it with your resume yet.", download: "Download PDF", abstract: "Abstract" },
  "pt-BR": { author: "Autor", license: "Licença", ats: "Bom para ATS", twoColumns: "Duas colunas podem confundir o ATS", like: "Como ele é", use: "Usar este modelo", imported: "Importado do Overleaf. O Rayume ainda não consegue preenchê-lo com o seu currículo.", download: "Baixar PDF", abstract: "Resumo" },
});

const serif = GeistSerifRegular.className;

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
  const chips = t.layout
    ? [t.ats ? w.ats : w.twoColumns, t.color && label(lang, t.color), t.density && label(lang, t.density)].filter((v): v is string => Boolean(v))
    : [];

  return (
    <div className="flex flex-col lg:h-full lg:flex-row">
      <Viewer file={t.slug} name={t.name} tex={tex} src={t.pdf_url ?? undefined} rendered={!!t.pdf_url} />
      <aside className="shrink-0 border-t border-ink/10 p-6 lg:w-80 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:p-8">
        <h1 id="tpl-title" className={`${serif} text-3xl lg:pr-12 leading-tight tracking-[-0.02em]`}>
          {t.name}
        </h1>
        {subtitle && <p className="mt-2 text-sm text-ink/55">{subtitle}</p>}
        {chips.length > 0 && (
          <ul aria-label={w.like} className="mt-4 flex flex-wrap gap-1.5">
            {chips.map((f) => (
              <li key={f} className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink/70 ring-1 ring-ink/10">
                {f}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-col gap-2.5">
          {usableHere ? (
            <Link
              href={localize(lang, `/signup?template=${t.slug}`)}
              className="inline-flex items-center justify-center rounded-full bg-accent-deep px-5 py-3 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97]"
            >
              {w.use}
            </Link>
          ) : (
            <p className="text-sm text-ink/55">{w.imported}</p>
          )}
          {t.pdf_url && (
            <a href={t.pdf_url} download={`${t.slug}.pdf`} className="inline-flex items-center justify-center rounded-full px-5 py-3 text-[15px] font-medium text-ink/75 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25">
              {w.download}
            </a>
          )}
        </div>
        {facts.length > 0 && (
          <dl className="mt-8 space-y-4 text-sm">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/50">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {t.abstract && (
          <>
            <h2 className="mt-8 text-xs font-medium uppercase tracking-wide text-ink/50">{w.abstract}</h2>
            <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-ink/75">{t.abstract}</p>
          </>
        )}
      </aside>
    </div>
  );
}
