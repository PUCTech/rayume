"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { extensionUrl } from "@/lib/extension";
import { copy } from "@/lib/i18n";
import { Counter, buttonClass, ease } from "@/components/site";
import { ArrowUp, Check, CircleNotch, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { BrandLogo } from "../brand-logo";
import { job, otherJobs, person, story } from "../story";
import { Chapter, Note, Statement, Typed, useSteps } from "../kit";

const MCP = "https://api.rayume.com/mcp";

const text = copy({
  en: {
    title: "Start where you found the job.",
    rest: "On its page, with the extension. Or in Claude and ChatGPT, if that’s where you already ask.",
    ext: ["No copying the posting.", "Open a job and Rayume reads it, says how well it fits you, and starts the resume from there."],
    get: "Get the extension",
    ai: ["No new app to learn.", "Ask in a sentence. The PDF comes back in the chat, and a copy stays in Rayume."],
    connect: "Connect an app",
    roles: ["Backend Engineer", "Software Engineer I", "New Grad Engineer", "Junior Backend Developer"],
    pill: "Tailor with Rayume",
    saved: "Saved to your jobs",
    ask: "Tailor my resume to the Nubank job I saved",
    calls: ["Found the job", "Wrote the version", "Typeset the PDF"],
    page: "1 page",
    address: "Rayume's MCP address",
    copy: "Copy",
    copied: "Copied",
    extAlt: "Four job postings opened one after the other, each with how well it fits, then the Nubank one saved",
    aiAlt: "Claude tailoring Lucas's resume to the Nubank job through Rayume",
  },
  "pt-BR": {
    title: "Comece de onde você achou a vaga.",
    rest: "Na página dela, com a extensão. Ou no Claude e no ChatGPT, se é lá que você já pergunta.",
    ext: ["Nada de copiar o anúncio.", "Abra uma vaga e o Rayume lê, diz o quanto ela combina com você e começa o currículo dali."],
    get: "Baixar a extensão",
    ai: ["Nenhum app novo para aprender.", "Peça em uma frase. O PDF volta no chat, e uma cópia fica no Rayume."],
    connect: "Conectar um app",
    roles: ["Engenheiro de Backend", "Engenheiro de Software I", "Engenheiro Recém-formado", "Desenvolvedor Backend Júnior"],
    pill: "Adaptar com o Rayume",
    saved: "Salva nas suas vagas",
    ask: "Adapta meu currículo para a vaga do Nubank que eu salvei",
    calls: ["Achou a vaga", "Escreveu a versão", "Diagramou o PDF"],
    page: "1 página",
    address: "Endereço MCP do Rayume",
    copy: "Copiar",
    copied: "Copiado",
    extAlt: "Quatro vagas abertas uma depois da outra, cada uma com o quanto combina, e a do Nubank salva no fim",
    aiAlt: "O Claude adaptando o currículo do Lucas para a vaga do Nubank pelo Rayume",
  },
});

type T = (typeof text)["en"];

export function Start() {
  const t = text[useLang()];
  return (
    <Chapter id="extension" labelledBy="start-title">
      <Statement id="start-title" rest={t.rest}>
        {t.title}
      </Statement>
      <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 md:mt-16 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
        <div className="flex flex-col bg-paper">
          <Posting t={t} />
          <div className="flex flex-1 flex-col items-start justify-between gap-6 p-6 md:p-8">
            <Note title={t.ext[0]} className="max-w-[46ch]">
              {t.ext[1]}
            </Note>
            <a href={extensionUrl} className={buttonClass({ variant: "secondary" })}>
              {t.get}
            </a>
          </div>
        </div>
        <div id="ai-apps" className="flex scroll-mt-28 flex-col bg-paper">
          <Ask t={t} />
          <div className="flex flex-1 flex-col items-start justify-between gap-6 p-6 md:p-8">
            <Note title={t.ai[0]} className="max-w-[40ch]">
              {t.ai[1]}
            </Note>
            <div className="flex w-full flex-wrap items-center gap-3">
              <Link href="/docs/connect" className={buttonClass({ variant: "secondary" })}>
                {t.connect}
              </Link>
              <Address t={t} />
            </div>
          </div>
        </div>
      </div>
    </Chapter>
  );
}

function Address({ t }: { t: T }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <button type="button" onClick={() => copyToClipboard(MCP)} className="inline-flex h-11 min-w-0 items-center gap-2 rounded-full px-3 font-mono text-[12px] text-ink/70 transition-colors duration-200 hover:bg-ink/[0.05] hover:text-ink">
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

const order = [otherJobs[2], otherJobs[1], otherJobs[0], job];

function Posting({ t }: { t: T }) {
  const { ref, still, step } = useSteps<HTMLDivElement>([1900, 1900, 1900, 2400, 3800]);
  const at = Math.min(step, 3);
  const saved = step === 4;
  const spring = still ? { duration: 0 } : { duration: 0.6, ease };
  const open = order[at];
  return (
    <div ref={ref} role="img" aria-label={t.extAlt} className="relative h-[21rem] overflow-hidden bg-mist sm:h-[25rem]">
      <div aria-hidden className="absolute left-6 top-6 grid h-[30rem] w-[52rem] max-w-none grid-cols-[13.5rem_1fr] overflow-hidden rounded-xl bg-surface shadow-float sm:left-10 sm:top-10 sm:grid-cols-[17rem_1fr]">
        <ul className="relative border-r border-ink/10">
          <motion.li animate={{ y: at * 72 }} initial={false} transition={spring} className="absolute inset-x-0 top-0 h-[72px] border-l-2 border-accent-deep bg-ink/[0.04]" />
          {order.map((j, i) => (
            <li key={j.company} className="relative flex h-[72px] items-center gap-3 border-b border-ink/[0.07] px-4">
              <span data-theme="light" className="grid size-9 shrink-0 place-items-center rounded-lg bg-white shadow-card">
                <BrandLogo src={j.logo} color={j.brand} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium leading-5">{t.roles[3 - i]}</span>
                <span className="block text-[12px] leading-4 text-ink/65">{j.company}</span>
              </span>
              <motion.span initial={false} animate={{ opacity: i <= at ? 1 : 0, scale: i <= at ? 1 : 0.8 }} transition={{ ...spring, delay: still || i !== at ? 0 : 0.5 }} className="rounded-md bg-tint px-1.5 py-0.5 text-[12px] font-medium tabular-nums leading-4 text-accent-text">
                {j.fit}
              </motion.span>
            </li>
          ))}
        </ul>
        <div className="p-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={at} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.18 }}>
              <BrandLogo src={open.logo} color={open.brand} size={30} />
              <p className="mt-4 text-[19px] font-medium leading-6 tracking-[-0.02em]">{t.roles[3 - at]}</p>
              <p className="mt-1 text-[13px] text-ink/65">{open.company}, São Paulo</p>
              <div className="mt-6 space-y-2.5">
                {[88, 96, 72, 0, 94, 82, 60].map((w, i) => (
                  <span key={i} style={{ width: `${(w * (100 - ((at * 7 + i * 3) % 11))) / 260}%` }} className="block h-2 rounded-full bg-ink/[0.07]" />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8">
        <motion.div layout={!still} transition={spring} style={{ borderRadius: 999 }} className={`flex h-12 items-center gap-2.5 overflow-hidden whitespace-nowrap px-4 text-[14px] font-medium shadow-float transition-colors duration-300 ${saved ? "bg-surface text-ink" : "bg-ink text-on-ink"}`}>
          <AnimatePresence mode="popLayout" initial={false}>
            {saved ? (
              <motion.span key="saved" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring} className="flex items-center gap-2.5">
                <Check weight="bold" className="size-4 text-success-text" />
                {t.saved}
              </motion.span>
            ) : (
              <motion.span key="tailor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }} transition={spring} className="flex items-center gap-2.5">
                <Mark className="h-4 w-auto" />
                <span className="tabular-nums">
                  <Counter to={open.fit} />
                  /100
                </span>
                {t.pill}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        <motion.svg
          aria-hidden
          viewBox="0 0 20 20"
          initial={false}
          animate={step === 3 || saved ? { x: 0, y: 0, opacity: 1, scale: saved ? [0.85, 1] : 1 } : { x: -90, y: -110, opacity: 0 }}
          transition={still ? { duration: 0 } : { duration: step === 3 ? 1.1 : 0.35, delay: step === 3 ? 0.7 : 0, ease }}
          className="absolute -bottom-3 right-8 size-6 drop-shadow-md"
        >
          <path d="M4 2.5v13l3.6-3.2 2.3 5 2.3-1-2.3-5 4.9-.4z" className="fill-ink stroke-paper" strokeWidth="1.2" strokeLinejoin="round" />
        </motion.svg>
      </div>
    </div>
  );
}

const apps = [
  ["claude", "Claude"],
  ["openai", "ChatGPT"],
  ["cursor", "Cursor"],
] as const;

function Ask({ t }: { t: T }) {
  const lang = useLang();
  const { ref, still, step } = useSteps<HTMLDivElement>([2600, 1000, 1200, 1000, 4600]);
  const show = still ? { duration: 0 } : { duration: 0.45, ease };
  return (
    <div ref={ref} role="img" aria-label={t.aiAlt} className="relative h-[21rem] overflow-hidden bg-mist px-6 pt-6 sm:h-[25rem] sm:px-10 sm:pt-10">
      <div aria-hidden>
        <div className="rounded-2xl bg-surface p-4 shadow-float">
          <p className="min-h-12 text-[15px] leading-6">
            <Typed text={t.ask} on={step === 0} still={still || step > 0} ms={36} />
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            {apps.map(([file, name], i) => (
              <span key={file} className={`grid size-7 place-items-center rounded-lg ${i ? "opacity-35 grayscale" : "bg-mist"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/logos/apps/${file}.svg`} alt={name} className="size-4" />
              </span>
            ))}
            <span className={`ml-auto grid size-8 place-items-center rounded-full transition-colors duration-300 ${step ? "bg-ink/10 text-ink/40" : "bg-ink text-on-ink"}`}>
              <ArrowUp weight="bold" className="size-4" />
            </span>
          </div>
        </div>

        <ul className="mt-5 space-y-2 pl-1">
          {t.calls.map((c, i) => (
            <motion.li key={c} initial={false} animate={{ opacity: step > i ? 1 : 0, y: step > i ? 0 : 6 }} transition={show} className="flex h-6 items-center gap-2.5 text-[13px]">
              {step > i + 1 ? <Check weight="bold" className="size-3.5 text-success-text" /> : <CircleNotch className="size-3.5 animate-spin text-ink/50 motion-reduce:animate-none" />}
              {c}
              <span className="text-ink/60">{[job.company, person.name, t.page][i]}</span>
            </motion.li>
          ))}
        </ul>

        <motion.div initial={false} animate={{ y: step === 4 ? 0 : 200 }} transition={still ? { duration: 0 } : { duration: 0.8, ease }} data-theme="light" className="mx-auto mt-5 max-w-[19rem] rounded-t-md bg-white px-6 pb-24 pt-6 font-['Times_New_Roman',Times,serif] text-ink shadow-float">
          <p className="text-center text-[18px] leading-none">{person.name}</p>
          <p className="mt-1.5 text-center text-[9px] text-ink/70">
            {person.email} | {person.github}
          </p>
          {story[lang].tailored.map((b) => (
            <p key={b} className="mt-1.5 text-[10px] leading-[1.35]">
              • {b}
            </p>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
