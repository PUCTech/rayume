"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ButtonLink, ease } from "@/components/site";
import { ArrowUp, CalendarBlank, Check, CircleNotch, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { BrandLogo } from "../brand-logo";
import { job } from "../story";
import { versions } from "../hero/versions";
import { Paper } from "../paper";
import { Chapter, Statement, Typed, useSteps } from "../kit";

const MCP = "https://api.rayume.com/mcp";

const text = copy({
  en: {
    title: "Or never open Rayume at all.",
    rest: "Connect it to Claude, ChatGPT or Cursor, and run the whole job hunt from the chat you already have open.",
    alt: "Lucas in Claude, using Rayume to tailor a resume, check what he sent iFood, and book an interview with Nubank",
    connect: "Connect an app",
    address: "Rayume's MCP address",
    copy: "Copy",
    copied: "Copied",
    reply: "Reply to Claude",
    turns: [
      { ask: "Tailor my resume to the Nubank job I saved", did: ["Read the posting", "Wrote your version", "Set the PDF"], said: "Done. It opens with Go and PostgreSQL, because that’s what they ask for first. Your numbers are the same." },
      { ask: "What did I send to iFood?", did: ["Found the job", "Opened version 2"], said: "Version 2, on November 4. It led with the Kafka move and the 40% fewer failed syncs." },
      { ask: "Nubank called. Interview Thursday at 2pm", did: ["Moved the job", "Added the interview"], said: "Nubank is now in Interviewing, and Thursday at 14:00 is on your calendar with the resume you sent." },
    ],
    shown: ["Resume for Nubank", "Sent to iFood on Nov 4", "Thursday"],
    role: "Backend Engineer",
    applied: "Applied",
    interviewing: "Interviewing",
    interview: "Interview with Nubank",
    team: "With the payments team",
    sent: "Version 3 attached",
  },
  "pt-BR": {
    title: "Ou nem abra o Rayume.",
    rest: "Conecte ao Claude, ao ChatGPT ou ao Cursor e cuide de toda a busca por emprego no chat que você já deixa aberto.",
    alt: "O Lucas no Claude, usando o Rayume para adaptar um currículo, ver o que enviou para o iFood e marcar uma entrevista no Nubank",
    connect: "Conectar um app",
    address: "Endereço MCP do Rayume",
    copy: "Copiar",
    copied: "Copiado",
    reply: "Responder ao Claude",
    turns: [
      { ask: "Adapta meu currículo para a vaga do Nubank que eu salvei", did: ["Leu a vaga", "Escreveu a sua versão", "Montou o PDF"], said: "Pronto. Ele abre com Go e PostgreSQL, porque é o que pedem primeiro. Os seus números continuam os mesmos." },
      { ask: "O que eu mandei para o iFood?", did: ["Achou a vaga", "Abriu a versão 2"], said: "A versão 2, em 4 de novembro. Ela começava pela ida para o Kafka e pelos 40% a menos de falhas." },
      { ask: "O Nubank ligou. Entrevista quinta às 14h", did: ["Moveu a vaga", "Marcou a entrevista"], said: "O Nubank agora está em Entrevista, e quinta às 14h está no seu calendário com o currículo que você enviou." },
    ],
    shown: ["Currículo para o Nubank", "Enviado ao iFood em 4 nov", "Quinta"],
    role: "Engenheiro de Backend",
    applied: "Enviada",
    interviewing: "Em entrevista",
    interview: "Entrevista no Nubank",
    team: "Com o time de pagamentos",
    sent: "Versão 3 anexada",
  },
});

const apps = [
  ["claude", "Claude"],
  ["openai", "ChatGPT"],
  ["cursor", "Cursor"],
] as const;
const HOLDS = [1000, 1000, 1900, 800, 800, 1700, 900, 800, 3400];

export function Chat() {
  const t = text[useLang()];
  return (
    <Chapter ground="left" id="ai-apps" labelledBy="chat-title">
      <Statement id="chat-title" rest={t.rest}>
        {t.title}
      </Statement>
      <ChatWindow className="mt-10 md:mt-16" />
      <ConnectApp className="mt-8" />
    </Chapter>
  );
}

export function ConnectApp({ className = "" }: { className?: string }) {
  const t = text[useLang()];
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <ButtonLink href="/docs/connect" size="lg">
        {t.connect}
      </ButtonLink>
      <Address t={t} />
    </div>
  );
}

export function ChatWindow({ className = "" }: { className?: string }) {
  const lang = useLang();
  const t = text[lang];
  const { ref, still, step } = useSteps<HTMLDivElement>(HOLDS);
  const turn = Math.floor(step / 3);
  const beat = step % 3;
  const quick = still ? { duration: 0 } : { duration: 0.34, ease };
  const view = beat === 2 ? turn : turn - 1;

  return (
    <div ref={ref} role="img" aria-label={t.alt} className={className}>
      <div aria-hidden className="grid h-[52rem] grid-rows-[1fr_20rem] md:grid-rows-[1fr_24rem] overflow-hidden rounded-2xl bg-surface shadow-float lg:h-[42rem] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:grid-rows-1">
        <div className="flex min-h-0 flex-col">
          <div className="flex h-14 shrink-0 items-center gap-1 px-4 md:px-6">
            {apps.map(([file, name], i) => (
              <span key={file} className={`flex h-9 items-center gap-2 rounded-full px-3 text-[14px] font-medium ${i ? "text-ink/65" : "bg-ink/[0.06]"}`}>
                <BrandLogo src={`/logos/apps/${file}.svg`} color={file === "claude" ? "#D97757" : "var(--color-ink)"} size={16} />
                {name}
              </span>
            ))}
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-5 overflow-hidden px-5 pb-5 [mask-image:linear-gradient(transparent,black_7%)] md:px-8">
            <AnimatePresence initial={false}>
              {t.turns.slice(0, turn + 1).map((m, i) => {
                const live = i === turn;
                const phase = live ? beat : 2;
                return (
                  <motion.div key={i} layout={still ? false : "position"} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={quick} className="space-y-4">
                    <p className="ml-auto w-fit max-w-[88%] rounded-2xl bg-accent-deep px-4 py-2.5 text-[15px] leading-6 text-white md:text-[16px]">
                      <Typed text={m.ask} on={phase === 0} still={still || phase > 0} ms={14} />
                    </p>
                    {phase > 0 && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={quick} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink/70">
                        <span className="flex items-center gap-1.5 font-medium text-ink">
                          <Mark className="h-3.5 w-auto" /> Rayume
                        </span>
                        {m.did.map((d, k) => (
                          <motion.span key={d} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...quick, delay: still || phase > 1 ? 0 : k * 0.24 }} className="flex items-center gap-1.5">
                            {phase > 1 || k < m.did.length - 1 ? <Check weight="bold" className="size-3 text-success-text" /> : <CircleNotch className="size-3 animate-spin motion-reduce:animate-none" />}
                            {d}
                          </motion.span>
                        ))}
                      </motion.div>
                    )}
                    {phase > 1 && (
                      <p className="max-w-[48ch] text-[15px] leading-[1.6] md:text-[16px]">
                        {m.said.split(" ").map((w, k) => (
                          <motion.span key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={still ? { duration: 0 } : { duration: 0.18, delay: k * 0.022 }}>
                            {w}{" "}
                          </motion.span>
                        ))}
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <div className="mx-5 mb-5 flex h-12 shrink-0 items-center justify-between rounded-full bg-mist pl-5 pr-1.5 text-[15px] text-ink/60 max-lg:hidden md:mx-8 md:mb-8">
            {t.reply}
            <span className="grid size-9 place-items-center rounded-full bg-ink text-on-ink">
              <ArrowUp weight="bold" className="size-4" />
            </span>
          </div>
        </div>

        <div className="relative min-h-0 overflow-hidden bg-[linear-gradient(160deg,var(--color-wash),var(--color-sky))]">
          <AnimatePresence initial={false}>
            {view < 0 ? null : (
              <motion.div key={view} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={still ? { duration: 0 } : { duration: 0.45, ease }} className="absolute inset-0">
                {view < 2 ? <Sheet lang={lang} version={view + 1} label={t.shown[view]} /> : <Thursday t={t} still={still} />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Sheet({ lang, version, label }: { lang: "en" | "pt-BR"; version: number; label: string }) {
  const v = versions[lang][version];
  const c = v.company!;
  return (
    <>
      <Paper
        lang={lang}
        first={v.bullets.map((b, i) => (
          <span key={i} style={i ? undefined : { backgroundColor: `color-mix(in oklab, ${c.brand} 14%, white)` }} className="rounded-[2px]">
            {b.text}
          </span>
        ))}
        className="absolute left-8 right-[-30%] top-8 rounded-tl-[4px] shadow-float md:left-12 md:right-[-8%] md:top-12"
      />
      <Caption>
        <BrandLogo src={c.logo} color={c.brand} size={16} />
        {label}
      </Caption>
    </>
  );
}

const Caption = ({ children }: { children: ReactNode }) => <p className="absolute bottom-5 left-5 flex h-11 items-center gap-2.5 rounded-full bg-surface px-4 text-[14px] font-medium shadow-float md:bottom-8 md:left-8">{children}</p>;

function Thursday({ t, still }: { t: (typeof text)["en"]; still: boolean }) {
  const hours = [12, 13, 14, 15, 16];
  return (
    <div className="flex h-full flex-col gap-4 p-5 md:p-10">
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-4 text-[15px] shadow-card">
        <BrandLogo src={job.logo} color={job.brand} size={20} />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">{job.company}</span> <span className="text-ink/65">{t.role}</span>
        </span>
        <motion.span initial={{ scale: still ? 1 : 0.8, opacity: still ? 1 : 0 }} animate={{ scale: 1, opacity: 1 }} transition={still ? { duration: 0 } : { duration: 0.35, delay: 0.3, ease }} className="whitespace-nowrap rounded-full bg-accent-deep px-2.5 py-1 text-[13px] font-medium leading-5 text-white">
          {t.interviewing}
        </motion.span>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-surface p-5 shadow-card lg:p-7">
        <p className="flex items-center gap-2 text-[17px] font-medium">
          <CalendarBlank className="size-5 text-accent-text" /> {t.shown[2]}
        </p>
        <div className="mt-3 lg:mt-6">
          {hours.map((h) => (
            <p key={h} className="h-10 text-[13px] tabular-nums leading-none text-ink/60 lg:h-16">
              {h}:00
            </p>
          ))}
        </div>
        <motion.div initial={{ opacity: still ? 1 : 0, scaleY: still ? 1 : 0.4 }} animate={{ opacity: 1, scaleY: 1 }} transition={still ? { duration: 0 } : { duration: 0.4, delay: 0.45, ease }} className="absolute left-[4.6rem] right-5 top-[8.4rem] origin-top rounded-xl bg-accent-deep p-3 text-white md:left-24 md:right-7 lg:top-[12.6rem] lg:p-5">
          <p className="text-[15px] font-medium leading-5 md:text-[17px] md:leading-6">{t.interview}</p>
          <p className="mt-0.5 text-[13px] leading-5 text-white/85 md:text-[14px]">{t.team}</p>
          <p className="mt-2 text-[13px] leading-5 text-white/85 max-lg:hidden md:text-[14px]">{t.sent}</p>
        </motion.div>
      </div>
    </div>
  );
}

function Address({ t }: { t: (typeof text)["en"] }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <button type="button" onClick={() => copyToClipboard(MCP)} className="inline-flex h-12 min-w-0 items-center gap-2 rounded-full px-4 font-mono text-[13px] text-ink/70 transition-colors duration-200 hover:bg-ink/[0.05] hover:text-ink">
      <span className="sr-only">
        {t.copy}: {t.address}
      </span>
      <span className="truncate">api.rayume.com/mcp</span>
      {isCopied ? <Check aria-hidden weight="bold" className="size-3.5 text-success-text" /> : <Copy aria-hidden className="size-3.5" />}
      <span aria-live="polite" className="sr-only">
        {isCopied ? t.copied : ""}
      </span>
    </button>
  );
}
