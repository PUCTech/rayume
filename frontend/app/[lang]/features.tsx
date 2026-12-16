import Link from "next/link";
import { DemoVideo } from "./demo-video";
import { copy } from "@/lib/i18n";
import { getLang } from "./server-lang";

const text = copy({
  en: {
    tTitle: "One resume, tailored to every job.",
    tBody: "Paste a posting and Rayume rewrites your experience in its words, so the recruiter and the ATS both see the match.",
    tPoints: ["Paste the posting, or save it from LinkedIn or any job page with the extension", "It picks the experience that fits and words it the way the posting does", "Each job gets its own version; the original stays as it was", "Saved and applied jobs live together in your job notebook"],
    tLink: "Tailor a resume",
    tVideo: "Rayume tailoring a resume to a backend internship posting in the editor",
    tCaption: "It rewords what you did. It never invents what you didn't.",
    eTitle: "Tailor it from the job post.",
    eBody: "The Rayume extension works on LinkedIn, Greenhouse, Lever, Workday, Gupy and most job pages. One click saves a job or tailors your resume to it, and the PDF is ready before you reach the Apply button.",
    ePoints: ["Open a job and click Rayume", "Save it for later, or tailor your resume to it right there", "Download the PDF, or ask for changes in the chat", "Close the popup any time: it picks up where you left off"],
    eLink: "Get the extension",
    eVideo: "The Rayume extension tailoring a resume from a LinkedIn job and taking a change in its chat",
    aTitle: "Or ask for it in Claude.",
    aBody: "Connect Rayume to the AI app you already pay for. It reads your experience and saved jobs, writes and tailors resumes, switches the template or the font, and shows you the PDF right in the chat.",
    aConnect: "Connect an app",
    aDocs: "Read the docs",
    aApps: "Works with",
  },
  "pt-BR": {
    tTitle: "Um currículo, adaptado a cada vaga.",
    tBody: "Cole uma vaga e o Rayume reescreve sua experiência com as palavras dela, para o recrutador e o ATS verem que combina.",
    tPoints: ["Cole a vaga, ou salve direto do LinkedIn ou de qualquer site de vagas com a extensão", "Ele escolhe a experiência que combina e escreve do jeito que a vaga escreve", "Cada vaga ganha sua própria versão; o original fica como estava", "Vagas salvas e candidaturas ficam juntas no seu caderno de vagas"],
    tLink: "Adaptar um currículo",
    tVideo: "O Rayume adaptando um currículo a uma vaga de estágio em backend no editor",
    tCaption: "Ele reescreve o que você fez. Nunca inventa o que você não fez.",
    eTitle: "Adapte direto da vaga.",
    eBody: "A extensão do Rayume funciona no LinkedIn, Greenhouse, Lever, Workday, Gupy e na maioria dos sites de vagas. Um clique salva a vaga ou adapta seu currículo a ela, e o PDF fica pronto antes de você chegar no botão Candidatar-se.",
    ePoints: ["Abra uma vaga e clique no Rayume", "Salve para depois, ou adapte seu currículo ali mesmo", "Baixe o PDF, ou peça mudanças no chat", "Feche o popup quando quiser: ele continua de onde parou"],
    eLink: "Baixar a extensão",
    eVideo: "A extensão do Rayume adaptando um currículo a partir de uma vaga do LinkedIn e fazendo uma mudança pelo chat",
    aTitle: "Ou peça direto no Claude.",
    aBody: "Conecte o Rayume ao app de IA que você já paga. Ele lê sua experiência e as vagas salvas, escreve e adapta currículos, troca o modelo ou a fonte e mostra o PDF ali mesmo no chat.",
    aConnect: "Conectar um app",
    aDocs: "Ler a documentação",
    aApps: "Funciona com",
  },
});

// Landing sections the footer links to: job tailoring (#tailoring), the browser extension (#extension) and AI apps
// (#ai-apps).
// Same build as the editor section: a heading, a short claim, ticked points and a picture of the product.

const heading = "text-[clamp(2.4rem,4.6vw,3.8rem)] leading-[1] tracking-[-0.03em]";
const link = "mt-9 inline-flex min-h-11 items-center text-[15px] font-medium text-accent-text underline-offset-4 hover:underline";

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-8 max-w-md space-y-3 text-[15px] text-ink/80">
      {items.map((p) => (
        <li key={p} className="flex gap-3">
          <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-accent-text" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 10.5 3.2 3L15 7" />
          </svg>
          {p}
        </li>
      ))}
    </ul>
  );
}

export async function Tailoring({ serif }: { serif: string }) {
  const t = text[await getLang()];
  return (
    <section id="tailoring" aria-labelledby="tailoring-h" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:py-36">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="tailoring-h" className={`${serif} ${heading} max-w-xl`}>
            {t.tTitle}
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/65">
            {t.tBody}
          </p>
          <Points items={t.tPoints} />
          <Link href="/jobs" className={link}>
            {t.tLink}
          </Link>
        </div>

        <figure className="relative mx-auto w-full">
          <DemoVideo name="tailoring" label={t.tVideo} />
          <figcaption className="mt-4 text-center text-sm text-ink/65">{t.tCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

// the built zip itself: the release page also lists GitHub's "Source code" zips, which people grab by mistake
const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";

export async function Extension({ serif }: { serif: string }) {
  const t = text[await getLang()];
  return (
    <section id="extension" aria-labelledby="extension-h" className="relative scroll-mt-24 overflow-hidden bg-mist py-28 lg:py-36">
      <div aria-hidden className="pointer-events-none absolute right-[10%] top-1/2 size-[36rem] -translate-y-1/2 rounded-full bg-accent/20 blur-[120px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20">

        <div>
          <h2 id="extension-h" className={`${serif} ${heading} max-w-xl`}>
            {t.eTitle}
          </h2>
          {/* /75: the accent glow behind it takes /65 under AA */}
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/75">
            {t.eBody}
          </p>
          <Points items={t.ePoints} />
          <a href={extensionUrl} className={link}>
            {t.eLink}
          </a>
        </div>

        <figure className="relative mx-auto w-full lg:order-first">
          <DemoVideo name="extension" label={t.eVideo} />
        </figure>
      </div>
    </section>
  );
}

// the apps Settings, Connected apps sets up (settings/apps/apps.tsx), by their own marks
const aiApps = [
  { name: "Claude", logo: "/logos/apps/claude.svg" },
  { name: "ChatGPT", logo: "/logos/apps/openai.svg" },
  { name: "Grok", logo: "/logos/apps/grok.svg" },
  { name: "Claude Code", logo: "/logos/apps/claude-code.svg" },
  { name: "Codex", logo: "/logos/apps/codex.svg" },
  { name: "Cursor", logo: "/logos/apps/cursor.svg" },
];

const primary =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-accent-deep px-6 text-[15px] font-medium text-white shadow-[0_8px_24px_-8px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_1px_0_rgb(255_255_255/0.25)] transition hover:bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--color-accent-deep))] active:scale-[0.97]";

// A banner more than a section: one white panel on paper, the claim beside the apps it works with
export async function AiApps({ serif }: { serif: string }) {
  const t = text[await getLang()];
  return (
    <section id="ai-apps" aria-labelledby="ai-apps-h" className="scroll-mt-24 mx-auto max-w-6xl px-4 pt-28 sm:px-6 lg:pt-36">
      <div className="grid items-center gap-10 rounded-[36px] bg-surface p-6 shadow-[0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:p-14">
        <div>
          <h2 id="ai-apps-h" className={`${serif} ${heading} max-w-xl`}>
            {t.aTitle}
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/65">{t.aBody}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/settings/apps" className={primary}>
              {t.aConnect}
            </Link>
            <Link href="/docs/connect" className="inline-flex min-h-11 items-center text-[15px] font-medium text-accent-text underline-offset-4 hover:underline">
              {t.aDocs}
            </Link>
          </div>
        </div>
        <div>
          <p className="text-sm text-ink/65">{t.aApps}</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
            {aiApps.map((a) => (
              <li key={a.name} className="flex min-h-12 items-center gap-2.5 rounded-2xl bg-mist px-3 py-2.5 text-[14px] font-medium">
                {a.logo.includes("claude") ? (
                  // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs, nothing for next/image to optimise
                  <img src={a.logo} alt="" aria-hidden className="size-5 shrink-0" />
                ) : (
                  // the one-colour marks take the ink as a mask, as on Connected apps, so they follow the theme
                  <span aria-hidden className="size-5 shrink-0 bg-ink" style={{ mask: `url(${a.logo}) center / contain no-repeat` }} />
                )}
                {a.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
