"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, ButtonLink, Container, Reveal, ease, pageTitle, useStill } from "@/components/site";
import { Briefcase, ChartBar, Check, CheckCircle, CircleNotch, EnvelopeSimple, FileText, Microphone, PencilSimple, Plugs, Sparkle, Stack } from "@/components/icons";
import { api, say } from "@/lib/api";
import { ApiError, currentUser } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { legal } from "../legal/info";
import { MONTHS, brl, monthly, plans, saved, total, type Plan } from "./plans";
import { Ladder } from "./ladder";
import { Months } from "./months";
import { PageSky } from "../page-sky";

type Card = { name: string; who: string; base?: string; has: string[]; planned: string[] };
const text = copy({
  en: {
    title: "Pay for the months you're\u00a0looking.",
    lead: "Then stop, because you got the job. Rayume is free today and the paid plans aren't on sale yet. This is what we plan to charge.",
    leadOnSale: "Then stop, because you got the job. You pay once, and nothing renews by itself.",
    left: "Payment cancelled. You haven't been charged.",
    legend: "How many months will you be looking?",
    month: (n: number): string => (n === 1 ? "month" : "months"),
    perMonth: "a month",
    zero: "Free, for as long as you need",
    once: (sum: string) => `${sum}, paid once`,
    save: (sum: string) => `You save ${sum}`,
    resumes: "resumes tailored by Rayume every month",
    chat: "chat messages every month, with web search",
    pace: { free: "Two or three a week", plus: "About three a day", pro: "About ten a day" },
    pick: "Our pick",
    was: "Price for one month:",
    planned: "Planned",
    start: "Start free",
    soon: "Not on sale yet",
    get: (name: string, sum: string) => `Get ${name} for ${sum}`,
    opening: "Opening Stripe",
    fine: "One payment in reais, on Stripe's page. Cancel within 7 days and get all of it back.",
    terms: "Terms",
    seller: "Sold by",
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
    left: "Pagamento cancelado. Nenhum valor foi cobrado.",
    legend: "Por quantos meses você vai procurar?",
    month: (n: number): string => (n === 1 ? "mês" : "meses"),
    perMonth: "por mês",
    zero: "Grátis, pelo tempo que precisar",
    once: (sum: string) => `${sum}, pago uma vez`,
    save: (sum: string) => `Você economiza ${sum}`,
    resumes: "currículos adaptados pelo Rayume por mês",
    chat: "mensagens no chat por mês, com busca na web",
    pace: { free: "Dois ou três por semana", plus: "Uns três por dia", pro: "Uns dez por dia" },
    pick: "Nossa sugestão",
    was: "Preço de um mês só:",
    planned: "Planejado",
    start: "Começar grátis",
    soon: "Ainda não está à venda",
    get: (name: string, sum: string) => `Comprar o ${name} por ${sum}`,
    opening: "Abrindo a Stripe",
    fine: "Um pagamento só, em reais, na página da Stripe. Cancele em até 7 dias e receba tudo de volta.",
    terms: "Termos",
    seller: "Vendido por",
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

export function Pricing({ onSale, seller }: { onSale: boolean; seller?: string }) {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  const [left, setLeft] = useState(false);
  // back from signing in on the way to a payment, or from Stripe without paying
  useEffect(() => {
    const url = new URL(location.href);
    const asked = Number(url.searchParams.get("months"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is prerendered, so the address is only known here
    if (MONTHS.some((n) => n === asked)) setMonths(asked);
    if (!url.searchParams.has("left")) return;
    setLeft(true);
    url.searchParams.delete("left");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  return (
    <>
      <section className="relative isolate">
        <PageSky className="top-0! h-[46rem]!" />
        <Container className="pt-22 lg:pt-30">
          <h1 className={`${pageTitle} max-w-[17ch] motion-safe:animate-rise lg:max-w-none`}>{t.title}</h1>
          <p className="mt-3 max-w-[60ch] text-[15px] leading-normal text-ink/80 motion-safe:animate-rise sm:text-[18px] lg:mt-4" style={{ animationDelay: "0.12s" }}>
            {onSale ? t.leadOnSale : t.lead}
          </p>
          <div role="status">
            {left && (
              <p className="mt-5 flex w-fit items-start gap-2.5 rounded-2xl bg-surface px-4 py-2.5 text-[15px] leading-snug shadow-card motion-safe:animate-rise">
                <CheckCircle aria-hidden weight="fill" className="mt-px size-4.5 shrink-0 text-success" />
                {t.left}
              </p>
            )}
          </div>
        </Container>
        <Container className="mt-5 sm:mt-8 lg:mt-10">
          <div className="overflow-hidden rounded-2xl bg-surface shadow-float">
            <div className="border-b border-ink/10 p-4 sm:px-8 sm:py-5 lg:pr-5">
              <Months legend={t.legend} label={(n) => `${n} ${t.month(n)}`} months={months} pick={setMonths} />
              <Prices t={t} months={months} />
            </div>
            <div className="grid grid-cols-1 divide-y divide-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {(Object.keys(plans) as Plan[]).map((plan) => (
                <Tier key={plan} plan={plan} months={months} t={t} onSale={onSale} />
              ))}
            </div>
          </div>
          {onSale && (
            <p className="mt-5 text-center text-[14px] text-ink/70">
              {t.fine}{" "}
              <Link href="/legal/terms#plans" className="text-accent-text underline underline-offset-2">
                {t.terms}
              </Link>
              {seller && <span className="mt-1 block">{t.seller} {seller}</span>}
            </p>
          )}
          <Campus t={t.campus} />
        </Container>
      </section>
      <Ladder months={months} />
    </>
  );
}

// Where the plans stack, a row of the three prices sits under the lengths, so all of them are on the first screen.
function Prices({ t, months }: { t: T; months: number }) {
  return (
    <ul className="mt-4 grid grid-cols-3 divide-x divide-ink/10 text-center lg:hidden">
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
  );
}

// an icon for each line of a plan's list, in the order of the copy
const looks = {
  free: [FileText, Briefcase, PencilSimple, Plugs],
  plus: [Briefcase, ChartBar],
  pro: [Stack, Microphone, EnvelopeSimple],
} as const;

// One column of the ruled sheet the three plans share: the price and its button, then what you get,
// led by the two numbers that differ between plans.
function Tier({ plan, months, t, onSale }: { plan: Plan; months: number; t: T; onSale: boolean }) {
  const lang = useLang();
  const c = t.cards[plan];
  const free = plan === "free";
  const ours = plan === "plus";
  const off = saved(plan, months);
  const icons = looks[plan];
  const lines = free ? c.has : c.planned;
  return (
    <section id={plan} aria-labelledby={`plan-${plan}`} className={`relative flex scroll-mt-28 flex-col ${ours ? "bg-tint" : ""}`}>
      <div className="p-6 sm:p-8 sm:pb-7">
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
            <p className="grid h-12 w-full place-items-center rounded-full border border-ink/10 text-[14px] text-ink/70">{t.soon}</p>
          )}
        </div>
      </div>

      <div className="mx-6 flex-1 border-t border-ink/10 pb-8 pt-7 sm:mx-8">
        <p className="text-[17px] font-medium leading-snug">
          <span className="tabular-nums">{plans[plan].resumes}</span> {t.resumes}
        </p>
        <p className="mt-1 text-[15px] text-ink/70">{t.pace[plan]}</p>
        <p className="mt-4 text-[17px] font-medium leading-snug">
          <span className="tabular-nums">{plans[plan].chat.toLocaleString(lang)}</span> {t.chat}
        </p>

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
        {busy ? t.opening : t.get(t.cards[plan].name, brl(total(plan, months)))}
      </Button>
      {failed && (
        <p role="alert" className="mt-3 text-[14px] leading-snug text-error-text">
          {failed}
        </p>
      )}
    </>
  );
}

// The plan for groups. No company would buy this, but a school might: so it speaks to schools, and there's no "sales",
// only our inbox.
function Campus({ t }: { t: T["campus"] }) {
  return (
    <Reveal as="section" className="mt-4 lg:mt-5">
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-ink/10 bg-surface p-6 sm:p-8 lg:grid-cols-3 lg:gap-0">
        <div>
          <h2 className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{t.name}</h2>
          <p className="mt-1 max-w-[36ch] text-[15px] leading-relaxed text-ink/70">{t.who}</p>
        </div>
        <ul className="space-y-3 text-[15px] leading-snug max-lg:order-3 lg:pl-8 lg:pr-4">
          {t.has.map((line) => (
            <li key={line} className="flex gap-3">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-text" />
              {line}
            </li>
          ))}
        </ul>
        <div className="max-lg:order-2 lg:pl-8">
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
