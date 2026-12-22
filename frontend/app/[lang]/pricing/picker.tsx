"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ButtonLink, Container, Reveal, ease, useStill } from "@/components/site";
import { Check } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { Dither } from "../(home)/dither";
import { useLang } from "../lang";
import { legal } from "../legal/info";
import { MONTHS, monthly, plans, saved, total, type Plan } from "./plans";
import { Rays } from "./rays-canvas";

type Card = { name: string; who: string; has: string[]; planned: string[] };
const text = copy({
  en: {
    title: "Pay for the months you're\u00a0looking.",
    lead: "Then stop, because you got the job. Rayume is free today and the paid plans aren't on sale yet. This is what we plan to charge.",
    legend: "How many months will you be looking?",
    hint: "Each month you add makes all of them cheaper.",
    rays: [
      ["Pipa", "The eager one. Applies before breakfast."],
      ["Nina", "The curious one. Reads every post twice."],
      ["Téo", "The calm one. A no doesn't spoil the day."],
      ["Zeca", "The stubborn one. Heard no, applied again."],
      ["Luna", "The dreamer. Knows where the desk will go."],
      ["Otto", "The wise one. Keeps every resume ever sent."],
    ],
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
    rays: [
      ["Pipa", "A apressada. Se candidata antes do café."],
      ["Nina", "A curiosa. Lê cada vaga duas vezes."],
      ["Téo", "O tranquilo. Um não não estraga o dia."],
      ["Zeca", "O teimoso. Ouviu um não e tentou de novo."],
      ["Luna", "A sonhadora. Já sabe onde vai ficar a mesa."],
      ["Otto", "O sábio. Guarda cada currículo que enviou."],
    ],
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

type T = (typeof text)["en"];

export function Pricing() {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  const [over, setOver] = useState(0);
  return (
    // --ground: the blue under the plans, the landing's band by day and the night sky's own after dark
    <div className="[--ground:color-mix(in_oklab,var(--color-pool)_72%,var(--color-paper))] [[data-theme=dark]_&]:[--ground:var(--color-water-top)]">
      <section className="relative isolate overflow-hidden bg-[linear-gradient(to_bottom,var(--color-water-top)_8%,var(--ground)_90%)]">
        <Rays months={months} over={over} />
        <Container className="pt-28 text-center sm:pt-32 lg:pt-36">
          <h1 className="mx-auto max-w-[17ch] font-heading text-[clamp(2.3rem,10.4vw,2.7rem)] sm:text-[clamp(2.7rem,6vw,5.25rem)] leading-[1] tracking-[-0.03em] motion-safe:animate-rise">{t.title}</h1>
          <p className="mx-auto mt-5 max-w-[56ch] text-[17px] leading-[1.6] text-ink/80 motion-safe:animate-rise sm:text-[18px]" style={{ animationDelay: "0.12s" }}>
            {t.lead}
          </p>
        </Container>
        <Months t={t} months={months} pick={setMonths} over={over} hover={setOver} />
      </section>

      {/* the plans stand on the hill's own blue, which thins into the paper after them */}
      <div className="bg-(--ground)">
        <Container className="pb-4 pt-2">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
            {(Object.keys(plans) as Plan[]).map((plan) => (
              <Tier key={plan} plan={plan} months={months} t={t} />
            ))}
          </div>
          <Campus t={t.campus} />
        </Container>
      </div>
      <div aria-hidden className="relative h-20 lg:h-28">
        <Dither shape="fall" color="var(--ground)" cell={2} live={false} />
      </div>
    </div>
  );
}

// The page's one big moment: a radio group under six plush rays (rays.ts). Each month you pay for wakes one up; the one
// you picked comes forward and says who it is. The rays are the labels' tall empty tops, so a click on one picks it.
function Months({ t, months, pick, over, hover }: { t: T; months: number; pick: (n: number) => void; over: number; hover: (n: number) => void }) {
  const still = useStill();
  const [name, line] = t.rays[months - 1];
  return (
    <fieldset className="mx-auto max-w-4xl px-3 pb-12 sm:px-8 lg:pb-14">
      <legend className="sr-only">{t.legend}</legend>
      <div className="relative grid grid-cols-6" onPointerLeave={() => hover(0)}>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-13 rounded-full bg-surface shadow-card [[data-theme=dark]_&]:bg-[color-mix(in_oklab,var(--color-ink)_7%,var(--color-water-top))]" />
        {MONTHS.map((n) => (
          <label key={n} onPointerEnter={(e) => e.pointerType === "mouse" && hover(n)} className="group relative block cursor-pointer pt-56 sm:pt-72">
            <input type="radio" name="months" aria-label={`${n} ${t.month(n)}`} value={n} checked={n === months} onChange={() => pick(n)} className="sr-only" />
            <span data-month aria-hidden className="relative grid h-13 place-items-center text-[15px] font-medium tabular-nums">
              {n === months && <motion.span layoutId="months-pill" transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-1 rounded-full bg-accent-deep outline-offset-2 outline-accent group-has-focus-visible:outline-2" />}
              <span className={`relative whitespace-nowrap transition-colors ${n === months ? "text-white" : n === over ? "text-ink" : "text-ink/70"}`}>
                {n}
                <span className={n === months ? "max-sm:hidden" : "hidden"}> {t.month(n)}</span>
              </span>
            </span>
          </label>
        ))}
      </div>
      <motion.p key={months} initial={still ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }} className="mt-4 text-center text-[15px] text-ink/80">
        <span className="font-heading text-[19px] text-ink">{name}</span>
        <span className="max-sm:block sm:ml-2">{line}</span>
      </motion.p>
      <p className="mt-2 text-center text-[14px] text-ink/70">{t.hint}</p>
    </fieldset>
  );
}

function Tier({ plan, months, t }: { plan: Plan; months: number; t: T }) {
  const c = t.cards[plan];
  const free = plan === "free";
  const off = saved(plan, months);
  return (
    <section aria-labelledby={`plan-${plan}`} className={`flex flex-col rounded-[28px] p-6 sm:p-8 ${plan === "plus" ? "bg-tint shadow-float [[data-theme=dark]_&]:bg-[color-mix(in_oklab,var(--color-accent-deep)_34%,var(--color-water-top))]" : "bg-surface shadow-card [[data-theme=dark]_&]:bg-[color-mix(in_oklab,var(--color-ink)_7%,var(--color-water-top))]"}`}>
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
    <Reveal as="section" className="mt-4 lg:mt-5">
      {/* night in both themes, like the landing's close, so the rays glow on it */}
      <div data-theme="dark" className="grid rounded-[28px] bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-accent-deep)_16%,var(--color-water-top)),color-mix(in_oklab,var(--color-accent-deep)_52%,var(--color-water-top)))] text-ink shadow-card grid-cols-1 gap-8 p-6 sm:p-8 lg:min-h-64 lg:grid-cols-3 lg:gap-5">
        <div>
          <h2 className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{t.name}</h2>
          <p className="mt-1 max-w-[36ch] text-[15px] leading-relaxed text-ink/70">{t.who}</p>
          <Image src="/pricing/school.png" alt="" width={1718} height={360} sizes="400px" className="mt-6 h-auto w-full max-w-sm lg:-ml-3" />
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
