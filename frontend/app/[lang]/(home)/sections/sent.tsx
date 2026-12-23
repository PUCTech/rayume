"use client";

import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { CalendarBlank, Flag, GraduationCap, PaperPlaneTilt } from "@/components/icons";
import { useLang } from "../../lang";
import { BrandLogo } from "../brand-logo";
import { job } from "../story";
import { Paper } from "../paper";
import { versions } from "../hero/versions";
import { Chapter, Statement, useSteps } from "../kit";

const kinds = {
  meet: { icon: CalendarBlank, tone: "bg-accent-deep text-white" },
  practice: { icon: GraduationCap, tone: "bg-sky text-accent-text" },
  due: { icon: Flag, tone: "bg-[color-mix(in_oklab,var(--color-warning)_18%,var(--color-surface))] text-warning-text" },
  nudge: { icon: PaperPlaneTilt, tone: "bg-mint text-success-text" },
} as const;
type Kind = keyof typeof kinds;

const text = copy({
  en: {
    title: "Three weeks later, they call.",
    rest: "Rayume kept the exact resume you sent and your notes. It also keeps the calendar: what’s next, what’s closing, and who went quiet.",
    alt: "Lucas's calendar in Rayume. The week fills with an interview at Nubank, practice, a closing date and a follow-up, then opens into a month of interviews, tests and follow-ups",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    span: ["This week", "The month ahead"],
    kinds: { meet: "Interview", practice: "Practice", due: "Closes", nudge: "Follow up" },
    test: "Test due",
    as: "As you sent it, Nov 2",
    notes: "Your notes",
    note: ["Ask how they test gRPC changes.", "Have the Kafka numbers ready."],
    says: [
      ["Interview at 14:00 on Thursday", "Nubank, with the payments team. The resume you sent is already open."],
      ["Practice before Thursday", "Five questions written from Nubank’s own posting. Start with the one on Kafka."],
      ["VTEX closes on Wednesday", "Your resume for it is ready. You haven’t sent it yet."],
      ["Stripe has been quiet for two weeks", "Worth a short message. You applied on November 9."],
      ["iFood booked December 2", "Same week as the Vercel deadline. Practice is on Monday."],
      ["The VTEX test is due on the 8th", "It takes about three hours. Tuesday is the last day."],
      ["Nubank hasn’t written back", "It’s been a week since the interview. Time to ask."],
    ],
  },
  "pt-BR": {
    title: "Três semanas depois, eles ligam.",
    rest: "O Rayume guardou o currículo exato que você mandou e as suas anotações. E cuida do calendário: o que vem, o que fecha e quem sumiu.",
    alt: "O calendário do Lucas no Rayume. A semana enche com uma entrevista no Nubank, um treino, um prazo e um retorno, e depois se abre em um mês de entrevistas, testes e retornos",
    days: ["Seg", "Ter", "Qua", "Qui", "Sex"],
    span: ["Esta semana", "O próximo mês"],
    kinds: { meet: "Entrevista", practice: "Treino", due: "Fecha", nudge: "Retomar" },
    test: "Teste",
    as: "Como você enviou, 2 nov",
    notes: "Suas anotações",
    note: ["Perguntar como testam mudanças em gRPC.", "Levar os números do Kafka."],
    says: [
      ["Entrevista quinta, às 14h", "Nubank, com o time de pagamentos. O currículo que você enviou já está aberto."],
      ["Treine antes de quinta", "Cinco perguntas escritas a partir do anúncio do Nubank. Comece pela do Kafka."],
      ["A vaga da VTEX fecha na quarta", "O seu currículo para ela está pronto. Falta enviar."],
      ["A Stripe não responde há duas semanas", "Vale uma mensagem curta. Você se candidatou em 9 de novembro."],
      ["iFood marcou para 2 de dezembro", "Na mesma semana do prazo da Vercel. O treino é na segunda."],
      ["O teste da VTEX é para o dia 8", "Leva umas três horas. Terça é o último dia."],
      ["O Nubank não respondeu ainda", "Faz uma semana da entrevista. Hora de perguntar."],
    ],
  },
});

type Entry = { on: number; day: number; kind: Kind; who: string; top?: number; tall?: number; test?: true };
const plan: Entry[] = [
  { on: 0, day: 3, kind: "meet", who: "Nubank", top: 54, tall: 34 },
  { on: 1, day: 1, kind: "practice", who: "Nubank", top: 36, tall: 25 },
  { on: 2, day: 2, kind: "due", who: "VTEX", top: 68, tall: 25 },
  { on: 3, day: 4, kind: "nudge", who: "Stripe", top: 18, tall: 25 },
  { on: 4, day: 0, kind: "due", who: "Spotify", top: 50, tall: 25 },
  { on: 6, day: 5, kind: "practice", who: "iFood" },
  { on: 6, day: 7, kind: "meet", who: "iFood" },
  { on: 7, day: 9, kind: "due", who: "Vercel" },
  { on: 8, day: 11, kind: "due", who: "VTEX", test: true },
  { on: 9, day: 8, kind: "nudge", who: "Nubank" },
  { on: 10, day: 13, kind: "nudge", who: "Spotify" },
  { on: 10, day: 14, kind: "practice", who: "Stripe" },
  { on: 11, day: 16, kind: "meet", who: "Stripe" },
  { on: 12, day: 12, kind: "nudge", who: "iFood" },
  { on: 12, day: 19, kind: "nudge", who: "Vercel" },
];
const saysOn = [0, 1, 2, 3, 6, 8, 9];
const saysKind: Kind[] = ["meet", "practice", "due", "nudge", "meet", "due", "nudge"];
const ZOOM = 5;
const date = (d: number) => {
  const n = 23 + Math.floor(d / 5) * 7 + (d % 5);
  return n > 30 ? n - 30 : n;
};

export function Sent() {
  const lang = useLang();
  const t = text[lang];
  const { ref, still, step } = useSteps<HTMLDivElement>([1300, 1000, 1000, 1000, 1500, 750, 800, 550, 900, 900, 550, 550, 4200]);
  const spring = still ? { duration: 0 } : { duration: 0.42, ease };
  const zoom = still ? { duration: 0 } : { duration: 0.65, ease };
  const month = step >= ZOOM;
  const heard = saysOn.filter((on) => step >= on).length;

  return (
    <Chapter ground="left" labelledBy="sent-title">
      <Statement id="sent-title" rest={t.rest}>
        {t.title}
      </Statement>
      <div ref={ref} role="img" aria-label={t.alt} className="mt-10 md:mt-16">
        <div aria-hidden className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl bg-surface p-3 shadow-float md:p-6">
            <div className="relative h-7 text-[17px] font-medium leading-6 max-md:ml-1">
              {t.span.map((s, i) => (
                <motion.p key={s} initial={false} animate={{ opacity: +month === i ? 1 : 0, y: +month === i ? 0 : i ? 8 : -8 }} transition={spring} className="absolute">
                  {s}
                </motion.p>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5 pb-2 text-center text-[13px] leading-5 text-ink/65">
              {t.days.map((d) => (
                <p key={d}>{d}</p>
              ))}
            </div>
            <div className="h-[23rem] overflow-hidden md:h-[25rem]">
              {[0, 1, 2, 3].map((w) => (
                <motion.div key={w} initial={false} animate={{ height: month ? "25%" : w ? "0%" : "100%", opacity: month || !w ? 1 : 0 }} transition={zoom} className="grid grid-cols-5 gap-1.5 overflow-hidden">
                  {t.days.map((d, i) => {
                    const day = w * 5 + i;
                    return (
                      <div key={d} className="min-h-0 pb-1.5">
                        <div className={`relative h-full overflow-hidden rounded-lg ${day ? "bg-mist/80" : "bg-tint"}`}>
                          <p className={`absolute left-2 top-1 text-[12px] tabular-nums leading-5 ${day ? "text-ink/70" : "font-medium text-accent-text"}`}>{date(day)}</p>
                          {plan
                            .filter((e) => e.day === day)
                            .map((e) => {
                              const { icon: Icon, tone } = kinds[e.kind];
                              const on = step >= e.on;
                              return (
                                <motion.div
                                  key={e.who + e.kind}
                                  initial={false}
                                  animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.7, top: month ? "31%" : `${e.top ?? 31}%`, height: month ? "64%" : `${e.tall ?? 64}%` }}
                                  transition={{ ...spring, top: zoom, height: zoom }}
                                  className={`absolute inset-x-1 flex flex-col justify-end overflow-hidden rounded-md px-1 py-1 md:px-2 md:py-1.5 ${tone}`}
                                >
                                  <motion.span initial={false} animate={{ opacity: month ? 0 : 1 }} transition={spring} className="absolute left-1.5 top-1.5 md:left-2 md:top-2">
                                    <Icon className="size-4 md:size-[18px]" />
                                  </motion.span>
                                  <span className="text-[12px] font-medium leading-[1.3] max-md:tracking-[-0.03em] md:text-[13px]">
                                    <span className="block truncate max-md:hidden">{e.test ? t.test : t.kinds[e.kind]}</span>
                                    <span className="block truncate">{e.who}</span>
                                  </span>
                                </motion.div>
                              );
                            })}
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-5 rounded-xl bg-[linear-gradient(160deg,var(--color-wash),var(--color-sky))] sm:grid-cols-[1.25fr_1fr] md:mt-4">
              <div className="relative h-44 overflow-hidden md:h-52">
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

          <ul className="relative flex min-h-[29rem] flex-col gap-3 max-lg:*:nth-[n+5]:hidden lg:pt-2">
            <AnimatePresence initial={false} mode="popLayout">
              {t.says
                .map((s, i) => ({ s, i }))
                .slice(Math.max(0, heard - 5), heard)
                .reverse()
                .map(({ s, i }) => {
                  const { icon: Icon, tone } = kinds[saysKind[i]];
                  return (
                    <motion.li key={i} layout={still ? false : "position"} initial={{ opacity: 0, y: -28, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={spring} className="flex gap-4 rounded-2xl bg-surface p-4 shadow-float md:p-5">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}>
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
