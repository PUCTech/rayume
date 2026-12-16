import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Briefcase, ClockCounterClockwise, Eye, FileText, PaintBrush, ShieldCheck, Trash } from "@/components/icons-ssr";
import { copy } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { shareIn } from "../share";
import { Mark } from "../logo";
import { Demo } from "./demo";
import { CopyLine, Picker } from "./picker";

const serif = GeistSerifRegular.className;

// where AI apps connect (docs/backend/endpoints/mcp.md)
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

export const generateMetadata = shareIn({
  en: ["Use Rayume from your AI · Rayume", "Connect Rayume to Claude, ChatGPT, Grok, Claude Code, Codex or Cursor, and work on your resumes and saved jobs in your own words."],
  "pt-BR": ["Use o Rayume no seu app de IA · Rayume", "Conecte o Rayume ao Claude, ChatGPT, Grok, Claude Code, Codex ou Cursor e cuide dos seus currículos e vagas com as suas palavras."],
});

const text = copy({
  en: {
    title: "Your resume, from the AI you already use",
    lead: "Connect Rayume to Claude, ChatGPT or Grok and ask in your own words. It reads your experience and saved jobs, writes and tailors resumes, changes the template or the font, and shows you the typeset PDF right in the chat.",
    connect: "Connect an app",
    steps: "See the steps",
    appsTitle: "One address, two minutes",
    appsLead: "Claude, ChatGPT and Grok sign in to Rayume the way you sign in to a site: paste the address, then allow it. Apps in your terminal or editor take a token instead.",
    canTitle: "What your AI can do with it",
    canLead: "The same things you do on rayume.com, asked for in a sentence. Every change is saved as a new version.",
    can: [
      { title: "Read what you have", body: "Your profile, your experience, the jobs you saved and every resume with its versions, so it answers from your real history, not a guess." },
      { title: "Write and tailor", body: "Save a job from a posting, write a resume tailored to it with Rayume’s AI, mark the job as applied when you send it." },
      { title: "Change the look", body: "Switch the template, set the font, size and margins, or have your AI rewrite the text or the LaTeX itself. That writing is your AI’s, not ours." },
      { title: "Show the PDF", body: "Claude and ChatGPT draw the typeset pages right in the chat, with Download PDF and Open in Rayume under them." },
    ],
    safeTitle: "What it can’t do",
    safe: [
      { title: "Delete anything", body: "No tool deletes a resume, a job or your account. Deleting stays on rayume.com, with you." },
      { title: "Lose your work", body: "Every change is a new version. Restore any old one from the resume’s Version history." },
      { title: "Keep access after you say no", body: "Settings, Connected apps lists every app with access. Revoke one and it stops at once." },
    ],
    privacy: "What your app reads, its maker (Anthropic, OpenAI, xAI, or whoever runs it) handles under its own terms.",
    privacyLink: "How we handle your data",
    askTitle: "Things to ask",
    asks: [
      "Write me a resume for the backend job I saved yesterday, and show it",
      "Make my Nubank resume fit on one page",
      "Switch my latest resume to the Jake template and show me",
      "Which saved jobs haven’t I applied to yet?",
      "Put it in Charter, 11 pt, with narrow margins",
    ],
    devTitle: "For developers",
    dev: "Rayume is an MCP server over streamable HTTP, with OAuth 2.1 for apps that connect by address and personal tokens for the rest. A plain summary for AI tools is at",
    endTitle: "Connect it once, ask whenever",
    endBody: "Sign in, pick your app, and your next resume starts as a sentence.",
  },
  "pt-BR": {
    title: "Seu currículo, no app de IA que você já usa",
    lead: "Conecte o Rayume ao Claude, ChatGPT ou Grok e peça com as suas palavras. Ele lê sua experiência e as vagas salvas, escreve e adapta currículos, troca o modelo ou a fonte e mostra o PDF diagramado ali mesmo no chat.",
    connect: "Conectar um app",
    steps: "Ver os passos",
    appsTitle: "Um endereço, dois minutos",
    appsLead: "Claude, ChatGPT e Grok entram no Rayume como você entra num site: cole o endereço e autorize. Apps no terminal ou no editor usam um token.",
    canTitle: "O que a sua IA faz com ele",
    canLead: "O mesmo que você faz no rayume.com, pedido numa frase. Cada mudança vira uma versão nova.",
    can: [
      { title: "Ler o que você tem", body: "Seu perfil, sua experiência, as vagas salvas e cada currículo com as versões, para responder com a sua história de verdade, não com um chute." },
      { title: "Escrever e adaptar", body: "Salvar uma vaga a partir do anúncio, escrever um currículo adaptado a ela com a IA do Rayume, marcar a vaga como enviada." },
      { title: "Mudar o visual", body: "Trocar o modelo, definir fonte, tamanho e margens, ou pedir para a sua IA reescrever o texto ou o próprio LaTeX. Quem escreve é a sua IA, não a nossa." },
      { title: "Mostrar o PDF", body: "Claude e ChatGPT desenham as páginas diagramadas ali no chat, com Baixar PDF e Abrir no Rayume embaixo." },
    ],
    safeTitle: "O que ela não faz",
    safe: [
      { title: "Apagar nada", body: "Nenhuma ferramenta apaga currículo, vaga ou conta. Apagar fica no rayume.com, com você." },
      { title: "Perder seu trabalho", body: "Cada mudança é uma versão nova. Restaure qualquer uma no Histórico de versões do currículo." },
      { title: "Continuar com acesso depois do seu não", body: "Configurações, Apps conectados lista cada app com acesso. Revogue um e ele para na hora." },
    ],
    privacy: "O que o seu app lê fica com quem faz o app (Anthropic, OpenAI, xAI ou quem o roda), sob os termos dele.",
    privacyLink: "Como cuidamos dos seus dados",
    askTitle: "O que pedir",
    asks: [
      "Escreve um currículo para a vaga de backend que salvei ontem e me mostra",
      "Faz meu currículo da Nubank caber em uma página",
      "Troca meu último currículo para o modelo Jake e me mostra",
      "Para quais vagas salvas eu ainda não mandei currículo?",
      "Coloca em Charter, 11 pt, com margens estreitas",
    ],
    devTitle: "Para devs",
    dev: "O Rayume é um servidor MCP sobre HTTP streamable, com OAuth 2.1 para apps que conectam pelo endereço e tokens pessoais para o resto. Um resumo simples para ferramentas de IA está em",
    endTitle: "Conecte uma vez, peça quando quiser",
    endBody: "Entre, escolha seu app, e o próximo currículo começa com uma frase.",
  },
});

const btn = "inline-flex items-center justify-center rounded-full px-6 py-3.5 text-[15px] font-medium transition active:scale-[0.97]";
const primary = `${btn} bg-accent-deep text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))]`;
const canIcons = [FileText, Briefcase, PaintBrush, Eye];
const safeIcons = [Trash, ClockCounterClockwise, ShieldCheck];

// /ai: Rayume from the user's own AI app over MCP (docs/backend/endpoints/mcp.md). The public, linkable side of
// Settings, Connected apps, where connecting happens; /llms.txt points AI tools here.
export default async function AiPage() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <>
      <section className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-24 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pt-24">
        <div>
          <h1 className={`${serif} text-[clamp(2.5rem,6vw,5rem)] leading-[1.02] tracking-[-0.035em]`}>{t.title}</h1>
          <p className="mt-5 max-w-[34rem] text-[17px] leading-[1.55] text-ink/70 sm:mt-7 sm:text-[19px]">{t.lead}</p>
          <div className="mt-8 flex flex-col gap-3 min-[360px]:flex-row">
            <Link href="/settings/apps" className={`${primary} min-[360px]:flex-1 sm:flex-none`}>
              {t.connect}
            </Link>
            <a href="#apps" className={`glass ${btn} text-ink hover:bg-surface/40 min-[360px]:flex-1 sm:flex-none`}>
              {t.steps}
            </a>
          </div>
        </div>
        <Demo lang={lang} />
      </section>

      <section id="apps" aria-labelledby="apps-h" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-24 sm:px-6 lg:py-32">
        <div className="grid gap-5 lg:grid-cols-2 lg:items-end">
          <h2 id="apps-h" className={`${serif} text-[clamp(2.4rem,4.6vw,3.8rem)] leading-none tracking-[-0.03em]`}>{t.appsTitle}</h2>
          <p className="max-w-xl text-[17px] leading-[1.55] text-ink/70 lg:justify-self-end">{t.appsLead}</p>
        </div>
        <div className="mt-12">
          <Picker lang={lang} server={server} />
        </div>
      </section>

      <section aria-labelledby="can-h" className="bg-mist">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
          <div className="grid gap-5 lg:grid-cols-2 lg:items-end">
            <h2 id="can-h" className={`${serif} text-[clamp(2.4rem,4.6vw,3.8rem)] leading-none tracking-[-0.03em]`}>{t.canTitle}</h2>
            <p className="max-w-xl text-[17px] leading-[1.55] text-ink/70 lg:justify-self-end">{t.canLead}</p>
          </div>
          <ul className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {t.can.map((c, i) => {
              const Icon = canIcons[i];
              return (
                <li key={c.title} className="rounded-[26px] bg-surface p-6 shadow-[0_1px_2px_rgb(22_27_34/0.06)]">
                  <Icon aria-hidden className="size-6 text-accent-text" />
                  <h3 className="mt-5 text-[17px] font-medium">{c.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{c.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-16 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-32">
        <section aria-labelledby="safe-h">
          <h2 id="safe-h" className={`${serif} text-[clamp(2rem,3.6vw,3rem)] leading-none tracking-[-0.03em]`}>{t.safeTitle}</h2>
          <ul className="mt-8 divide-y divide-ink/10">
            {t.safe.map((s, i) => {
              const Icon = safeIcons[i];
              return (
                <li key={s.title} className="flex gap-4 py-5">
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink/65" />
                  <div>
                    <h3 className="text-[16px] font-medium">{s.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-ink/70">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[14px] leading-relaxed text-ink/65">
            {t.privacy}{" "}
            <Link href="/legal/privacy" className="text-accent-text underline-offset-4 hover:underline">
              {t.privacyLink}
            </Link>
          </p>
        </section>
        <section aria-labelledby="ask-h">
          <h2 id="ask-h" className={`${serif} text-[clamp(2rem,3.6vw,3rem)] leading-none tracking-[-0.03em]`}>{t.askTitle}</h2>
          <ul className="mt-8 space-y-3">
            {t.asks.map((a) => (
              <li key={a}>
                <CopyLine value={a} lang={lang} mono={false} />
              </li>
            ))}
          </ul>
          <div className="mt-10 border-t border-ink/10 pt-6">
            <h3 className="text-[16px] font-medium">{t.devTitle}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-ink/70">
              {t.dev}{" "}
              <a href="/llms.txt" className="font-mono text-[13px] text-accent-text underline-offset-4 hover:underline">
                /llms.txt
              </a>
              .
            </p>
            <div className="mt-4">
              <CopyLine value={server} lang={lang} />
            </div>
          </div>
        </section>
      </div>

      <section className="px-4 pb-6 sm:px-6">
        {/* light tokens: the ink panel stays ink in dark mode too, as the landing's */}
        <div data-theme="light" className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-ink px-6 py-24 text-center text-white sm:py-32">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-[150%] size-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/70 blur-[100px]" />
          <Mark className="relative mx-auto h-14 w-auto text-paper" />
          <h2 className={`${serif} relative mx-auto mt-8 max-w-3xl text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[1] tracking-[-0.03em]`}>{t.endTitle}</h2>
          <p className="relative mx-auto mt-6 max-w-md text-lg text-white/70">{t.endBody}</p>
          <div className="relative mt-10 flex justify-center">
            <Link href="/settings/apps" className={primary}>
              {t.connect}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
