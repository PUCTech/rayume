"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, ButtonLink, Container, Reveal, ease, useStill } from "@/components/site";
import { Briefcase, ChartBar, Check, CircleNotch, EnvelopeSimple, FileText, Microphone, PencilSimple, Plugs, Sparkle, Stack } from "@/components/icons";
import { api, say } from "@/lib/api";
import { ApiError, currentUser } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { legal } from "../legal/info";
import { MONTHS, brl, monthly, plans, saved, total, type Plan } from "./plans";
import { Rays } from "./rays-canvas";

type Card = { name: string; who: string; base?: string; has: string[]; planned: string[] };
const text = copy({
  en: {
    title: "Pay for the months you're\u00a0looking.",
    lead: "Then stop, because you got the job. Rayume is free today and the paid plans aren't on sale yet. This is what we plan to charge.",
    leadOnSale: "Then stop, because you got the job. You pay once, and nothing renews by itself.",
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
    resumes: "resumes tailored by Rayume every month",
    pick: "Our pick",
    was: "Price for one month:",
    planned: "Planned",
    start: "Start free",
    soon: "Not on sale yet",
    get: (name: string) => `Get ${name}`,
    opening: "Opening Stripe",
    fine: "One payment in reais, on Stripe's page. Cancel within 7 days and get all of it back.",
    terms: "Terms",
    failed: "Couldn't open the payment page, and nothing was charged. Try again.",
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
        has: [], base: "Everything in Free",
        planned: ["A reminder when it's time to follow up", "Which of your resumes got interviews"],
      },
      pro: {
        name: "Pro",
        who: "For applying every single day.",
        has: [], base: "Everything in Plus",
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
    leadOnSale: "Depois pare, porque a vaga é sua. Você paga uma vez, e nada renova sozinho.",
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
    resumes: "currículos adaptados pelo Rayume por mês",
    pick: "Nossa sugestão",
    was: "Preço de um mês só:",
    planned: "Planejado",
    start: "Começar grátis",
    soon: "Ainda não está à venda",
    get: (name: string) => `Comprar o ${name}`,
    opening: "Abrindo a Stripe",
    fine: "Um pagamento só, em reais, na página da Stripe. Cancele em até 7 dias e receba tudo de volta.",
    terms: "Termos",
    failed: "Não deu para abrir a página de pagamento, e nada foi cobrado. Tente de novo.",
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
        has: [], base: "Tudo do Grátis",
        planned: ["Um lembrete na hora de cobrar resposta", "Quais dos seus currículos renderam entrevista"],
      },
      pro: {
        name: "Pro",
        who: "Para quem se candidata todo dia.",
        has: [], base: "Tudo do Plus",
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

type T = (typeof text)["en"];

export function Pricing({ onSale }: { onSale: boolean }) {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  const [over, setOver] = useState(0);
  // back from signing in on the way to a payment
  useEffect(() => {
    const asked = Number(new URLSearchParams(location.search).get("months"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is prerendered, so the address is only known here
    if (MONTHS.some((n) => n === asked)) setMonths(asked);
  }, []);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[linear-gradient(to_bottom,var(--color-water-top)_8%,var(--color-paper)_90%)]">
        <Rays months={months} over={over} />
        <Container className="pt-24 text-center lg:pt-26">
          <h1 className="mx-auto max-w-[17ch] font-heading text-[clamp(2rem,9.4vw,2.6rem)] leading-[1] sm:text-[clamp(2.6rem,4.4vw,3.75rem)] lg:max-w-none tracking-[-0.03em] motion-safe:animate-rise">{t.title}</h1>
          <p className="mx-auto mt-3 max-w-[56ch] text-[15px] leading-normal text-ink/80 motion-safe:animate-rise sm:text-[17px] lg:max-w-none" style={{ animationDelay: "0.12s" }}>
            {onSale ? t.leadOnSale : t.lead}
          </p>
        </Container>
        <Months t={t} months={months} pick={setMonths} over={over} hover={setOver} />
      </section>

        <Container className="pt-2">
          <div className="grid grid-cols-1 gap-12 max-lg:pt-6 lg:grid-cols-3 lg:gap-5">
            {(Object.keys(plans) as Plan[]).map((plan) => (
              <Tier key={plan} plan={plan} months={months} t={t} onSale={onSale} />
            ))}
          </div>
          {onSale && (
            <p className="mt-5 text-center text-[14px] text-ink/70">
              {t.fine}{" "}
              <Link href="/legal/terms#plans" className="text-accent-text underline underline-offset-2">
                {t.terms}
              </Link>
            </p>
          )}
          <Campus t={t.campus} />
        </Container>
    </>
  );
}

// The prices are always on the first screen: the rays only take the height that's left (the labels' top padding), and
// where the cards stack, a row of the three prices sits under the months.
// The page's one big moment: a radio group under six plush rays (rays.ts). Each month you pay for wakes one up; the one
// you picked comes forward and says who it is. The rays are the labels' tall empty tops, so a click on one picks it.
function Months({ t, months, pick, over, hover }: { t: T; months: number; pick: (n: number) => void; over: number; hover: (n: number) => void }) {
  const still = useStill();
  const [name, line] = t.rays[months - 1];
  return (
    <fieldset className="mx-auto max-w-4xl px-3 pb-6 sm:px-8">
      <legend className="sr-only">{t.legend}</legend>
      <div className="relative grid grid-cols-6" onPointerLeave={() => hover(0)}>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-13 rounded-full bg-surface shadow-card" />
        {MONTHS.map((n) => (
          <label key={n} onPointerEnter={(e) => e.pointerType === "mouse" && hover(n)} className="group relative block cursor-pointer pt-[clamp(7.5rem,100svh-31rem,18rem)]">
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
      <motion.p key={months} initial={still ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }} className="mt-3 text-center text-[15px] text-ink/80 max-sm:text-[14px]">
        <span className="font-heading text-[19px] leading-none text-ink">{name}</span>
        <span className="ml-2">{line}</span>
        <span className="ml-2 text-ink/70 max-lg:hidden">{t.hint}</span>
      </motion.p>
      <ul className="mt-3 grid grid-cols-3 divide-x divide-ink/10 rounded-[20px] bg-surface py-2.5 text-center shadow-card lg:hidden">
        {(Object.keys(plans) as Plan[]).map((plan) => (
          <li key={plan}>
            <a href={`#${plan}`} className="block rounded-xl outline-accent focus-visible:outline-2">
              <span className="block text-[13px] text-ink/70">{t.cards[plan].name}</span>
              <Rolling value={brl(monthly(plan, months))} small />
              <span className="block text-[12px] text-ink/70">{plan === "free" ? "\u00a0" : t.perMonth}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center text-[14px] text-ink/70 lg:hidden">{t.hint}</p>
    </fieldset>
  );
}

// one ray for each plan, its fur (plush.ts, which would pull three.js in here), and an icon for each line of its list, in the order of the copy
const looks = {
  free: { ray: "pipa", fur: "#ffc04d", icons: [FileText, Briefcase, PencilSimple, Plugs] },
  plus: { ray: "nina", fur: "#ae96ff", icons: [Briefcase, ChartBar] },
  pro: { ray: "zeca", fur: "#ff7f69", icons: [Stack, Microphone, EnvelopeSimple] },
} as const;

// Two layers: the price and the button on a raised panel, and what you get on the tray under it. The one number that
// differs between plans stands alone, drawn as pages (each is ten resumes).
function Tier({ plan, months, t, onSale }: { plan: Plan; months: number; t: T; onSale: boolean }) {
  const c = t.cards[plan];
  const free = plan === "free";
  const ours = plan === "plus";
  const off = saved(plan, months);
  const { ray, fur, icons } = looks[plan];
  const lines = free ? c.has : c.planned;
  return (
    <section id={plan} aria-labelledby={`plan-${plan}`} className={`relative flex scroll-mt-28 flex-col rounded-[30px] ${ours ? "bg-tint ring-2 ring-accent-deep" : "bg-ink/[0.045]"}`}>
      {/* leans on the card's top edge */}
      <Image src={`/pricing/${ray}.png`} alt="" width={320} height={320} sizes="96px" className="pointer-events-none absolute -top-7 right-5 z-10 size-24" />
      <div className="relative rounded-[28px] bg-surface p-6 shadow-card sm:px-7">
        <h2 id={`plan-${plan}`} className="flex items-center gap-2.5 font-heading text-[26px] leading-tight tracking-[-0.01em]">
          {c.name}
          {ours && <span className="rounded-full bg-accent-deep px-2.5 py-1 font-sans text-[12px] font-medium leading-none tracking-normal text-white">{t.pick}</span>}
        </h2>
        <p className="mt-1 text-[15px] text-ink/70">{c.who}</p>

        <div className="mt-3 flex h-16 items-center gap-2.5">
          <Rolling value={brl(monthly(plan, months))} />
          {!free && (
            <p className="text-[14px] leading-tight text-ink/70">
              {off > 0 && (
                <span className="block">
                  <span className="sr-only">{t.was} </span>
                  <s>{brl(plans[plan].base)}</s>
                </span>
              )}
              {t.perMonth}
            </p>
          )}
        </div>
        <p className="mt-2 text-[14px] text-ink/70">{free ? t.zero : `${months} ${t.month(months)}: ${t.once(brl(total(plan, months)))}`}</p>
        {/* the line stays when there's nothing to save, so the buttons keep still and level */}
        <p className="mt-1 min-h-5 text-[14px] font-medium text-success-text max-lg:empty:hidden">{off > 0 && t.save(brl(off))}</p>

        <div className="mt-5">
          {free ? (
            <ButtonLink href="/signup" size="lg" className="w-full">
              {t.start}
            </ButtonLink>
          ) : onSale ? (
            <Buy plan={plan} months={months} t={t} />
          ) : (
            <p className="grid h-12 w-full place-items-center rounded-full bg-ink/[0.05] text-[14px] text-ink/70">{t.soon}</p>
          )}
        </div>
      </div>

      <div className="flex-1 px-6 pb-7 pt-6 sm:px-7">
        <p className="flex items-center gap-3">
          <span className="font-heading text-[40px] leading-none tracking-[-0.02em] tabular-nums">{plans[plan].resumes}</span>
          <span className="max-w-[20ch] text-[14px] leading-snug text-ink/80">{t.resumes}</span>
        </p>
        <Pages filled={plans[plan].resumes / 10} fur={fur} />

        {c.base && (
          <p className="mt-6 flex items-center gap-3 text-[15px] font-medium">
            <Check aria-hidden className="size-4.5 shrink-0 text-accent-text" />
            {c.base}
          </p>
        )}
        {!free && (
          <h3 className="mt-5 flex items-center gap-1.5 border-t border-ink/10 pt-5 text-[14px] text-ink/70">
            <Sparkle aria-hidden className="size-3.5" />
            {t.planned}
          </h3>
        )}
        <ul className={`${free ? "mt-6" : "mt-3 text-ink/80"} space-y-3 text-[15px] leading-snug`}>
          {lines.map((line, i) => {
            const Icon = icons[i];
            return (
              <li key={line} className="flex gap-3">
                <Icon aria-hidden className={`mt-px size-4.5 shrink-0 ${free ? "text-accent-text" : "text-ink/55"}`} />
                {line}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// To Stripe's page, by way of signing in for a visitor. The API sets the price: only the plan and the months are sent.
function Buy({ plan, months, t }: { plan: Plan; months: number; t: T }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  // back from Stripe with the browser's own button, the page can come as it was left
  useEffect(() => {
    const shown = () => setBusy(false);
    window.addEventListener("pageshow", shown);
    return () => window.removeEventListener("pageshow", shown);
  }, []);
  const buy = async () => {
    setBusy(true);
    setFailed("");
    try {
      if (!(await currentUser())) {
        window.location.assign(`/login?${new URLSearchParams({ redirect_to: `/pricing?months=${months}` })}`);
        return;
      }
      window.location.assign((await api<{ url: string }>("/checkouts", { method: "POST", body: { plan, months } })).url);
    } catch (e) {
      setFailed(e instanceof ApiError && e.status !== 502 && e.status !== 503 ? say(e) : t.failed);
      setBusy(false);
    }
  };
  return (
    <>
      <Button size="lg" variant={plan === "plus" ? "primary" : "ink"} disabled={busy} onClick={buy} className="w-full">
        {busy && <CircleNotch aria-hidden className="animate-spin motion-reduce:animate-none" />}
        {busy ? t.opening : t.get(t.cards[plan].name)}
      </Button>
      {failed && (
        <p role="alert" className="mt-3 text-[14px] leading-snug text-error-text">
          {failed}
        </p>
      )}
    </>
  );
}

// thirty small pages, filled in one after the other as they come into view
function Pages({ filled, fur }: { filled: number; fur: string }) {
  const still = useStill();
  return (
    <div aria-hidden className="mt-4 grid grid-cols-15 gap-1">
      {Array.from({ length: 30 }, (_, i) => (
        <span key={i} className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-ink/10">
          {i < filled && (
            <motion.span
              className="absolute inset-0 rounded-[3px]"
              style={{ backgroundColor: fur }}
              initial={still ? false : { opacity: 0, scale: 0.4 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, ease, delay: i * 0.02 }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

// The plan for groups. No company would buy this, but a school might: so it speaks to schools, and there's no "sales",
// only our inbox.
function Campus({ t }: { t: T["campus"] }) {
  return (
    <Reveal as="section" className="mt-4 lg:mt-5">
      <div className="grid rounded-[28px] bg-mint grid-cols-1 gap-8 p-6 sm:p-8 lg:min-h-64 lg:grid-cols-3 lg:gap-5">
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

// A price whose changed figures roll, like a meter; read out whole (once: the small copy stays quiet)
function Rolling({ value, small = false }: { value: string; small?: boolean }) {
  const still = useStill();
  return (
    <span className={`font-heading leading-none tracking-[-0.03em] tabular-nums ${small ? "text-[22px]" : "text-[clamp(2.6rem,4vw,3.5rem)]"}`}>
      <span className="sr-only" aria-live={small ? undefined : "polite"}>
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
