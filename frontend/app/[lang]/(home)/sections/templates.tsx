"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ButtonLink, ease } from "@/components/site";
import { useLang } from "../../lang";
import { templates as all } from "../../templates/data";
import { Chapter, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Change the template. Keep every word.",
    rest: "Hundreds of LaTeX designs, and switching takes one click. Your resume moves into the new one, line by line.",
    see: "See all the templates",
    pick: "Try a template on Lucas's resume",
    show: (n: string) => `Show ${n}`,
  },
  "pt-BR": {
    title: "Troque o modelo. Fique com cada palavra.",
    rest: "São centenas de designs em LaTeX, e trocar leva um clique. O seu currículo passa para o novo, linha por linha.",
    see: "Ver todos os modelos",
    pick: "Experimentar um modelo no currículo do Lucas",
    show: (n: string) => `Mostrar ${n}`,
  },
});

const wanted = ["jake", "awesome", "cv-harvard-like", "altacv", "modern", "minimal-cv-template", "classic", "sde-template-sharath", "moderncv"];
const templates = wanted.map((f) => all.find((t) => t.file === f)!);
const N = templates.length;

export function Templates() {
  const t = text[useLang()];
  const { ref, still, step, pick } = useSteps<HTMLDivElement>(templates.map(() => 1650), 0);
  const slide = still ? { duration: 0 } : { duration: 0.6, ease };

  return (
    <Chapter ground="middle" labelledBy="templates-title">
      <Statement id="templates-title" rest={t.rest}>
        {t.title}
      </Statement>

      <div ref={ref} className="mx-[calc(50%-50vw)] mt-10 md:mt-14">
        <div role="group" aria-label={t.pick} className="relative h-[29rem] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] md:h-[44rem]">
          {templates.map((tp, i) => {
            const d = ((i - step + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
            const far = Math.abs(d);
            return (
              <motion.button
                key={tp.file}
                type="button"
                aria-label={t.show(tp.name)}
                aria-pressed={d === 0}
                onClick={() => pick(i)}
                tabIndex={far > 2 ? -1 : undefined}
                initial={false}
                animate={{ x: `${d * 90 - (d ? Math.sign(d) * -7 : 0)}%`, scale: d ? 0.8 : 1, opacity: far > 3 ? 0 : 1 }}
                transition={slide}
                style={{ zIndex: 5 - far }}
                className="absolute inset-x-0 top-5 mx-auto aspect-[1000/1295] w-[19rem] overflow-hidden rounded-[6px] bg-white shadow-float outline-none focus-visible:ring-2 focus-visible:ring-accent-text md:top-8 md:w-[30rem]"
              >
                <Image src={`/resumes/${tp.file}.png`} alt="" fill sizes="(min-width: 768px) 480px, 304px" className="object-cover object-top" />
                <span className={`absolute inset-0 bg-paper transition-opacity duration-500 ${d ? "opacity-45" : "opacity-0"}`} />
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6">
        <p aria-hidden className="grid h-7 place-items-center text-[17px] font-medium">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={still ? { duration: 0 } : { duration: 0.25, ease }}>
              {templates[step].name}
            </motion.span>
          </AnimatePresence>
        </p>
        <ButtonLink href="/templates" size="lg" className="h-14! px-8! text-[17px]!">
          {t.see}
        </ButtonLink>
      </div>
    </Chapter>
  );
}
