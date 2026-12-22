"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { REST, useLoop } from "../loop";
import { ButtonLink, Section, SectionHead, ease, keepLast, useStill } from "@/components/site";
import { ArrowUp, Check, CircleNotch, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { Place, Plush } from "../sewn";
import { Mark } from "../../logo";
import { job, person, story } from "../story";

// "Ask your AI" (#ai-apps): Lucas asks Claude for the Nubank version and the chat shows three of the calls Claude
// makes on Rayume's MCP server (list_jobs, save_tailored_resume, get_resume_pdf; docs/backend/mcp.md) and the typeset
// page landing inline, as the MCP Apps view does. Beside it, the one address and the three steps to connect.

const MCP = "https://api.rayume.com/mcp";

const text = copy({
  en: {
    title: "Then ask the AI you already pay for.",
    lead: "Connect Rayume to Claude, ChatGPT or Cursor once. After that, one sentence gets you a tailored resume, typeset, right in the chat.",
    chat: "Nubank resume",
    ask: "Tailor my resume to the Nubank backend job I saved",
    tools: [
      { title: "Find saved jobs", name: "list_jobs", result: "Backend Engineer, Nubank" },
      { title: "Save tailored resume", name: "save_tailored_resume", result: "Lucas Mendes, Nubank" },
      { title: "Show resume", name: "get_resume_pdf", result: "1 page" },
    ],
    answer: "Done. The Nubank version leads with Go, PostgreSQL, Kafka and gRPC, the stack the posting asks for, and it's saved in Rayume as a new resume.",
    download: "Download PDF",
    open: "Open in Rayume",
    reply: "Reply to Claude",
    send: "Send",
    sections: { exp: "Experience", edu: "Education", skills: "Skills" },
    setup: "Connect it once",
    steps: ["Copy the address below.", "Add it as a connector in your AI app.", "Sign in to Rayume and choose Allow."],
    address: "Rayume's MCP address",
    copy: "Copy",
    copied: "Copied",
    how: "Claude, ChatGPT and Grok connect by address. Claude Code, Codex and Cursor use a token you make in Settings.",
    connect: "Connect an app",
    docs: "Read the docs",
  },
  "pt-BR": {
    title: "Depois, peça à IA que você já assina.",
    lead: "Conecte o Rayume ao Claude, ao ChatGPT ou ao Cursor uma vez. Depois disso, uma frase te dá um currículo adaptado e diagramado, ali mesmo no chat.",
    chat: "Currículo Nubank",
    ask: "Adapta meu currículo pra vaga de backend do Nubank que eu salvei",
    tools: [
      { title: "Find saved jobs", name: "list_jobs", result: "Engenheiro de Backend, Nubank" },
      { title: "Save tailored resume", name: "save_tailored_resume", result: "Lucas Mendes, Nubank" },
      { title: "Show resume", name: "get_resume_pdf", result: "1 página" },
    ],
    answer: "Pronto. A versão do Nubank abre com Go, PostgreSQL, Kafka e gRPC, a stack que a vaga pede, e já está salva no Rayume como um currículo novo.",
    download: "Baixar PDF",
    open: "Abrir no Rayume",
    reply: "Responder ao Claude",
    send: "Enviar",
    sections: { exp: "Experiência", edu: "Formação", skills: "Habilidades" },
    setup: "Conecte uma vez",
    steps: ["Copie o endereço abaixo.", "Adicione como conector no seu app de IA.", "Entre no Rayume e escolha Permitir."],
    address: "Endereço MCP do Rayume",
    copy: "Copiar",
    copied: "Copiado",
    how: "Claude, ChatGPT e Grok conectam pelo endereço. Claude Code, Codex e Cursor usam um token que você cria em Configurações.",
    connect: "Conectar um app",
    docs: "Ler a documentação",
  },
});

const apps: [string, string][] = [
  ["claude", "Claude"],
  ["openai", "ChatGPT"],
  ["grok", "Grok"],
  ["claude-code", "Claude Code"],
  ["codex", "Codex"],
  ["cursor", "Cursor"],
];

// ms after the previous beat: the question, then each call starting and finishing, the answer, the page
const beats = [0, 650, 750, 1500, 800, 350, 450];
const LAST = beats.length;

type T = (typeof text)["en"];

export function AskYourAi() {
  const t = text[useLang()];
  return (
    <Section id="ai-apps" labelledBy="ai-apps-h">
      <SectionHead id="ai-apps-h" title={keepLast(t.title)} titleWidth="max-w-[17ch]" lead={t.lead} />
      <div className="mt-10 grid grid-cols-1 gap-12 lg:mt-12 lg:grid-cols-12 lg:gap-8">
        <Chat t={t} />
        <Setup t={t} />
      </div>
    </Section>
  );
}

function Chat({ t }: { t: T }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const onScreen = useInView(ref, { amount: 0.2 });
  const still = useStill();
  const [beat, setBeat] = useState(0);
  // the conversation plays when it's first on screen, rests on its answer, then starts over; reduced motion lands on
  // its last frame
  const cycle = useLoop(seen && onScreen && !still, 300 + beats.reduce((a, b) => a + b, 0) + 600 + REST);
  useEffect(() => {
    if (!seen) return;
    if (still) {
      const id = requestAnimationFrame(() => setBeat(LAST));
      return () => cancelAnimationFrame(id);
    }
    let at = 300;
    const ids = [setTimeout(() => setBeat(0), 0), ...beats.map((d, i) => setTimeout(() => setBeat(i + 1), (at += d)))];
    return () => ids.forEach(clearTimeout);
  }, [seen, still, cycle]);

  // every part is always rendered (its space reserved), so the window never grows while it plays
  const show = (k: number) => ({
    initial: { opacity: 0, y: 10 },
    animate: beat >= k ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    transition: still ? { duration: 0 } : { duration: 0.55, ease },
  });

  return (
    <figure ref={ref} className="min-w-0 lg:col-span-7">
      <div className="overflow-hidden rounded-[32px] bg-surface shadow-float">
        {/* the app's title bar */}
        <div className="flex h-12 items-center gap-2.5 border-b border-ink/10 px-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
          <img src="/logos/apps/claude.svg" alt="" className="size-5" />
          <span className="text-[14px] font-medium">Claude</span>
          <span aria-hidden className="text-ink/30">/</span>
          <span className="truncate text-[14px] text-ink/70">{t.chat}</span>
        </div>

        <div className="space-y-5 px-4 py-6 sm:px-7">
          <motion.p {...show(1)} className="ml-auto w-fit max-w-[27ch] rounded-2xl rounded-br-md bg-mist px-4 py-2.5 text-[15px] leading-snug [text-wrap:balance]">
            {t.ask}
          </motion.p>

          {/* the calls, as quiet rows: the server's mark, the tool's title and name, then what it returned */}
          <ol className="divide-y divide-ink/[0.07] rounded-2xl bg-ink/[0.03] px-3.5">
            {t.tools.map((tool, i) => {
              const done = beat >= 3 + i;
              return (
                <motion.li key={tool.name} {...show(2 + i)} className="flex min-h-11 items-center gap-3 py-2 text-[14px]">
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-ink text-on-ink">
                    <Mark className="h-3.5 w-auto" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{tool.title}</span>
                    <code className="ml-2 font-mono text-[12px] text-ink/70 max-sm:hidden">{tool.name}</code>
                  </span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: done ? 1 : 0 }}
                    transition={still ? { duration: 0 } : { duration: 0.3 }}
                    className="truncate text-[13px] text-ink/70 max-sm:hidden"
                  >
                    {tool.result}
                  </motion.span>
                  <span className="grid size-5 shrink-0 place-items-center" aria-hidden>
                    {done ? (
                      <Check weight="bold" className="size-4 text-success-text" />
                    ) : (
                      <CircleNotch className="size-4 animate-spin text-ink/50 motion-reduce:animate-none" />
                    )}
                  </span>
                </motion.li>
              );
            })}
          </ol>

          <motion.p {...show(6)} className="max-w-[56ch] text-[15px] leading-relaxed text-ink/85">
            {t.answer}
          </motion.p>

          <ResumeView t={t} on={beat >= 7} still={still} />
        </div>

        {/* the composer, with Rayume switched on among the app's tools */}
        <div aria-hidden className="border-t border-ink/10 p-3 sm:px-5">
          <div className="flex h-12 items-center gap-2 rounded-full bg-paper pl-4 pr-1.5 shadow-card">
            <span className="flex-1 truncate text-[14px] text-ink/70">{t.reply}</span>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] shadow-card">
              <Mark className="h-3.5 w-auto" />
              Rayume
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-ink text-on-ink">
              <ArrowUp weight="bold" className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </figure>
  );
}

// The MCP Apps view as it shows in the chat: the page slides up into its well when it is typeset, Download PDF and
// Open in Rayume under it
function ResumeView({ t, on, still }: { t: T; on: boolean; still: boolean }) {
  const s = story[useLang()];
  return (
    <div className="relative isolate overflow-hidden rounded-[24px] bg-tint">
      <Place hills={job.brand} sky="#ffd0d9" />
      <div className="relative h-[236px] overflow-hidden px-4 pt-4 [mask-image:linear-gradient(to_bottom,black_75%,transparent)] sm:h-[292px] sm:px-10 sm:pt-7">
        {/* waits here until the page slides up in front */}
        <Plush who="otto" className="absolute bottom-1 left-1/2 w-40 -translate-x-1/2 sm:w-48" />
        {/* a PDF page stays white in dark mode, as in the real view */}
        <motion.div
          aria-hidden
          initial={{ y: "105%" }}
          animate={{ y: on ? "0%" : "105%" }}
          transition={still ? { duration: 0 } : { duration: 0.8, ease }}
          className="relative mx-auto max-w-[460px] overflow-hidden rounded-t-[24px] bg-white pb-8 text-black/85 shadow-float"
        >
          <div style={{ backgroundColor: job.brand }} className="relative h-10 sm:h-12">
            <span aria-hidden className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-white/50" />
          </div>
          <div className="px-5 sm:px-8">
          <p className="mt-2 font-heading text-[22px] leading-none sm:text-[26px]">{person.name}</p>
          <p className="mt-1.5 text-[9px] text-black/65 sm:text-[10px]">
            {person.email} · {person.github} · {s.where}
          </p>
          <PageHeading>{t.sections.exp}</PageHeading>
          <p className="mt-1.5 text-[10px] sm:text-[11px]">{s.employer}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-3.5 text-[9px] leading-snug sm:text-[10px]">
            {s.tailored.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <PageHeading>{t.sections.edu}</PageHeading>
          <p className="mt-1.5 text-[10px] sm:text-[11px]">{s.degree}</p>
          <PageHeading>{t.sections.skills}</PageHeading>
          <p className="mt-1.5 text-[9px] sm:text-[10px]">Go, PostgreSQL, Kafka, gRPC, Docker, Python</p>
          </div>
        </motion.div>
      </div>
      <div aria-hidden className="flex items-center justify-end gap-1.5 border-t border-ink/10 bg-surface px-3 py-2.5">
        <span className="inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-ink/80">{t.open}</span>
        <span className="inline-flex h-9 items-center whitespace-nowrap rounded-full bg-ink px-3.5 text-[13px] font-medium text-on-ink">{t.download}</span>
      </div>
    </div>
  );
}

const PageHeading = ({ children }: { children: string }) => <p style={{ color: job.brand }} className="mt-3.5 font-heading text-[14px] leading-none sm:text-[15px]">{children}</p>;

function Setup({ t }: { t: T }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  return (
    <div className="flex flex-col lg:col-span-4 lg:col-start-9 lg:self-center">
      <h3 className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{t.setup}</h3>
      <ol className="mt-5 space-y-3 text-[15px] leading-relaxed">
        {t.steps.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span aria-hidden className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-ink/[0.06] text-[13px] tabular-nums">
              {i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>

      <div className="mt-6 flex h-12 items-center gap-2 rounded-full bg-surface pl-4 pr-1.5 shadow-card">
        <code aria-label={t.address} className="min-w-0 flex-1 truncate font-mono text-[13px]">
          {MCP}
        </code>
        <button
          type="button"
          onClick={() => copyToClipboard(MCP)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3.5 text-[13px] font-medium text-on-ink transition duration-200 hover:bg-ink/85 active:scale-[0.97] pointer-coarse:h-10"
        >
          {isCopied ? <Check aria-hidden weight="bold" className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
          <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
        </button>
      </div>

      <ul className="mt-7 flex flex-wrap gap-2">
        {apps.map(([file, name]) => (
          <li key={file} title={name} className="grid size-10 place-items-center rounded-xl bg-white shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
            <img src={`/logos/apps/${file}.svg`} alt={name} className="size-5" />
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[44ch] text-[13px] leading-relaxed text-ink/70">{t.how}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/docs/connect">{t.connect}</ButtonLink>
        <ButtonLink href="/docs" variant="ghost">
          {t.docs}
        </ButtonLink>
      </div>
    </div>
  );
}
