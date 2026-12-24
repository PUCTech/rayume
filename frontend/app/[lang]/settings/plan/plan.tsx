"use client";

import { planDay, say, type MyPlan, type Payment } from "@/lib/api";
import { ButtonLink } from "@/components/site";
import { copy, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import { legal } from "../../legal/info";
import { brl } from "../../pricing/plans";
import { usePlan } from "../../resumes/store";
import { SettingsHeader, group, settingsMain } from "../frame";

const names = { plus: "Plus", pro: "Pro" };
const text = copy({
  en: {
    title: "Plan",
    lead: "What you have, what's left this month and what you paid.",
    free: "Free",
    ends: (day: string) => `Until ${day}. It doesn't renew.`,
    freeHint: "Every feature, for as long as you need.",
    next: (plan: string, day: string) => `Then ${plan}, until ${day}.`,
    then: "After that you're back on Free, and everything you made stays.",
    used: "Tailored this month",
    chat: "Chat messages this month",
    chatCounts: "Each message Rayume answers on the home page counts as one, however many searches it takes.",
    of: (used: number, limit: number) => `${used} of ${limit}`,
    left: (n: number, day: string) => `${n} left. The count starts again on ${day}.`,
    counts: "Only resumes written by Rayume's AI count, when they succeed. Edits, changes you ask for on a resume, downloads and your own AI never do.",
    add: "Add months",
    see: "See the plans",
    off: "Rayume is free today, with no monthly limit.",
    payments: "Payments",
    none: "No payments yet.",
    months: (n: number) => (n === 1 ? "1 month" : `${n} months`),
    status: { paid: "Paid", processing: "Processing", refunded: "Refunded", disputed: "Contested at the bank", pending: "", failed: "", expired: "" },
    cancel: "Changed your mind? Within 7 days of paying, write to us from your account's email and you get all of it back:",
    subject: "Cancel my plan",
  },
  "pt-BR": {
    title: "Plano",
    lead: "O que você tem, o que resta neste mês e o que pagou.",
    free: "Grátis",
    ends: (day: string) => `Até ${day}. Não renova.`,
    freeHint: "Todas as funções, pelo tempo que precisar.",
    next: (plan: string, day: string) => `Depois, ${plan} até ${day}.`,
    then: "Quando acabar, você volta para o Grátis, e tudo o que fez continua aqui.",
    used: "Adaptados neste mês",
    chat: "Mensagens no chat neste mês",
    chatCounts: "Cada mensagem que o Rayume responde na página inicial conta como uma, não importa quantas buscas ele faça.",
    of: (used: number, limit: number) => `${used} de ${limit}`,
    left: (n: number, day: string) => `${n === 1 ? "Resta 1" : `Restam ${n}`}. A contagem recomeça em ${day}.`,
    counts: "Só contam os currículos que a IA do Rayume escreve, quando dá certo. Edições, mudanças que você pede em um currículo, downloads e a sua própria IA nunca contam.",
    add: "Adicionar meses",
    see: "Ver os planos",
    off: "O Rayume é grátis hoje, sem limite mensal.",
    payments: "Pagamentos",
    none: "Nenhum pagamento ainda.",
    months: (n: number) => (n === 1 ? "1 mês" : `${n} meses`),
    status: { paid: "Pago", processing: "Processando", refunded: "Devolvido", disputed: "Contestado no banco", pending: "", failed: "", expired: "" },
    cancel: "Mudou de ideia? Até 7 dias depois de pagar, escreva para a gente pelo email da sua conta e receba tudo de volta:",
    subject: "Cancelar meu plano",
  },
});
type T = (typeof text)["en"];

const card = "rounded-2xl bg-surface p-5 shadow-card sm:p-6";
const quiet = "text-[14px] leading-relaxed text-ink/70";

// /settings/plan: the plan and when it ends, the month's count, and past payments
export function PlanPage() {
  const lang = useLang();
  const t = text[lang];
  const { data, error } = usePlan();
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} lead={t.lead} />
      <main className={settingsMain}>
        {data ? <Loaded plan={data} t={t} lang={lang} /> : error ? <p role="alert" className="text-[15px] text-error-text">{say(error, lang)}</p> : <Loading />}
      </main>
    </div>
  );
}

function Loaded({ plan, t, lang }: { plan: MyPlan; t: T; lang: Lang }) {
  const [now, next] = plan.periods;
  const payments = plan.payments.length > 0;
  return (
    <div className="grid gap-4 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <h2 className="font-heading text-[26px] leading-tight tracking-[-0.01em]">{now ? names[now.plan] : t.free}</h2>
            <p className={`mt-1 max-w-[44ch] ${quiet}`}>
              {now ? t.ends(planDay(now.until, lang, true)) : plan.on_sale ? t.freeHint : t.off}
              {next && <> {t.next(names[next.plan], planDay(next.until, lang, true))}</>}
              {now && <> {t.then}</>}
            </p>
          </div>
          {plan.on_sale && (
            <ButtonLink href="/pricing" variant={now ? "secondary" : "primary"}>
              {now ? t.add : t.see}
            </ButtonLink>
          )}
        </div>
        <Used id="used" title={t.used} counts={t.counts} count={plan} resets={plan.resets_at} t={t} lang={lang} />
        <Used id="chat" title={t.chat} counts={t.chatCounts} count={plan.chat} resets={plan.resets_at} t={t} lang={lang} />
      </section>

      {(plan.on_sale || payments) && (
        <section aria-labelledby="payments" className="mt-4">
          <h2 id="payments" className="text-[15px] font-medium">{t.payments}</h2>
          {payments ? (
            <>
              <ul className={`mt-3 ${group}`}>
                {plan.payments.map((p) => (
                  <Row key={p.public_id} p={p} t={t} lang={lang} />
                ))}
              </ul>
              <p className={`mt-4 max-w-[62ch] ${quiet}`}>
                {t.cancel}{" "}
                <a href={`mailto:${legal.contact}?subject=${encodeURIComponent(t.subject)}`} className="whitespace-nowrap text-accent-text underline underline-offset-2">
                  {legal.contact}
                </a>
              </p>
            </>
          ) : (
            <p className={`mt-2 ${quiet}`}>{t.none}</p>
          )}
        </section>
      )}
    </div>
  );
}

function Used({ id, title, counts, count: { limit, used, left }, resets, t, lang }: { id: string; title: string; counts: string; count: MyPlan["chat"]; resets: string; t: T; lang: Lang }) {
  if (limit === null || left === null) return null;
  return (
    <div className="mt-6 border-t border-ink/10 pt-5">
      <div className="flex items-baseline justify-between gap-4 text-[15px]">
        <h3 id={id} className="font-medium">{title}</h3>
        <p className="shrink-0 tabular-nums">{t.of(used, limit)}</p>
      </div>
      <div role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full origin-left rounded-full bg-accent-deep transition-transform duration-700 ease-out motion-reduce:transition-none starting:scale-x-0" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
      </div>
      <p className={`mt-3 ${quiet}`}>{t.left(left, planDay(resets, lang))}</p>
      <p className={`mt-1 max-w-[62ch] ${quiet}`}>{counts}</p>
    </div>
  );
}

const Row = ({ p, t, lang }: { p: Payment; t: T; lang: Lang }) => (
  <li className="flex items-center justify-between gap-4 px-4 py-3.5">
    <span>
      <span className="block text-[15px] font-medium leading-[22px]">
        {names[p.plan]}, {t.months(p.months)}
      </span>
      <span className="mt-0.5 block text-[13px] text-ink/70">{planDay(p.paid_at ?? p.created_at, lang, true)}</span>
    </span>
    <span className="text-right">
      <span className="block text-[15px] tabular-nums leading-[22px]">{brl(p.amount)}</span>
      <span className="mt-0.5 block text-[13px] text-ink/70">{t.status[p.status]}</span>
    </span>
  </li>
);

const bone = "animate-pulse rounded-full bg-mist motion-reduce:animate-none";
const Loading = () => (
  <div aria-busy className={card}>
    <div className={`h-7 w-24 ${bone}`} />
    <div className={`mt-3 h-3.5 w-64 max-w-full ${bone}`} />
    <div className="mt-6 border-t border-ink/10 pt-5">
      <div className={`h-3.5 w-40 ${bone}`} />
      <div className={`mt-4 h-2 w-full ${bone}`} />
      <div className={`mt-4 h-3.5 w-56 max-w-full ${bone}`} />
    </div>
  </div>
);
