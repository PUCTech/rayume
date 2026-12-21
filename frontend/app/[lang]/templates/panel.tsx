"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CaretRight } from "@/components/icons";
import { buttonClass } from "@/components/site";
import type { Template } from "./api";
import { closest, usable } from "./data";
import { UseTemplate } from "./use";
import { Viewer } from "./viewer";
import { label } from "./labels";
import { copy, type Lang } from "@/lib/i18n";

const text = copy({
  en: { author: "Author", license: "License", ats: "ATS-friendly", twoColumns: "Two columns can confuse ATS", like: "What it's like", imported: "Rayume can\u2019t fill this one in yet. Here is its main LaTeX file to edit yourself; some also need a class file from the original project.", tex: "Download LaTeX", pdf: "Download PDF", sample: "Download sample", close: "Closest one Rayume fills in", abstract: "About it" },
  "pt-BR": { author: "Autor", license: "Licença", ats: "Bom para ATS", twoColumns: "Duas colunas podem confundir o ATS", like: "Como ele é", imported: "O Rayume ainda não preenche este. Aqui está o arquivo LaTeX principal para você editar; alguns também precisam de uma classe do projeto original.", tex: "Baixar LaTeX", pdf: "Baixar PDF", sample: "Baixar exemplo", close: "O mais parecido que o Rayume preenche", abstract: "Sobre ele" },
});

// A template: its name and what to do with it, its PDF or code, and its details. The full page and the grid's
// drawer both render it. On phones the action comes before the page; from lg it's the column beside it. An
// imported template can't be filled until it's rewritten for the shared body: it offers its LaTeX, and the closest
// one that can (onOpen shows that one in the drawer; without it, it's a link).
export function Detail({ t, tex, lang, onOpen }: { t: Template; tex: string; lang: Lang; onOpen?: (slug: string) => void }) {
  const w = text[lang];
  const fills = usable.has(t.slug);
  const near = closest(t);
  // the PDF with your own resume in it, instead of the sample
  const [mine, setMine] = useState<string>();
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
    <div className="flex flex-col bg-surface lg:h-full lg:flex-row">
      {/* below lg this box is gone (contents), so the viewer can sit between its two halves */}
      <aside className="contents lg:block lg:w-[23rem] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-ink/10">
        <div className="order-1 p-5 sm:p-8 lg:pt-10 lg:in-[[role=dialog]]:pt-20">
          <h1 id="tpl-title" className="font-heading max-w-[22ch] text-[30px] leading-[1.1] tracking-[-0.015em] sm:text-[34px]">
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
          <div className="mt-6 lg:mt-7">
            {fills ? (
              <UseTemplate slug={t.slug} name={t.name} tex={tex} onPreview={setMine} />
            ) : (
              <>
                <p className="text-[14px] leading-relaxed text-ink/75">{w.imported}</p>
                <a
                  href={tex ? `data:text/plain;charset=utf-8,${encodeURIComponent(tex)}` : undefined}
                  aria-disabled={!tex}
                  download={`${t.slug}.tex`}
                  className={buttonClass({ size: "lg", className: "mt-4 w-full aria-disabled:opacity-50" })}
                >
                  {w.tex}
                </a>
                <h2 className="mt-7 text-[14px] font-medium">{w.close}</h2>
                <Link
                  href={`/templates/${near.file}`}
                  onClick={(e) => {
                    if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    onOpen(near.file);
                  }}
                  className="group mt-2.5 flex items-center gap-4 rounded-2xl bg-surface p-3 shadow-card transition duration-200 hover:-translate-y-px hover:shadow-float motion-reduce:hover:translate-y-0"
                >
                  <span className="relative block h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-white shadow-card">
                    <Image src={`/resumes/${near.file}.png`} alt="" fill sizes="64px" className="object-cover object-top" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{near.name}</span>
                    <span className="mt-0.5 block text-[13px] text-ink/70">
                      {label(lang, near.layout)}, {label(lang, near.color).toLowerCase()}
                    </span>
                  </span>
                  <CaretRight aria-hidden className="size-4 shrink-0 text-ink/40 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="order-3 border-t border-ink/10 p-5 sm:p-8 lg:border-t-0 lg:pt-0">
          {t.abstract && (
            <>
              <h2 className="text-[14px] font-medium">{w.abstract}</h2>
              <p className="mt-2 max-w-prose text-[14px] leading-relaxed text-ink/70">{t.abstract}</p>
            </>
          )}
          {facts.length > 0 && (
            <dl className="mt-6 divide-y divide-ink/10 border-y border-ink/10 text-[14px]">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="shrink-0 text-ink/70">{k}</dt>
                  <dd className="min-w-0 text-right">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {t.pdf_url && (
            <a href={t.pdf_url} download={`${t.slug}.pdf`} className="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-accent-text underline-offset-4 hover:underline">
              {fills ? w.sample : w.pdf}
            </a>
          )}
        </div>
      </aside>
      <div className="order-2 flex min-w-0 border-t border-ink/10 lg:order-first lg:min-h-0 lg:flex-1 lg:border-t-0">
        <Viewer file={t.slug} name={t.name} tex={tex} src={mine ?? t.pdf_url ?? undefined} rendered={!!t.pdf_url} poster={t.preview_url ?? undefined} />
      </div>
    </div>
  );
}
