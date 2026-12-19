"use client";

import { useState } from "react";
import Image from "next/image";
import { Section, SectionHead, ButtonLink, Reveal } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { templates } from "../../templates/data";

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

// The templates beat: Lucas's data typeset in each of the six (public/resumes/*.png). One large page, and a
// filmstrip of the six that switches it on hover, focus or tap. All six pages stay mounted and crossfade, so a
// switch never waits on a download.
export function Templates() {
  const t = text[useLang()];
  const [on, setOn] = useState(0);
  const current = templates[on];

  return (
    <Section labelledBy="templates-h">
      <SectionHead id="templates-h" title={t.title} lead={t.lead} titleWidth="max-w-[22ch]" />

      <Reveal className="mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-12 lg:gap-8">
        {/* the large page, cut by the bottom of its well like a viewer */}
        <div className="relative h-[340px] overflow-hidden rounded-[20px] bg-mist/70 px-6 pt-6 sm:h-[520px] sm:px-12 sm:pt-10 lg:col-span-8 lg:h-[600px] lg:px-16 lg:pt-12">
          <div className="relative mx-auto aspect-[1000/1295] w-full max-w-[560px] bg-white shadow-float">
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
                  className="group block w-full rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  <span
                    className={`relative block aspect-[1000/900] overflow-hidden lg:aspect-[1000/820] rounded-lg bg-white transition duration-200 ease-out group-hover:-translate-y-px group-active:scale-[0.98] ${
                      i === on ? "shadow-[0_0_0_1.5px_var(--color-ink),0_8px_20px_-10px_rgb(22_27_34/0.35)]" : "opacity-80 shadow-card group-hover:opacity-100"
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
