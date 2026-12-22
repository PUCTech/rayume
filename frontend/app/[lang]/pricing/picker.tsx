"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ButtonLink, Container, Reveal, ease, useStill } from "@/components/site";
import { Check } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { job, otherJobs } from "../(home)/story";
import { legal } from "../legal/info";
import { Page } from "./character";
import { MONTHS, monthly, plans, saved, total, type Plan } from "./plans";

type Card = { name: string; who: string; has: string[]; planned: string[] };
const text = copy({
  en: {
    title: "Pay for the months you're\u00a0looking.",
    lead: "Then stop, because you got the job. Rayume is free today and the paid plans aren't on sale yet. This is what we plan to charge.",
    legend: "How many months will you be looking?",
    hint: "Each month you add makes all of them cheaper.",
    month: (n: number): string => (n === 1 ? "month" : "months"),
    perMonth: "a month",
    zero: "Free, for as long as you need",
    once: (sum: string) => `${sum}, paid once`,
    save: (sum: string) => `You save ${sum}`,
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
    campus: {
      name: "Campus",
      who: "Rayume for a whole class, for universities, bootcamps and student groups.",
      has: ["Pro for every student", "One payment for the group, for the months it needs", "Each resume belongs to the student, not to the school"],
      price: "Priced by group size",
      cta: "Talk to us",
      note: "Tell us how many students you have:",
      subject: "Rayume for our students",
    },
  },
  "pt-BR": {
    title: "Pague só pelos meses de\u00a0procura.",
    lead: "Depois pare, porque a vaga é sua. O Rayume é grátis hoje e os planos pagos ainda não estão à venda. Isto é o que planejamos cobrar.",
    legend: "Por quantos meses você vai procurar?",
    hint: "Cada mês a mais deixa todos eles mais baratos.",
    month: (n: number): string => (n === 1 ? "mês" : "meses"),
    perMonth: "por mês",
    zero: "Grátis, pelo tempo que precisar",
    once: (sum: string) => `${sum}, pago uma vez`,
    save: (sum: string) => `Você economiza ${sum}`,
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
        who: "Para uma busca pra valer.",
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
    campus: {
      name: "Campus",
      who: "O Rayume para a turma inteira, em universidades, bootcamps e grupos de estudantes.",
      has: ["Pro para cada estudante", "Um só pagamento para o grupo, pelos meses que precisar", "Cada currículo é do estudante, não da instituição"],
      price: "Preço pelo tamanho do grupo",
      cta: "Fale com a gente",
      note: "Conte quantos estudantes vocês têm:",
      subject: "Rayume para os nossos estudantes",
    },
  },
});

// reais in both languages: the plans are priced in Brazil
const brl = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

// one resume per month, in the colours of the jobs the landing follows; how high each stands and how
// deep it sleeps (percent of its height, following the hill's curve), and how it leans
const cast = [
  { color: job.brand, up: 0, down: 44, lean: -4 },
  { color: otherJobs[0].brand, up: 10, down: 39, lean: 3 },
  { color: otherJobs[1].brand, up: 5, down: 34, lean: -2 },
  { color: otherJobs[2].brand, up: 12, down: 34, lean: 3 },
  { color: "var(--color-accent)", up: 4, down: 39, lean: -3 },
  { color: "var(--color-success)", up: 7, down: 44, lean: 4 },
];

type T = (typeof text)["en"];

export function Pricing() {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[linear-gradient(to_bottom,var(--color-water-top)_8%,color-mix(in_oklab,var(--color-water-top)_35%,var(--color-paper))_62%)]">
        <Container className="pt-28 text-center sm:pt-32 lg:pt-36">
          <h1 className="mx-auto max-w-[17ch] font-heading text-[clamp(2.3rem,10.4vw,2.7rem)] sm:text-[clamp(2.7rem,6vw,5.25rem)] leading-[1] tracking-[-0.03em] motion-safe:animate-rise">{t.title}</h1>
          <p className="mx-auto mt-5 max-w-[56ch] text-[17px] leading-[1.6] text-ink/80 motion-safe:animate-rise sm:text-[18px]" style={{ animationDelay: "0.12s" }}>
            {t.lead}
          </p>
        </Container>
        <Months t={t} months={months} pick={setMonths} />
      </section>

      <Container>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
          {(Object.keys(plans) as Plan[]).map((plan) => (
            <Tier key={plan} plan={plan} months={months} t={t} />
          ))}
        </div>
        <Campus t={t.campus} />
      </Container>
    </>
  );
}

// The page's one big moment: a radio group drawn as a hillside. Each month you pay for is a resume awake on the hill;
// the others sleep behind it. Smooth on purpose: the landing's dither reads as noise at this size.
function Months({ t, months, pick }: { t: T; months: number; pick: (n: number) => void }) {
  const still = useStill();
  const [over, setOver] = useState(0);
  return (
    <fieldset className="relative mt-4 pb-12 lg:pb-14">
      <legend className="sr-only">{t.legend}</legend>
      <svg aria-hidden viewBox="0 0 1440 300" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[17rem] w-full sm:h-[20rem]">
        <path d="M0 96C230 20 430 10 690 88S1180 150 1440 40V300H0Z" fill="color-mix(in oklab, var(--color-accent) 16%, var(--color-water-top))" opacity="0.55" />
        <path d="M0 150C300 190 520 60 860 84S1290 170 1440 120V300H0Z" fill="color-mix(in oklab, var(--color-accent) 26%, var(--color-water-top))" opacity="0.6" />
      </svg>
      <div className="relative mx-auto max-w-3xl px-3 sm:px-8">
        <div className="grid grid-cols-6 [clip-path:inset(-100px_-100px_0_-100px)]" onPointerLeave={() => setOver(0)}>
          {MONTHS.map((n, i) => {
            const { color, up, down, lean } = cast[i];
            const on = n <= months;
            return (
              <label key={n} onPointerEnter={(e) => e.pointerType === "mouse" && setOver(n)} className="group relative block h-44 cursor-pointer sm:h-[19rem]">
                <input type="radio" name="months" aria-label={`${n} ${t.month(n)}`} value={n} checked={n === months} onChange={() => pick(n)} className="sr-only" />
                <motion.span
                  aria-hidden
                  initial={false}
                  animate={{ y: `${on ? -up : over >= n ? down - 12 : down}%`, rotate: on ? lean : 0 }}
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 16, delay: on ? i * 0.03 : 0 }}
                  className="absolute inset-x-[4%] bottom-[4.75rem] mx-auto block max-w-[104px] sm:bottom-[6.25rem]"
                >
                  <Page color={color} awake={on} />
                </motion.span>
              </label>
            );
          })}
        </div>
      </div>
      {/* the near hill, in the page's own paper, so the sky ends where the plans begin */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[10.5rem] sm:h-[12.5rem]">
        <svg viewBox="0 0 1440 200" preserveAspectRatio="none" className="h-full w-full max-sm:-ml-[75%] max-sm:w-[250%] max-sm:max-w-none">
          <defs>
            <linearGradient id="near-hill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="color-mix(in oklab, var(--color-accent) 11%, var(--color-paper))" />
              <stop offset="0.8" stopColor="var(--color-paper)" />
            </linearGradient>
          </defs>
          <path d="M0 52C340 14 520 8 720 8S1100 14 1440 52V200H0Z" fill="url(#near-hill)" />
        </svg>
      </div>
      <div className="pointer-events-none relative mx-auto -mt-14 max-w-3xl px-3 sm:-mt-[4.5rem] sm:px-8">
        <div aria-hidden className="grid grid-cols-6 rounded-full bg-surface py-1 shadow-card">
          {MONTHS.map((n) => (
            <span key={n} className="relative grid h-11 place-items-center text-[15px] font-medium tabular-nums">
              {n === months && <motion.span layoutId="months-pill" transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-x-1 inset-y-0 rounded-full bg-accent-deep" />}
              <span className={`relative whitespace-nowrap transition-colors ${n === months ? "text-white" : n === over ? "text-ink" : "text-ink/70"}`}>
                {n}
                <span className={n === months ? "max-sm:hidden" : "hidden"}> {t.month(n)}</span>
              </span>
            </span>
          ))}
        </div>
        <p className="mt-3 text-center text-[14px] text-ink/70">{t.hint}</p>
      </div>
    </fieldset>
  );
}

function Tier({ plan, months, t }: { plan: Plan; months: number; t: T }) {
  const c = t.cards[plan];
  const free = plan === "free";
  const off = saved(plan, months);
  return (
    <section aria-labelledby={`plan-${plan}`} className={`flex flex-col rounded-[28px] p-6 sm:p-8 ${plan === "plus" ? "bg-tint shadow-float" : "bg-surface shadow-card"}`}>
      <h2 id={`plan-${plan}`} className="font-heading text-[26px] leading-tight tracking-[-0.01em]">
        {c.name}
      </h2>
      <p className="mt-1 text-[15px] text-ink/70">{c.who}</p>

      <p className="mt-6 flex h-16 items-baseline gap-2">
        <Rolling value={brl(monthly(plan, months))} />
        {!free && <span className="text-[14px] text-ink/70">{t.perMonth}</span>}
      </p>
      <p className="mt-3 text-[14px] text-ink/70">{free ? t.zero : `${months} ${t.month(months)}: ${t.once(brl(total(plan, months)))}`}</p>
      {/* the line stays when there's nothing to save, so the buttons keep still and level */}
      <p className="mt-1 min-h-5 text-[14px] text-success-text max-lg:empty:hidden">{off > 0 && t.save(brl(off))}</p>

      <div className="mt-6">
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

// The plan for groups. No company would buy this, but a school might: so it speaks to schools, and there's no "sales",
// only our inbox.
function Campus({ t }: { t: T["campus"] }) {
  return (
    <Reveal as="section" className="relative mt-4 overflow-hidden rounded-[28px] bg-surface shadow-card lg:mt-5">
      <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:min-h-64 lg:grid-cols-3 lg:gap-5">
        <div>
          <h2 className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{t.name}</h2>
          <p className="mt-1 max-w-[36ch] text-[15px] leading-relaxed text-ink/70">{t.who}</p>
          <div aria-hidden className="mt-6 flex gap-1.5 lg:absolute lg:-bottom-5 lg:left-8 lg:mt-0">
            {cast.slice(0, 5).map(({ color, up }, i) => (
              <span key={i} className="w-12 lg:w-14" style={{ translate: `0 ${up / 2}px` }}>
                <Page color={color} awake />
              </span>
            ))}
          </div>
        </div>
        <ul className="space-y-3 text-[15px] leading-snug max-lg:order-3 lg:px-8">
          {t.has.map((line) => (
            <li key={line} className="flex gap-3">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-text" />
              {line}
            </li>
          ))}
        </ul>
        <div className="max-lg:order-2 lg:px-8">
          <p className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{t.price}</p>
          <ButtonLink href={`mailto:${legal.contact}?subject=${encodeURIComponent(t.subject)}`} size="lg" variant="ink" className="mt-5 w-full">
            {t.cta}
          </ButtonLink>
          <p className="mt-3 text-[14px] leading-relaxed text-ink/70">
            {t.note} <span className="whitespace-nowrap text-ink">{legal.contact}</span>
          </p>
        </div>
      </div>
    </Reveal>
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
