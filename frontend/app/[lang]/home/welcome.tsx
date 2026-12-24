"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion } from "motion/react";
import { Briefcase, CaretRight, FileText, Plugs, PuzzlePiece, X, type Icon } from "@/components/icons";
import { Counter, ease, useStill } from "@/components/site";
import { planDay } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { usePlan } from "../resumes/store";

const names = { plus: "Plus", pro: "Pro" };
type Try = [title: string, body: string];
const text = copy({
  en: {
    title: (plan: string) => `Your ${plan} plan is active`,
    ends: (day: string) => `Valid until ${day}.\nIt doesn't renew automatically.`,
    next: (plan: string, day: string) => `Then ${plan}, until ${day}.`,
    month: "tailored resumes a month",
    chat: "chat messages a month",
    left: (n: number) => `${n} left this month`,
    first: "Where to start",
    tries: [
      ["Tailor a resume", "Paste a job and get your resume written for it"],
      ["Save a job", "Rayume keeps the posting and what you sent"],
      ["Get the browser extension", "Save jobs from the page you're reading"],
      ["Connect your own AI", "Claude or ChatGPT, and it never counts toward the month"],
    ] as Try[],
    close: "Close",
  },
  "pt-BR": {
    title: (plan: string) => `Seu plano ${plan} está ativo`,
    ends: (day: string) => `Válido até ${day}.\nNão renova automaticamente.`,
    next: (plan: string, day: string) => `Depois, ${plan} até ${day}.`,
    month: "currículos adaptados por mês",
    chat: "mensagens no chat por mês",
    left: (n: number) => (n === 1 ? "Resta 1 neste mês" : `Restam ${n} neste mês`),
    first: "Por onde começar",
    tries: [
      ["Adapte um currículo", "Cole uma vaga e receba seu currículo escrito para ela"],
      ["Salve uma vaga", "O Rayume guarda a descrição e o que você enviou"],
      ["Instale a extensão do navegador", "Salve vagas direto da página que está lendo"],
      ["Conecte a sua própria IA", "Claude ou ChatGPT, e isso não entra na contagem do mês"],
    ] as Try[],
    close: "Fechar",
  },
});
const looks: [Icon, string][] = [
  [FileText, "/resumes/new?choose"],
  [Briefcase, "/jobs?save=1"],
  [PuzzlePiece, "/settings/extension"],
  [Plugs, "/settings/apps"],
];

export function Welcome() {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("plan") !== "on") return;
    url.searchParams.delete("plan");
    window.history.replaceState(window.history.state, "", url);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is prerendered, so the address is only known here
    setAsked(true);
  }, []);
  return asked ? <Banner /> : null;
}

function Banner() {
  const lang = useLang();
  const t = text[lang];
  const { data } = usePlan();
  const [open, setOpen] = useState(true);
  const still = useStill();
  const rise = (delay: number, y = 18) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: still ? { duration: 0 } : { duration: 0.6, delay, ease } });
  const popup = useRef<HTMLDivElement>(null);
  const [now, next] = data?.periods ?? [];
  if (!data || !now) return null;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-ink/25 transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup ref={popup} initialFocus={popup} className="fixed inset-x-4 top-1/2 z-[70] mx-auto max-h-[calc(100dvh-2rem)] max-w-[30rem] -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-surface text-ink shadow-float outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:translate-y-[calc(-50%+1.25rem)] data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <div className="relative overflow-hidden bg-accent-deep px-5 pb-5 pt-6 text-white sm:px-6">
            <Dialog.Title className="font-heading max-w-[12ch] text-[26px] leading-[1.12] tracking-[-0.02em] sm:text-[30px]">
              {t.title(names[now.plan]).split(" ").map((word, i) => (
                <Fragment key={i}>
                  <motion.span className="inline-block" {...rise(0.2 + i * 0.07, 26)}>
                    {word}
                  </motion.span>{" "}
                </Fragment>
              ))}
            </Dialog.Title>
            <Dialog.Description render={<motion.p {...rise(0.55)} />} className="mt-1 max-w-[15rem] whitespace-pre-line text-[14px] leading-relaxed text-white/85">
              {t.ends(planDay(now.until, lang, true))}
              {next && <> {t.next(names[next.plan], planDay(next.until, lang, true))}</>}
            </Dialog.Description>
            <motion.span
              aria-hidden
              className="absolute -bottom-9 right-4 max-[389px]:hidden sm:right-9"
              initial={{ y: 110, rotate: 14 }}
              animate={{ y: 0, rotate: 0 }}
              transition={still ? { duration: 0 } : { type: "spring", stiffness: 130, damping: 11, delay: 0.4 }}
            >
              <Image src="/pricing/zeca.png" alt="" width={320} height={320} sizes="144px" className="size-28 motion-safe:animate-float sm:size-36" />
            </motion.span>
            <Dialog.Close aria-label={t.close} className="absolute right-2 top-2 grid size-9 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white focus-visible:outline-white focus-visible:-outline-offset-4 pointer-coarse:size-11">
              <X aria-hidden className="size-4" />
            </Dialog.Close>
          </div>
          {data.limit !== null && data.left !== null && (
            <div className="grid grid-cols-2 divide-x divide-ink/10 border-b border-ink/10 px-5 py-4 sm:px-6">
              {[{ ...data, label: t.month }, { ...data.chat, label: t.chat }].map(({ limit, left, label }) => (
                <div key={label} className="first:pr-4 last:pl-4 sm:last:pl-6">
                  <p>
                    <span className="font-heading block text-[40px] leading-[0.95] tracking-[-0.03em] tabular-nums">
                      <Counter to={limit ?? 0} lang={lang} />
                    </span>
                    <span className="mt-1 block text-[14px] leading-tight text-ink/80">{label}</span>
                  </p>
                  <motion.p {...rise(0.9, 10)} className="mt-1.5 text-[13px] leading-tight text-ink/70 tabular-nums">{t.left(left ?? 0)}</motion.p>
                </div>
              ))}
            </div>
          )}
          <div className="px-2 pb-3 pt-4 sm:px-3">
            <motion.h3 {...rise(0.42, 12)} className="px-3 text-[14px] text-ink/70">{t.first}</motion.h3>
            <ul className="mt-1">
              {t.tries.map(([title, body], i) => {
                const [Look, href] = looks[i];
                return (
                  <motion.li key={href} {...rise(0.5 + i * 0.08)}>
                    <Link href={href} onClick={() => setOpen(false)} className="group flex items-center gap-3.5 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-ink/[0.04]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint text-accent-text">
                        <Look aria-hidden className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium leading-snug">{title}</span>
                        <span className="block text-[13px] leading-snug text-ink/70">{body}</span>
                      </span>
                      <CaretRight aria-hidden className="size-4 shrink-0 text-ink/45 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
