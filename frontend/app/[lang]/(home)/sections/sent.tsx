"use client";

import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { CalendarBlank, Flag, GraduationCap, PaperPlaneTilt } from "@/components/icons";
import { useLang } from "../../lang";
import { BrandLogo } from "../brand-logo";
import { job, otherJobs } from "../story";
import { Paper } from "../paper";
import { versions } from "../hero/versions";
import { Chapter, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Three weeks later, they call.",
    rest: "Rayume kept the exact resume you sent and your notes. It also keeps the week: what’s next, what’s closing, and who went quiet.",
    alt: "Lucas's week in Rayume: an interview at Nubank with the resume he sent, practice for it, a job that closes on Wednesday and a follow-up for Stripe",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    today: "Today",
    events: ["Interview", "Practice", "Closes", "Follow up"],
    as: "As you sent it, Nov 2",
    notes: "Your notes",
    note: ["Ask how they test gRPC changes.", "Have the Kafka numbers ready."],
    says: [
      ["Interview at 14:00 on Thursday", "Nubank, with the payments team. The resume you sent is already open."],
      ["Practice before Thursday", "Five questions written from Nubank’s own posting. Start with the one on Kafka."],
      ["VTEX closes on Wednesday", "Your resume for it is ready. You haven’t sent it yet."],
      ["Stripe has been quiet for two weeks", "Worth a short message. You applied on November 9."],
    ],
  },
  "pt-BR": {
    title: "Três semanas depois, eles ligam.",
    rest: "O Rayume guardou o currículo exato que você mandou e as suas anotações. E cuida da semana: o que vem, o que fecha e quem sumiu.",
    alt: "A semana do Lucas no Rayume: uma entrevista no Nubank com o currículo que ele enviou, um treino para ela, uma vaga que fecha na quarta e um retorno para a Stripe",
    days: ["Seg", "Ter", "Qua", "Qui", "Sex"],
    today: "Hoje",
    events: ["Entrevista", "Treino", "Fecha", "Retomar"],
    as: "Como você enviou, 2 nov",
    notes: "Suas anotações",
    note: ["Perguntar como testam mudanças em gRPC.", "Levar os números do Kafka."],
    says: [
      ["Entrevista quinta, às 14h", "Nubank, com o time de pagamentos. O currículo que você enviou já está aberto."],
      ["Treine antes de quinta", "Cinco perguntas escritas a partir do anúncio do Nubank. Comece pela do Kafka."],
      ["A vaga da VTEX fecha na quarta", "O seu currículo para ela está pronto. Falta enviar."],
      ["A Stripe não responde há duas semanas", "Vale uma mensagem curta. Você se candidatou em 9 de novembro."],
    ],
  },
});

const [, stripe, vtex] = otherJobs;
const plan = [
  { of: job, day: 3, top: 54, tall: 34, icon: CalendarBlank, tone: "bg-accent-deep text-white" },
  { of: job, day: 1, top: 34, tall: 24, icon: GraduationCap, tone: "bg-sky text-accent-text" },
  { of: vtex, day: 2, top: 66, tall: 24, icon: Flag, tone: "bg-[color-mix(in_oklab,var(--color-warning)_18%,var(--color-surface))] text-warning-text" },
  { of: stripe, day: 4, top: 14, tall: 24, icon: PaperPlaneTilt, tone: "bg-mint text-success-text" },
];

export function Sent() {
  const lang = useLang();
  const t = text[lang];
  const { ref, still, step } = useSteps<HTMLDivElement>([1700, 1300, 1300, 4200]);
  const spring = still ? { duration: 0 } : { duration: 0.42, ease };

  return (
    <Chapter ground="left" labelledBy="sent-title">
      <Statement id="sent-title" rest={t.rest}>
        {t.title}
      </Statement>
      <div ref={ref} role="img" aria-label={t.alt} className="mt-10 md:mt-16">
        <div aria-hidden className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl bg-surface p-3 shadow-float md:p-6">
            <div className="grid grid-cols-5 gap-1.5 md:gap-2.5">
              {t.days.map((d, i) => (
                <div key={d}>
                  <p className={`pb-2 text-center text-[13px] leading-5 ${i ? "text-ink/65" : "font-medium text-accent-text"}`}>
                    {d} <span className="tabular-nums">{23 + i}</span>
                  </p>
                  <div className={`relative h-60 rounded-lg md:h-72 ${i ? "bg-mist/80" : "bg-tint"}`}>
                    {plan.map((e, k) => {
                      if (e.day !== i) return null;
                      const Icon = e.icon;
                      const on = step >= k;
                      return (
                        <motion.div key={k} initial={false} animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.7 }} transition={{ ...spring, delay: on && !still ? 0.18 : 0 }} style={{ top: `${e.top}%`, height: `${e.tall}%` }} className={`absolute inset-x-1 flex flex-col justify-between overflow-hidden rounded-lg p-1 md:inset-x-1.5 md:p-2 xl:p-3 ${e.tone}`}>
                          <Icon className="size-4 shrink-0 md:size-[18px]" />
                          <span className="text-[12px] font-medium leading-[1.25] max-md:tracking-[-0.03em] md:text-[13px] xl:text-[14px]">
                            <span className="block truncate max-md:hidden">{t.events[k]}</span>
                            <span className="block truncate">{e.of.company}</span>
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-5 rounded-xl bg-[linear-gradient(160deg,var(--color-wash),var(--color-sky))] sm:grid-cols-[1.25fr_1fr] md:mt-5">
              <div className="relative h-52 overflow-hidden md:h-60">
                <Paper lang={lang} first={versions[lang][1].bullets.map((b) => b.text)} className="absolute left-5 right-[-24%] top-5 rounded-[4px] shadow-float sm:right-0" />
                <span className="absolute bottom-3 left-3 rounded-full bg-surface px-3.5 py-2 text-[13px] font-medium leading-5 shadow-float">{t.as}</span>
              </div>
              <div className="p-5 pt-0 sm:py-6 sm:pl-0">
                <p className="flex items-center gap-2 text-[15px] font-medium">
                  <BrandLogo src={job.logo} color={job.brand} size={18} /> {job.company}
                </p>
                <p className="mt-4 text-[13px] text-ink/70">{t.notes}</p>
                <ul className="mt-1.5 space-y-2 text-[15px] leading-6">
                  {t.note.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <ul className="flex min-h-[30rem] flex-col gap-3 lg:pt-2">
            <AnimatePresence initial={false} mode="popLayout">
              {t.says
                .slice(0, step + 1)
                .map((s, i) => ({ s, i }))
                .reverse()
                .map(({ s, i }) => {
                  const e = plan[i];
                  const Icon = e.icon;
                  return (
                    <motion.li key={i} layout={still ? false : "position"} initial={{ opacity: 0, y: -28, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={spring} className="flex gap-4 rounded-2xl bg-surface p-4 shadow-float md:p-5">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${e.tone}`}>
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[16px] font-medium leading-6">{s[0]}</span>
                        <span className="mt-0.5 block text-[15px] leading-[1.5] text-ink/70">{s[1]}</span>
                      </span>
                    </motion.li>
                  );
                })}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </Chapter>
  );
}
