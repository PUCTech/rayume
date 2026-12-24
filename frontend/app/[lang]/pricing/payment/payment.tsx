"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CircleNotch } from "@/components/icons";
import { ButtonLink, Container, ease, useStill } from "@/components/site";
import { ApiError, currentUser } from "@/lib/auth";
import { api, type Payment as Row } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { StageCanvas } from "../../(home)/stage-canvas";
import { useLang } from "../../lang";
import { legal } from "../../legal/info";

type State = "waiting" | "slow" | "processing" | "paid" | "failed" | "gone";
type Words = { title: string; body: string; cta?: [label: string, href: string] };

const text = copy<{ again: string; states: Record<State, Words> }>({
  en: {
    again: "Need help with a payment? Write to",
    states: {
      waiting: { title: "Confirming your payment", body: "This usually takes a few seconds." },
      slow: { title: "We're still confirming your payment", body: "It's taking longer than usual. You can close this page: your plan starts automatically once the payment is confirmed.", cta: ["See my plan", "/settings/plan"] },
      processing: { title: "Your payment is being processed", body: "Your bank hasn't confirmed it yet. Your plan starts automatically once it does.", cta: ["See my plan", "/settings/plan"] },
      paid: { title: "Payment confirmed", body: "Thank you. Your plan is active, and we're taking you to Rayume." },
      failed: { title: "We couldn't complete your payment", body: "You haven't been charged. Please try again or choose another payment method.", cta: ["Back to plans", "/pricing"] },
      gone: { title: "We couldn't find this payment", body: "It may belong to another account. You can see your payments on your plan page.", cta: ["See my plan", "/settings/plan"] },
    },
  },
  "pt-BR": {
    again: "Precisa de ajuda com um pagamento? Escreva para",
    states: {
      waiting: { title: "Confirmando seu pagamento", body: "Isso costuma levar alguns segundos." },
      slow: { title: "Ainda estamos confirmando seu pagamento", body: "Está demorando mais que o normal. Você pode fechar esta página: seu plano começa automaticamente quando o pagamento for confirmado.", cta: ["Ver meu plano", "/settings/plan"] },
      processing: { title: "Seu pagamento está em processamento", body: "O banco ainda não confirmou. Seu plano começa automaticamente assim que isso acontecer.", cta: ["Ver meu plano", "/settings/plan"] },
      paid: { title: "Pagamento confirmado", body: "Agradecemos a sua compra. Seu plano está ativo, e já vamos levar você ao Rayume." },
      failed: { title: "Não foi possível concluir o pagamento", body: "Nenhum valor foi cobrado. Tente de novo ou escolha outra forma de pagamento.", cta: ["Voltar aos planos", "/pricing"] },
      gone: { title: "Não encontramos este pagamento", body: "Ele pode ser de outra conta. Você pode ver seus pagamentos na página do seu plano.", cta: ["Ver meu plano", "/settings/plan"] },
    },
  },
});

const EVERY = 2000;
const TRIES = 30;
const CHEER = 3200;
const LOAD = 2500;

// Where Stripe sends the browser back. It only asks the API what became of the payment, and gives nothing: the plan
// starts when Stripe's webhook reaches the API, which can be before or after this page opens.
export function Payment() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const [state, setState] = useState<State>("waiting");
  const [drawn, setDrawn] = useState(false);
  const onLive = useCallback(() => setDrawn(true), []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    const ask = async (tries: number) => {
      const next = await read(id);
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
  }, [id]);
  useEffect(() => {
    if (state !== "paid") return;
    router.prefetch("/home");
    const timer = setTimeout(() => router.replace("/home?plan=on"), drawn ? CHEER : CHEER + LOAD);
    return () => clearTimeout(timer);
  }, [state, drawn, router]);
  return <PaymentFrame state={state} onLive={onLive} />;
}

async function read(id: string): Promise<State> {
  try {
    if (!(await currentUser())) {
      window.location.replace(`/login?${new URLSearchParams({ redirect_to: location.pathname + location.search })}`);
      return "waiting";
    }
    const { status } = await api<Row>(`/payments/${encodeURIComponent(id)}`);
    if (status === "pending") return "waiting";
    if (status === "processing" || status === "paid") return status;
    if (status === "failed" || status === "expired") return "failed";
    window.location.replace("/settings/plan"); // refunded or contested since: that page says which
    return "waiting";
  } catch (e) {
    return e instanceof ApiError && e.status === 404 ? "gone" : "waiting";
  }
}

const roll = {
  below: { y: 44, opacity: 0 },
  here: (still: boolean) => ({ y: 0, opacity: 1, transition: still ? { duration: 0 } : { duration: 0.65, delay: 0.2, ease } }),
  above: (still: boolean) => ({ y: -44, opacity: 0, transition: still ? { duration: 0 } : { duration: 0.28, ease: "easeIn" as const } }),
};

export function PaymentFrame({ state, onLive }: { state: State; onLive?: () => void }) {
  const t = text[useLang()];
  const { title, body, cta } = t.states[state];
  const still = useStill();
  const over = state === "failed" || state === "gone";
  return (
    <section aria-busy={state === "waiting"} className="relative isolate overflow-hidden pb-24 pt-[min(30rem,56svh)] text-center sm:pt-[min(36rem,62svh)]">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[min(30rem,56svh)] pt-14 sm:h-[min(36rem,62svh)]">
        {over ? (
          <Image src="/pricing/pipa.png" alt="" width={320} height={320} sizes="224px" className="mx-auto mt-[12svh] size-48 motion-safe:animate-rise sm:size-56" />
        ) : (
          <>
            {onLive && <StageCanvas piece="play" mood={state} onLive={onLive} className="peer size-full [mask-image:linear-gradient(black_85%,transparent)]" />}
            <span className="absolute inset-0 grid place-items-center transition-opacity duration-500 peer-data-live:opacity-0 motion-reduce:transition-none">
              <CircleNotch className="size-7 animate-spin text-accent-deep motion-reduce:animate-none" />
            </span>
          </>
        )}
      </div>
      <Container>
        <div role="status" className="relative">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={state} className="w-full" initial="below" animate="here" exit="above">
              <motion.h1 custom={still} variants={roll} className="mx-auto max-w-[18ch] font-heading text-[clamp(2rem,9vw,2.6rem)] leading-[1.05] tracking-[-0.02em] sm:max-w-[26ch] sm:text-[clamp(2.6rem,4.4vw,3.25rem)]">
                {title}
              </motion.h1>
              <motion.p custom={still} variants={roll} className="mx-auto mt-4 min-h-[3.25em] max-w-[46ch] text-[16px] leading-relaxed text-ink/80">
                {body}
              </motion.p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-7 min-h-12">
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
