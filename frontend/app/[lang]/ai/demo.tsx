import Image from "next/image";
import { Check } from "@/components/icons-ssr";
import type { Lang } from "@/lib/i18n";
import { copy } from "@/lib/i18n";
import "./ai.css";

const text = copy({
  en: {
    app: "Your AI app",
    ask: "Put my Nubank resume in Charter, 11 pt, and show me",
    steps: ["Set resume style", "Show resume"],
    title: "Backend Developer · Nubank",
    meta: "Version 4 · classic",
    open: "Open in Rayume",
    download: "Download PDF",
    alt: "Lucas Mendes's resume, typeset in LaTeX, shown inside the chat",
  },
  "pt-BR": {
    app: "Seu app de IA",
    ask: "Passa meu currículo da Nubank para Charter, 11 pt, e me mostra",
    steps: ["Definir estilo do currículo", "Mostrar currículo"],
    title: "Backend Developer · Nubank",
    meta: "Versão 4 · classic",
    open: "Abrir no Rayume",
    download: "Baixar PDF",
    alt: "O currículo de Lucas Mendes, diagramado em LaTeX, mostrado dentro do chat",
  },
});

const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

// The hero's one star: an AI app's chat where the ask is answered by Rayume's resume view (the MCP Apps view
// get_resume_pdf draws, backend/src/backend/mcp_view.html), around a real render of the sample resume.
export function Demo({ lang }: { lang: Lang }) {
  const t = text[lang];
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute -inset-10 -z-0 rounded-full bg-accent/25 blur-[90px] max-lg:hidden" />
      <figure className="relative rounded-[28px] bg-surface p-3 shadow-[0_24px_60px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/10 sm:p-4">
        <figcaption className="flex items-center gap-2 px-2 pb-3 text-[13px] text-ink/65">
          <span aria-hidden className="flex gap-1">
            <i className="size-2.5 rounded-full bg-ink/15" />
            <i className="size-2.5 rounded-full bg-ink/15" />
            <i className="size-2.5 rounded-full bg-ink/15" />
          </span>
          <span className="ml-1">{t.app}</span>
        </figcaption>

        <p className="ai-in ml-auto w-fit max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[14px] leading-snug text-on-ink" style={d(150)}>
          {t.ask}
        </p>

        <ul className="mt-3 space-y-1.5 px-1">
          {t.steps.map((s, i) => (
            <li key={s} className="ai-in flex items-center gap-2 text-[13px] text-ink/70" style={d(800 + i * 450)}>
              <span className="ai-tick grid size-4 place-items-center rounded-full bg-success text-white" style={d(800 + i * 450)}>
                <Check weight="bold" aria-hidden className="size-2.5" />
              </span>
              {s}
            </li>
          ))}
        </ul>

        {/* the view, as Claude and ChatGPT draw it: the card's bar, then the page on mist */}
        <div data-theme="light" className="ai-in mt-3 overflow-hidden rounded-2xl bg-paper text-ink ring-1 ring-ink/10" style={d(1900)}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{t.title}</p>
              <p className="text-[11px] text-ink/65">{t.meta}</p>
            </div>
            <span className="rounded-full bg-ink/5 px-3 py-1 text-[11px] font-medium ring-1 ring-ink/10 max-sm:hidden">{t.open}</span>
            <span className="rounded-full bg-accent-deep px-3 py-1 text-[11px] font-medium text-white">{t.download}</span>
          </div>
          <div className="bg-mist px-6 pt-4 sm:px-10">
            <div className="ai-in relative aspect-[8.5/7] overflow-hidden rounded-t-[3px] bg-white shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)]" style={d(2150)}>
              <Image src="/resumes/classic.png" alt={t.alt} fill sizes="(min-width: 1024px) 440px, 90vw" className="object-cover object-top" priority />
            </div>
          </div>
        </div>
      </figure>
    </div>
  );
}
