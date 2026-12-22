"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleNotch } from "@/components/icons";
import { ButtonLink, Container } from "@/components/site";
import { ApiError, currentUser } from "@/lib/auth";
import { api, type Payment as Row } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { legal } from "../../legal/info";

type State = "waiting" | "slow" | "processing" | "paid" | "cancelled" | "failed" | "gone";
type Words = { title: string; body: string; cta?: [label: string, href: string] };

const text = copy<{ again: string; states: Record<State, Words> }>({
  en: {
    again: "Something wrong with a payment? Write to",
    states: {
      waiting: { title: "Confirming your payment", body: "Stripe is telling us it went through. This takes a few seconds." },
      slow: { title: "Still waiting for Stripe", body: "You can close this page. If the payment went through, your plan starts by itself as soon as Stripe tells us.", cta: ["See your plan", "/settings/plan"] },
      processing: { title: "Your payment is on its way", body: "The bank hasn't confirmed it yet. Your plan starts by itself when it does.", cta: ["See your plan", "/settings/plan"] },
      paid: { title: "Paid. Good luck out there.", body: "Your plan is on. Nothing renews by itself, and everything you make stays when it ends.", cta: ["Tailor a resume", "/resumes/new?choose"] },
      cancelled: { title: "Nothing was charged", body: "You left before paying, so your plan stays as it was.", cta: ["Back to the plans", "/pricing"] },
      failed: { title: "The payment didn't go through", body: "Nothing was charged. You can try again, or pay another way.", cta: ["Back to the plans", "/pricing"] },
      gone: { title: "We can't find that payment", body: "It may belong to another account. Your own payments are on your Plan page.", cta: ["See your plan", "/settings/plan"] },
    },
  },
  "pt-BR": {
    again: "Algum problema com um pagamento? Escreva para",
    states: {
      waiting: { title: "Confirmando seu pagamento", body: "A Stripe está avisando a gente que deu certo. Leva alguns segundos." },
      slow: { title: "Ainda esperando a Stripe", body: "Pode fechar esta página. Se o pagamento foi feito, seu plano começa sozinho assim que a Stripe avisar.", cta: ["Ver seu plano", "/settings/plan"] },
      processing: { title: "Seu pagamento está a caminho", body: "O banco ainda não confirmou. Seu plano começa sozinho quando isso acontecer.", cta: ["Ver seu plano", "/settings/plan"] },
      paid: { title: "Pago. Boa sorte nas vagas.", body: "Seu plano está ativo. Nada renova sozinho, e tudo o que você fizer continua aqui quando acabar.", cta: ["Adaptar um currículo", "/resumes/new?choose"] },
      cancelled: { title: "Nada foi cobrado", body: "Você saiu antes de pagar, então seu plano continua como estava.", cta: ["Voltar aos planos", "/pricing"] },
      failed: { title: "O pagamento não deu certo", body: "Nada foi cobrado. Você pode tentar de novo ou pagar de outro jeito.", cta: ["Voltar aos planos", "/pricing"] },
      gone: { title: "Não encontramos esse pagamento", body: "Ele pode ser de outra conta. Os seus pagamentos ficam na página Plano.", cta: ["Ver seu plano", "/settings/plan"] },
    },
  },
});

const rays: Partial<Record<State, string>> = { paid: "zeca", cancelled: "pipa", failed: "pipa", gone: "pipa" };
const EVERY = 2000;
const TRIES = 30;

// Where Stripe sends the browser back. It only asks the API what became of the payment, and gives nothing: the plan
// starts when Stripe's webhook reaches the API, which can be before or after this page opens.
export function Payment() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const left = params.has("cancelled");
  const [state, setState] = useState<State>("waiting");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    const ask = async (tries: number) => {
      const next = await read(id, left);
      if (gone) return;
      if (next !== "waiting") setState(next);
      else if (tries >= TRIES) setState("slow");
      if (next === "waiting") timer = setTimeout(() => ask(tries + 1), tries < TRIES ? EVERY : EVERY * 10);
    };
    void ask(1);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [id, left]);
  return <PaymentFrame state={state} />;
}

async function read(id: string, left: boolean): Promise<State> {
  try {
    if (!(await currentUser())) {
      window.location.replace(`/login?${new URLSearchParams({ redirect_to: location.pathname + location.search })}`);
      return "waiting";
    }
    const { status } = await api<Row>(`/payments/${encodeURIComponent(id)}`);
    if (status === "pending") return left ? "cancelled" : "waiting";
    if (status === "processing" || status === "paid") return status;
    if (status === "failed" || status === "expired") return "failed";
    window.location.replace("/settings/plan"); // refunded or contested since: that page says which
    return "waiting";
  } catch (e) {
    return e instanceof ApiError && e.status === 404 ? "gone" : "waiting";
  }
}

export function PaymentFrame({ state }: { state: State }) {
  const t = text[useLang()];
  const { title, body, cta } = t.states[state];
  const busy = state === "waiting" || state === "slow" || state === "processing";
  return (
    <section aria-busy={state === "waiting"} className="grid min-h-[80svh] place-items-center bg-[linear-gradient(to_bottom,var(--color-water-top)_8%,var(--color-paper)_90%)] py-28">
      <Container className="text-center">
        <div key={state} role="status" className="motion-safe:animate-rise">
          {busy ? (
            <span className="mx-auto grid size-24 place-items-center rounded-full bg-surface shadow-card">
              <CircleNotch aria-hidden className="size-7 animate-spin text-accent-deep motion-reduce:animate-none" />
            </span>
          ) : (
            <Image src={`/pricing/${rays[state]}.png`} alt="" width={320} height={320} sizes="144px" className="mx-auto size-36" />
          )}
          <h1 className="mx-auto mt-6 max-w-[18ch] font-heading text-[clamp(2rem,9vw,2.6rem)] leading-[1.05] tracking-[-0.02em] sm:text-[clamp(2.6rem,4.4vw,3.25rem)]">{title}</h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink/80">{body}</p>
        </div>
        <div className="mt-8 min-h-12">
          {cta && (
            <ButtonLink href={cta[1]} size="lg">
              {cta[0]}
            </ButtonLink>
          )}
        </div>
        <p className="mx-auto mt-6 max-w-[40ch] text-[14px] text-ink/70">
          {t.again}{" "}
          <a href={`mailto:${legal.contact}`} className="whitespace-nowrap text-accent-text underline underline-offset-2">
            {legal.contact}
          </a>
        </p>
      </Container>
    </section>
  );
}
