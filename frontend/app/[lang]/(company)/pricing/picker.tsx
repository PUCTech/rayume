"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ButtonLink, ease, useStill } from "@/components/site";
import { Check } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { Dither, Face } from "../../(home)/dither";
import { job, otherJobs } from "../../(home)/story";
import { MONTHS, monthly, plans, saved, total, type Plan } from "./plans";

type Card = { name: string; who: string; has: string[]; planned: string[] };
const text = copy({
  en: {
    legend: "How many months will you be looking?",
    month: (n: number): string => (n === 1 ? "month" : "months"),
    perMonth: "a month",
    zero: "Free, for as long as you need",
    once: (sum: string) => `${sum}, paid once`,
    save: (sum: string) => `You save ${sum}`,
    addOne: "Add a month and each one costs less",
    resumes: (n: number) => `${n} resumes tailored by Rayume every month`,
    planned: "Planned",
    start: "Start free",
    soon: "Not on sale yet",
    cards: {
      free: {
        name: "Free",
        who: "Everything Rayume does today.",
        has: ["Your Master Resume, and every version you sent", "The job notebook and the browser extension", "Every template, the editor and Code mode", "Your own AI: Claude, ChatGPT, Cursor and more"],
        planned: [],
      },
      plus: {
        name: "Plus",
        who: "For a search you're serious about.",
        has: ["Everything in Free"],
        planned: ["A reminder when it's time to follow up", "Which of your resumes got interviews"],
      },
      pro: {
        name: "Pro",
        who: "For applying every single day.",
        has: ["Everything in Plus"],
        planned: ["Several jobs prepared at once, each for you to approve", "Interview practice from the resume you sent", "Cover letters from the same facts"],
      },
    } as Record<Plan, Card>,
  },
  "pt-BR": {
    legend: "Por quantos meses você vai procurar?",
    month: (n: number): string => (n === 1 ? "mês" : "meses"),
    perMonth: "por mês",
    zero: "Grátis, pelo tempo que precisar",
    once: (sum: string) => `${sum}, pago uma vez`,
    save: (sum: string) => `Você economiza ${sum}`,
    addOne: "Some um mês e cada um sai mais barato",
    resumes: (n: number) => `${n} currículos adaptados pelo Rayume por mês`,
    planned: "Planejado",
    start: "Começar grátis",
    soon: "Ainda não está à venda",
    cards: {
      free: {
        name: "Grátis",
        who: "Tudo o que o Rayume faz hoje.",
        has: ["Seu currículo mestre e cada versão que você enviou", "O caderno de vagas e a extensão do navegador", "Todos os modelos, o editor e o modo Código", "A sua própria IA: Claude, ChatGPT, Cursor e outras"],
        planned: [],
      },
      plus: {
        name: "Plus",
        who: "Para quem está procurando pra valer.",
        has: ["Tudo do Grátis"],
        planned: ["Um lembrete na hora de cobrar resposta", "Quais dos seus currículos renderam entrevista"],
      },
      pro: {
        name: "Pro",
        who: "Para quem se candidata todo dia.",
        has: ["Tudo do Plus"],
        planned: ["Várias vagas preparadas de uma vez, cada uma para você aprovar", "Treino de entrevista a partir do currículo enviado", "Cartas de apresentação com os mesmos fatos"],
      },
    } as Record<Plan, Card>,
  },
});

// reais in both languages: the plans are priced in Brazil
const brl = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

// one resume per month, in the colours of the jobs the landing follows; how high each stands and how it leans
const cast = [
  { color: job.brand, up: 0, lean: -5 },
  { color: otherJobs[0].brand, up: 26, lean: 4 },
  { color: otherJobs[1].brand, up: 8, lean: -3 },
  { color: otherJobs[2].brand, up: 34, lean: 5 },
  { color: "var(--color-accent)", up: 14, lean: -4 },
  { color: "var(--color-success)", up: 30, lean: 4 },
];

export function Pricing() {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  return (
    <div className="overflow-hidden rounded-[32px] bg-surface shadow-float">
      <Months t={t} months={months} pick={setMonths} />
      <div className="grid grid-cols-1 divide-y divide-ink/10 border-t border-ink/10 lg:grid-cols-[1fr_1.12fr_1.12fr] lg:divide-x lg:divide-y-0">
        {(Object.keys(plans) as Plan[]).map((plan) => (
          <Tier key={plan} plan={plan} months={months} t={t} />
        ))}
      </div>
    </div>
  );
}

type T = (typeof text)["en"];

// The page's one big moment: a radio group drawn as a hillside. Each month you pay for is a resume that stands up out of
// the dithered ground; the ones you don't keep peeking.
function Months({ t, months, pick }: { t: T; months: number; pick: (n: number) => void }) {
  const still = useStill();
  const [over, setOver] = useState(0);
  return (
    <fieldset className="relative isolate bg-water-top" data-theme="light">
      <legend className="sr-only">{t.legend}</legend>
      <p aria-hidden className="mx-auto max-w-[22ch] px-6 pt-9 text-center font-heading text-[clamp(1.5rem,2.6vw,2.1rem)] leading-[1.1] tracking-[-0.02em] text-ink sm:max-w-none">
        {t.legend}
      </p>
      <div className="relative mt-2">
        <div className="mx-auto grid max-w-4xl grid-cols-6 overflow-hidden px-2 sm:px-8" onPointerLeave={() => setOver(0)}>
          {MONTHS.map((n, i) => {
            const { color, up, lean } = cast[i];
            const on = n <= months;
            return (
              <label key={n} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(n)} className="group relative block h-60 cursor-pointer sm:h-72">
                <input type="radio" name="months" aria-label={`${n} ${t.month(n)}`} value={n} checked={n === months} onChange={() => pick(n)} className="sr-only" />
                <motion.span
                  aria-hidden
                  initial={false}
                  animate={{ y: on ? -up : over >= n ? 78 : 104, rotate: on ? lean : 0 }}
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 17, delay: on ? i * 0.03 : 0 }}
                  className="absolute inset-x-[7%] -bottom-2 mx-auto block h-[198px] max-w-[104px] overflow-hidden rounded-[14px] bg-white shadow-float outline-accent-text group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 sm:bottom-0 sm:h-[216px] sm:rounded-[24px]"
                >
                  <span className="relative block h-9 sm:h-12">
                    <Dither shape="fall" color={color} amount={1.2} live={false} />
                  </span>
                  <Face className="mx-auto mt-0.5 size-8 text-ink sm:size-14" />
                  <span className="mx-auto mt-3 block w-3/5 space-y-1.5">
                    <span className="block h-1 rounded-full bg-ink/15" />
                    <span className="block h-1 w-4/5 rounded-full bg-ink/15" />
                  </span>
                </motion.span>
              </label>
            );
          })}
        </div>
        {/* the ground they stand in: the sheet's own white, dithered into the sky */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 sm:h-32">
          <Dither shape="rise" color="white" cell={4} amount={1.7} live={false} />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 bg-white pb-5 pt-1">
          <div className="mx-auto grid max-w-4xl grid-cols-6 px-2 sm:px-8">
            {MONTHS.map((n) => (
              <span key={n} className="relative grid h-11 place-items-center text-[15px] font-medium tabular-nums">
                {n === months && <motion.span layoutId="months-pill" transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} className="absolute h-10 w-full max-w-[104px] rounded-full bg-accent-deep" />}
                <span className={`relative whitespace-nowrap transition-colors ${n === months ? "text-white" : n === over ? "text-ink" : "text-ink/70"}`}>
                  {n}
                  <span className={n === months ? "max-sm:hidden" : "hidden"}> {t.month(n)}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </fieldset>
  );
}

function Tier({ plan, months, t }: { plan: Plan; months: number; t: T }) {
  const c = t.cards[plan];
  const free = plan === "free";
  const off = saved(plan, months);
  return (
    <section aria-labelledby={`plan-${plan}`} className={`flex flex-col p-6 sm:p-9 ${plan === "plus" ? "bg-tint" : ""}`}>
      <h2 id={`plan-${plan}`} className="font-heading text-[26px] leading-tight tracking-[-0.01em]">
        {c.name}
      </h2>
      <p className="mt-1 text-[15px] text-ink/70">{c.who}</p>

      <p className="mt-7 flex items-baseline gap-2">
        <Rolling value={brl(monthly(plan, months))} />
        {!free && <span className="text-[14px] text-ink/70">{t.perMonth}</span>}
      </p>
      <p className="mt-3 text-[14px] text-ink/70">{free ? t.zero : `${months} ${t.month(months)}: ${t.once(brl(total(plan, months)))}`}</p>
      {!free && <p className={`mt-1 text-[14px] ${off ? "text-success-text" : "text-ink/70"}`}>{off ? t.save(brl(off)) : t.addOne}</p>}

      <div className={`mt-6 flex h-12 items-center ${free ? "lg:mt-[3.1rem]" : ""}`}>
        {free ? (
          <ButtonLink href="/signup" size="lg" className="w-full">
            {t.start}
          </ButtonLink>
        ) : (
          <p className="grid h-12 w-full place-items-center rounded-full border border-dashed border-ink/25 text-[14px] text-ink/70">{t.soon}</p>
        )}
      </div>

      <ul className="mt-8 space-y-3 text-[15px] leading-snug">
        {[t.resumes(plans[plan].resumes), ...c.has].map((line, i) => (
          <li key={i} className={`flex gap-3 ${i ? "" : "font-medium"}`}>
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-text" />
            {line}
          </li>
        ))}
      </ul>
      {c.planned.length > 0 && (
        <>
          <h3 className="mt-7 text-[14px] font-medium">{t.planned}</h3>
          <ul className="mt-3 space-y-3 text-[15px] leading-snug text-ink/70">
            {c.planned.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden className="mx-1 mt-1.5 size-2 shrink-0 rounded-full border border-ink/50" />
                {line}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// A price whose changed figures roll, like a meter; read out whole
function Rolling({ value }: { value: string }) {
  const still = useStill();
  return (
    <span className="font-heading text-[clamp(2.6rem,4vw,3.5rem)] leading-none tracking-[-0.03em] tabular-nums">
      <span className="sr-only" aria-live="polite">
        {value}
      </span>
      <span aria-hidden className="inline-flex">
        {[...value].map((char, i) => (
          <span key={i} className="relative inline-block overflow-hidden whitespace-pre py-1">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={char}
                className="inline-block"
                initial={{ y: "-100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={still ? { duration: 0 } : { duration: 0.45, ease, delay: i * 0.02 }}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </span>
  );
}
