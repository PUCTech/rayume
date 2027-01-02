"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, ButtonLink, Container, Reveal, ease, pageTitle, useStill } from "@/components/site";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Briefcase, ChartBar, Check, CheckCircle, CircleNotch, EnvelopeSimple, FileText, Microphone, PencilSimple, Plugs, Sparkle, Stack } from "@/components/icons";
import { api, planDay, say, type MyPlan } from "@/lib/api";
import { ApiError, currentUser } from "@/lib/auth";
import { useLang } from "../lang";
import { legal } from "../legal/info";
import { LEAST, MONTHS, money, plans, prices, saved, total, type Currency, type Plan } from "./plans";
import { Ladder } from "./ladder";
import { Months } from "./months";
import { PageSky } from "../page-sky";
import { pricing as text } from "./words";


type T = (typeof text)["en"];

// The plan of whoever is signed in: undefined while it's read, null for a visitor or when it can't be read
function useMine(onSale: boolean) {
  const [mine, setMine] = useState<MyPlan | null>();
  useEffect(() => {
    if (!onSale) return;
    let gone = false;
    currentUser()
      .then((user) => (user ? api<MyPlan>("/me/plan") : null))
      .catch(() => null)
      .then((plan) => !gone && setMine(plan));
    return () => {
      gone = true;
    };
  }, [onSale]);
  return mine;
}

// What someone pays for these months: added ones are priced with those they have, and what's left of Plus comes off Pro
function offer(plan: Plan, months: number, currency: Currency, mine?: MyPlan | null) {
  const had = mine?.periods.find((p) => p.plan === plan)?.months ?? 0;
  const full = total(plan, months, currency, had);
  const credit = plan === "pro" ? Math.min(mine?.credit ?? 0, full - LEAST) : 0;
  return { sum: full - credit, each: Math.round((full - credit) / months), credit, off: saved(plan, months, currency, had) };
}

export function Pricing({ onSale, seller, region }: { onSale: boolean; seller: string; region: Promise<Currency> }) {
  const t = text[useLang()];
  const [months, setMonths] = useState(3);
  const [left, setLeft] = useState(false);
  const mine = useMine(onSale);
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
          <Suspense fallback={<Skeleton className="h-[98rem] rounded-2xl sm:h-[92rem] lg:h-[45rem]" />}>
            <Sheet t={t} months={months} pick={setMonths} onSale={onSale} mine={mine} region={region} />
          </Suspense>
          {onSale && (
            <p className="mt-5 text-center text-[14px] text-ink/70">
              {t.fine}{" "}
              <Link href="/legal/terms#plans" className="text-accent-text underline underline-offset-2">
                {t.terms}
              </Link>
              <span className="mt-1 block">{t.seller} {seller}</span>
            </p>
          )}
          <Campus t={t.campus} />
        </Container>
      </section>
      <Suspense fallback={<Container className="py-20 lg:py-28"><Skeleton className="h-[40rem] rounded-2xl lg:h-96" /></Container>}>
        <List months={months} mine={mine} region={region} />
      </Suspense>
    </>
  );
}

const useCurrency = (region: Promise<Currency>, mine?: MyPlan | null) => {
  const here = use(region);
  return mine?.currency ?? here;
};

function List({ months, mine, region }: { months: number; mine?: MyPlan | null; region: Promise<Currency> }) {
  return <Ladder months={months} currency={useCurrency(region, mine)} />;
}

function Sheet({ t, months, pick, onSale, mine, region }: { t: T; months: number; pick: (n: number) => void; onSale: boolean; mine?: MyPlan | null; region: Promise<Currency> }) {
  const currency = useCurrency(region, mine);
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-float">
      <div className="border-b border-ink/10 p-4 sm:px-8 sm:py-5 lg:pr-5">
        <Months legend={t.legend} label={(n) => `${n} ${t.month(n)}`} months={months} pick={pick} />
        <Prices t={t} months={months} mine={mine} currency={currency} />
      </div>
      <div className="grid grid-cols-1 divide-y divide-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {(Object.keys(plans) as Plan[]).map((plan) => (
          <Tier key={plan} plan={plan} months={months} t={t} onSale={onSale} mine={mine} currency={currency} />
        ))}
      </div>
    </div>
  );
}

// Where the plans stack, a row of the three prices sits under the lengths, so all of them are on the first screen.
function Prices({ t, months, mine, currency }: { t: T; months: number; mine?: MyPlan | null; currency: Currency }) {
  const lang = useLang();
  return (
    <ul className="mt-4 grid grid-cols-3 divide-x divide-ink/10 text-center lg:hidden">
      {(Object.keys(plans) as Plan[]).map((plan) => {
        const { each, credit } = offer(plan, months, currency, mine);
        return (
          <li key={plan}>
            <a href={`#${plan}`} className="block rounded-xl outline-accent focus-visible:outline-2">
              <span className="block text-[13px] text-ink/70">{t.cards[plan].name}</span>
              <Rolling value={money(each, currency, lang)} small tone={credit > 0 ? "text-success-text" : ""} />
              <span className="block text-[12px] text-ink/70">{plan === "free" ? "\u00a0" : t.perMonth}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

// an icon for each line of a plan's list, in the order of the copy
const looks = {
  free: [FileText, Briefcase, PencilSimple, Plugs],
  plus: [Bell, ChartBar],
  pro: [Stack, Microphone, EnvelopeSimple],
} as const;

// where a button would be, when there is nothing to press
const still = "grid h-12 w-full place-items-center rounded-full border border-ink/10 bg-ink/5 text-[14px] text-ink/70";

// One column of the ruled sheet the three plans share: the price and its button, then what you get,
// led by the two numbers that differ between plans.
function Tier({ plan, months, t, onSale, mine, currency }: { plan: Plan; months: number; t: T; onSale: boolean; mine?: MyPlan | null; currency: Currency }) {
  const lang = useLang();
  const show = (cents: number) => money(cents, currency, lang);
  const c = t.cards[plan];
  const free = plan === "free";
  // whoever has Plus is pointed at Pro
  const ours = plan === (mine && mine.plan !== "free" ? "pro" : "plus");
  const order = Object.keys(plans);
  const current = mine?.plan === plan;
  const included = !!mine && order.indexOf(plan) < order.indexOf(mine.plan);
  const { each, credit, off, ...paid } = offer(plan, months, currency, mine);
  const sum = show(paid.sum);
  const list = (lines: string[], from: number, planned = false) => (
    <ul className={`${free ? "mt-6" : "mt-3"} ${planned ? "text-ink/80" : ""} space-y-3 text-[15px] leading-snug`}>
      {lines.map((line, i) => {
        const Icon = looks[plan][from + i];
        return (
          <li key={line} className="flex gap-3">
            <Icon aria-hidden className={`mt-px size-4.5 shrink-0 ${planned ? "text-ink/55" : "text-accent-text"}`} />
            {line}
          </li>
        );
      })}
    </ul>
  );
  return (
    <section id={plan} aria-labelledby={`plan-${plan}`} className={`relative flex scroll-mt-28 flex-col transition-colors duration-300 ${ours ? "bg-tint" : ""}`}>
      <div className="p-6 sm:p-8 sm:pb-7">
        <h2 id={`plan-${plan}`} className="flex items-center gap-2.5 font-heading text-[26px] leading-tight tracking-[-0.01em]">
          {c.name}
          {current ? (
            <span className="rounded-full bg-success/15 px-2.5 py-1 font-sans text-[12px] font-medium leading-none tracking-normal text-success-text">{t.yours}</span>
          ) : (
            ours && !included && <span className="rounded-full bg-accent-deep px-2.5 py-1 font-sans text-[12px] font-medium leading-none tracking-normal text-white">{t.pick}</span>
          )}
        </h2>
        <p className="mt-1 text-[15px] text-ink/70">{current && !free ? t.until(planDay(mine.periods[0].until, lang, true)) : plan === "pro" && mine?.plan === "plus" ? t.more(plans.pro.resumes / plans.plus.resumes) : c.who}</p>

        <div className="mt-3 flex h-16 items-center gap-2.5">
          <Rolling value={show(each)} tone={credit > 0 ? "text-success-text" : ""} />
          {!free && (
            <p className="text-[14px] leading-tight text-ink/70">
              {each < prices[plan][currency].base && (
                <span className={`block ${credit > 0 ? "text-[18px]" : ""}`}>
                  <span className="sr-only">{t.was} </span>
                  <s>{show(prices[plan][currency].base)}</s>
                </span>
              )}
              {t.perMonth}
            </p>
          )}
        </div>
        <p className="mt-2 text-[14px] text-ink/70">{free ? t.zero : `${months} ${t.month(months)}: ${t.once(sum)}`}</p>
        {/* the line stays when there's nothing to save, so the buttons keep still and level */}
        <p className="mt-1 flex min-h-7 items-center text-[14px] font-medium text-success-text max-lg:empty:hidden">
          {credit > 0 ? <span className="rounded-full bg-success/15 px-3 py-1 leading-5">{t.credit(show(credit))}</span> : off > 0 && t.save(show(off))}
        </p>

        <div className="mt-5">
          {included || (free && current) ? (
            <p className={still}>{included ? t.included(t.cards[mine.plan].name) : t.yours}</p>
          ) : free ? (
            <>
              <div className="in-data-signed-in:hidden">
                <ButtonLink href="/signup" size="lg" className="w-full">
                  {t.start}
                </ButtonLink>
              </div>
              <div className="hidden in-data-signed-in:block">
                <ButtonLink href="/home" size="lg" variant="secondary" className="w-full">
                  {t.open}
                </ButtonLink>
              </div>
            </>
          ) : onSale ? (
            <>
              {/* signed in, what the button says waits for the plan */}
              {mine === undefined && <span aria-hidden className="bone hidden h-12 rounded-full bg-mist in-data-signed-in:block" />}
              <div className={mine === undefined ? "in-data-signed-in:hidden" : ""}>
                <Buy
                  plan={plan}
                  months={months}
                  currency={currency}
                  label={current ? t.add(months, sum) : credit > 0 || mine?.plan === "plus" ? t.upgrade(sum) : t.get(c.name, sum)}
                  variant={current ? "secondary" : ours ? "primary" : "ink"}
                  t={t}
                />
              </div>
            </>
          ) : (
            <p className={still}>{t.soon}</p>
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
        {c.has.length > 0 && list(c.has, 0)}
        {c.planned.length > 0 && (
          <>
            <h3 className="mt-5 flex items-center gap-1.5 border-t border-ink/10 pt-5 text-[14px] text-ink/70">
              <Sparkle aria-hidden className="size-3.5" />
              {t.planned}
            </h3>
            {list(c.planned, c.has.length, true)}
          </>
        )}
      </div>
    </section>
  );
}

// To Stripe's page, by way of signing in for a visitor. The API sets the price: only the plan, the months
// and the currency shown are sent.
function Buy({ plan, months, currency, label, variant, t }: { plan: Plan; months: number; currency: Currency; label: string; variant: "primary" | "secondary" | "ink"; t: T }) {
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
      window.location.assign((await api<{ url: string }>("/checkouts", { method: "POST", body: { plan, months, currency } })).url);
    } catch (e) {
      setFailed(e instanceof ApiError && e.status !== 502 && e.status !== 503 ? say(e) : t.failed);
      setBusy(false);
    }
  };
  return (
    <>
      <Button size="lg" variant={variant} disabled={busy} onClick={buy} className="w-full">
        {busy && <CircleNotch aria-hidden className="animate-spin motion-reduce:animate-none" />}
        {busy ? t.opening : label}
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
function Rolling({ value, small = false, tone = "" }: { value: string; small?: boolean; tone?: string }) {
  const still = useStill();
  return (
    <span className={`font-heading leading-none tracking-[-0.03em] tabular-nums ${small ? "text-[22px] max-[359px]:text-[17px]" : "text-[clamp(2.6rem,4vw,3.5rem)]"} ${tone}`}>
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
