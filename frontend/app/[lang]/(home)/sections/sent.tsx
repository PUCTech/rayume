"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { useLang } from "../../lang";
import { BrandLogo } from "../brand-logo";
import { job, otherJobs } from "../story";
import { Chapter, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Three weeks later, they call.",
    rest: "Open the job and there it is: the exact resume you sent, the day you sent it, and your notes for the interview.",
    heads: ["Job", "Resume", "Sent", "Stage"],
    roles: ["Backend Engineer", "Junior Backend Developer", "New Grad Engineer", "Software Engineer I"],
    dates: ["Dec 2", "Dec 4", "Dec 9", "Dec 11"],
    version: (n: number) => `Version ${n}`,
    applied: "Applied",
    interviewing: "Interviewing",
    as: "As you sent it",
    notes: "Your notes",
    note: [
      ["Thursday, 10:00, with the payments team.", "Ask how they test gRPC changes.", "Have the Kafka numbers ready."],
      ["Applied on their careers page.", "Write to the recruiter on Dec 14."],
    ],
    alt: "Lucas's job list: the Nubank job moves to Interviewing and opens on the resume he sent and his notes",
  },
  "pt-BR": {
    title: "Três semanas depois, eles ligam.",
    rest: "Abra a vaga e está tudo lá: o currículo exato que você mandou, o dia em que mandou e as suas anotações para a entrevista.",
    heads: ["Vaga", "Currículo", "Enviado", "Etapa"],
    roles: ["Engenheiro de Backend", "Desenvolvedor Backend Júnior", "Engenheiro Recém-formado", "Engenheiro de Software I"],
    dates: ["2 dez", "4 dez", "9 dez", "11 dez"],
    version: (n: number) => `Versão ${n}`,
    applied: "Enviada",
    interviewing: "Em entrevista",
    as: "Como você enviou",
    notes: "Suas anotações",
    note: [
      ["Quinta, 10h, com o time de pagamentos.", "Perguntar como testam mudanças em gRPC.", "Levar os números do Kafka."],
      ["Enviei pela página de carreiras.", "Escrever para a recrutadora em 14 dez."],
    ],
    alt: "A lista de vagas do Lucas: a do Nubank passa para Em entrevista e abre no currículo que ele enviou e nas anotações",
  },
});

const jobs = [job, ...otherJobs];
const versions = [3, 2, 1, 2];

export function Sent() {
  const t = text[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>([3600, 1300, 6400]);
  const called = step >= 1;
  const opened = step === 2 ? 0 : 1;
  const move = still ? { duration: 0 } : { duration: 0.65, ease };

  return (
    <Chapter labelledBy="sent-title">
      <Statement id="sent-title" rest={t.rest}>
        {t.title}
      </Statement>
      <div ref={ref} role="img" aria-label={t.alt} className="mt-10 md:mt-16">
        <div aria-hidden className="min-h-[38rem] md:min-h-0">
          <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-ink/15 pb-3 text-[13px] leading-5 text-ink/65 md:grid-cols-[1.6fr_1fr_0.7fr_9rem]">
            {t.heads.map((h, i) => (
              <span key={h} className={i === 1 || i === 2 ? "max-md:hidden" : ""}>
                {h}
              </span>
            ))}
          </div>
          {jobs.map((j, i) => {
            const mine = i === 0;
            const open = i === opened;
            return (
              <div key={j.company} className="border-b border-ink/10">
                <div className="grid h-16 grid-cols-[1fr_auto] items-center gap-4 text-[15px] md:grid-cols-[1.6fr_1fr_0.7fr_9rem]">
                  <span className="flex min-w-0 items-center gap-3">
                    <BrandLogo src={j.logo} color={j.brand} size={18} />
                    <span className="font-medium">{j.company}</span>
                    <span className="truncate text-ink/65 max-sm:hidden">{t.roles[i]}</span>
                  </span>
                  <span className="text-ink/70 max-md:hidden">{t.version(versions[i])}</span>
                  <span className="tabular-nums text-ink/70 max-md:hidden">{t.dates[i]}</span>
                  <span className="relative grid h-7 items-center">
                    <AnimatePresence initial={false}>
                      <motion.span
                        key={mine && called ? "b" : "a"}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={still ? { duration: 0 } : { duration: 0.35, ease }}
                        className={`w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-medium leading-5 [grid-area:1/1] ${mine && called ? "bg-accent-deep text-white" : "bg-ink/[0.05] text-ink/75"}`}
                      >
                        {mine && called ? t.interviewing : t.applied}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </div>
                {i < 2 && (
                  <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} transition={move} className="overflow-hidden">
                    <div className="grid grid-cols-1 gap-6 pb-8 pt-2 md:grid-cols-[1.6fr_1.7fr_9rem] md:gap-4">
                      <div className="relative h-44 overflow-hidden rounded-xl bg-mist md:mr-8 md:h-60">
                        <motion.div initial={false} animate={{ y: open ? 0 : 60 }} transition={{ ...move, delay: still || !open ? 0 : 0.12 }} data-theme="light" className="absolute inset-x-6 top-6 aspect-[1000/1295] bg-white shadow-float md:inset-x-10">
                          <Image src={`/resumes/${["modern", "jake"][i]}.png`} alt="" fill sizes="440px" className="object-cover object-top" />
                        </motion.div>
                        <span className="absolute bottom-3 left-3 rounded-full bg-surface px-3 py-1.5 text-[13px] font-medium shadow-float">
                          {t.as}, {t.dates[i]}
                        </span>
                      </div>
                      <div>
                        <p className="text-[13px] leading-5 text-ink/65">{t.notes}</p>
                        <ul className="mt-2 space-y-1.5 text-[16px] leading-6">
                          {t.note[i].map((n, k) => (
                            <motion.li key={n} initial={false} animate={{ opacity: open ? 1 : 0, y: open ? 0 : 8 }} transition={{ ...move, delay: still || !open ? 0 : 0.35 + k * 0.14 }}>
                              {n}
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Chapter>
  );
}
