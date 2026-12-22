"use client";

import { useState } from "react";
import Image from "next/image";
import { Section, SectionHead, ButtonLink, Reveal } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { templates as all } from "../../templates/data";
import { Place, Plush } from "../sewn";

const text = copy({
  en: {
    title: "Then pick a look, with your resume already in it.",
    lead: "All six previews show your own data, so you choose by how your page reads, not by someone else's lorem ipsum.",
    pick: "Templates",
    alt: (name: string) => `Lucas Mendes's resume in the ${name} template`,
    layout: { "One column": "One column", "Two column": "Two columns" } as Record<string, string>,
    color: { "Black & white": "black and white", Color: "in color" } as Record<string, string>,
    see: "See the templates",
  },
  "pt-BR": {
    title: "Depois, escolha o visual, já com o seu currículo.",
    lead: "As seis prévias mostram os seus dados, então você escolhe pelo jeito que a sua página fica, não pelo lorem ipsum de outra pessoa.",
    pick: "Modelos",
    alt: (name: string) => `O currículo de Lucas Mendes no modelo ${name}`,
    layout: { "One column": "Uma coluna", "Two column": "Duas colunas" } as Record<string, string>,
    color: { "Black & white": "preto e branco", Color: "colorido" } as Record<string, string>,
    see: "Ver os modelos",
  },
});

// the landing shows the first six; the gallery has the rest
const templates = all.slice(0, 6);

// the hills behind each template
const backs: Record<string, string> = {
  classic: "var(--color-accent)",
  jake: "var(--color-success)",
  awesome: "var(--color-error)",
  altacv: "var(--color-warning)",
  moderncv: "var(--color-ink)",
  modern: "var(--color-accent-deep)",
};

// The templates beat: Lucas's data typeset in each of the six (public/resumes/*.png). One large page, and a
// filmstrip of the six that switches it on hover, focus or tap. All six pages stay mounted and crossfade, so a
// switch never waits on a download.
export function Templates() {
  const t = text[useLang()];
  const [on, setOn] = useState(2);
  const current = templates[on];

  return (
    <Section labelledBy="templates-h">
      <SectionHead id="templates-h" title={t.title} lead={t.lead} titleWidth="max-w-[22ch]" />

      <Reveal className="mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-12 lg:gap-8">
        {/* the large page, cut by the bottom of its well like a viewer */}
        <div className="relative isolate h-[340px] overflow-hidden rounded-[32px] bg-tint px-6 pt-6 sm:h-[520px] sm:px-12 sm:pt-10 lg:col-span-8 lg:h-[600px] lg:px-16 lg:pt-12">
          <Place hills={backs[current.file]} sky="#ffe6bd" />
          <Plush who="luna" className="absolute -bottom-3 -right-1 z-10 w-28 sm:w-44" />
          {/* the rest of the pile, fanned out behind it */}
          <div aria-hidden className="absolute inset-x-6 top-6 mx-auto aspect-[1000/1295] max-w-[560px] origin-bottom rotate-[3.5deg] rounded-[24px] bg-white/80 shadow-card sm:inset-x-12 sm:top-10 lg:top-12" />
          <div aria-hidden className="absolute inset-x-6 top-6 mx-auto aspect-[1000/1295] max-w-[560px] origin-bottom -rotate-[3deg] rounded-[24px] bg-white/80 shadow-card sm:inset-x-12 sm:top-10 lg:top-12" />
          <div className="relative mx-auto aspect-[1000/1295] w-full max-w-[560px] overflow-hidden rounded-[24px] bg-white shadow-float">
            {templates.map((tp, i) => (
              <Image
                key={tp.file}
                src={`/resumes/${tp.file}.png`}
                alt={i === on ? t.alt(tp.name) : ""}
                aria-hidden={i !== on}
                fill
                sizes="(min-width: 1024px) 560px, 90vw"
                className={`object-cover transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${i === on ? "scale-100 opacity-100" : "scale-[1.01] opacity-0"}`}
              />
            ))}
          </div>
        </div>

        {/* the picker */}
        <div className="flex flex-col lg:col-span-4">
          <p aria-live="polite" className="text-[15px]">
            <span className="font-medium">{current.name}</span>
            <span className="text-ink/70">
              {" · "}
              {t.layout[current.layout]}, {t.color[current.color]}
            </span>
          </p>
          <ul aria-label={t.pick} className="mt-4 grid grid-cols-3 gap-3 lg:grid-cols-2 lg:gap-x-4 lg:gap-y-3">
            {templates.map((tp, i) => (
              <li key={tp.file}>
                <button
                  type="button"
                  aria-pressed={i === on}
                  onClick={() => setOn(i)}
                  onMouseEnter={() => setOn(i)}
                  onFocus={() => setOn(i)}
                  className="group block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  <span
                    className={`relative block aspect-[1000/900] overflow-hidden lg:aspect-[1000/820] rounded-2xl bg-white transition duration-200 ease-out group-hover:-translate-y-px group-active:scale-[0.98] ${
                      i === on ? "shadow-card ring-2 ring-accent-deep" : "opacity-80 shadow-card group-hover:opacity-100"
                    }`}
                  >
                    <Image src={`/resumes/${tp.file}.png`} alt="" fill sizes="200px" className="object-cover object-top" />
                  </span>
                  <span className={`mt-2 block truncate text-[13px] ${i === on ? "font-medium text-ink" : "text-ink/70"}`}>{tp.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-8 lg:mt-auto lg:pt-6">
            <ButtonLink href="/templates" variant="secondary">
              {t.see}
            </ButtonLink>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
