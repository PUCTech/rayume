import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { copy } from "@/lib/i18n";
import { Container } from "@/components/site";
import { getLang } from "./server-lang";
import { Mark } from "./logo";
import { Status } from "./status";
import { LangSwitch } from "./lang-switch";
import { FooterPicker, FooterWater } from "./footer-picker";

// shortcut: entries without an href are plain text until their pages exist, then they become links
type Column = [string, [string, string?][]];
const text = copy<{ columns: Column[]; home: string; tagline: string }>({
  en: {
    home: "Rayume home",
    tagline: "Resumes for your first tech job, written with you and typeset in LaTeX.",
    columns: [
      ["Product", [["How it works", "/#how"], ["Templates", "/templates"], ["Browser extension", "/#extension"], ["Job tailoring", "/#tailoring"], ["Use with your AI", "/#ai-apps"]]],
      ["Resources", [["Resume guide", "/resources/resume-guide"], ["ATS checklist", "/resources/ats-checklist"], ["Interview prep", "/resources/interview-prep"], ["Blog", "/resources/blog"], ["Docs", "/docs"]]],
      ["Company", [["About", "/about"], ["Team", "/about#team"], ["Contact", "/contact"], ["GitHub", "https://github.com/PUCTech/rayume"]]],
      ["Legal", [["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"], ["Cookies", "/legal/cookies"], ["Dispute opt-out", "/legal/terms#opt-out"]]],
    ],
  },
  "pt-BR": {
    home: "Início do Rayume",
    tagline: "Currículos para o seu primeiro emprego em tecnologia, escritos com você e diagramados em LaTeX.",
    columns: [
      ["Produto", [["Como funciona", "/#how"], ["Modelos", "/templates"], ["Extensão do navegador", "/#extension"], ["Currículo para cada vaga", "/#tailoring"], ["Usar com a sua IA", "/#ai-apps"]]],
      ["Conteúdos", [["Guia de currículo", "/resources/resume-guide"], ["Checklist de ATS", "/resources/ats-checklist"], ["Preparação para entrevistas", "/resources/interview-prep"], ["Blog", "/resources/blog"], ["Documentação", "/docs"]]],
      ["Empresa", [["Sobre", "/about"], ["Equipe", "/about#team"], ["Contato", "/contact"], ["GitHub", "https://github.com/PUCTech/rayume"]]],
      ["Legal", [["Privacidade", "/legal/privacy"], ["Termos", "/legal/terms"], ["Cookies", "/legal/cookies"], ["Recusar a arbitragem", "/legal/terms#opt-out"]]],
    ],
  },
});

const serif = GeistSerifRegular.className;
const close = copy({
  en: { line: "Your first tech job starts with one good page.", build: "Build my resume" },
  "pt-BR": { line: "Seu primeiro emprego em tecnologia começa com uma boa página.", build: "Criar meu currículo" },
});

// shortcut: four versions of the footer are rendered and globals.css ("Footer versions") shows one; ?footer=<id>
// switches them while one is chosen (FooterPicker). Keep the chosen one, delete the rest and the picker.
export const footers = ["wordmark", "water", "night", "letter"] as const;

function Brand({ t }: { t: (typeof text)["en"] }) {
  return (
    <>
      <Link href={"/"} className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-text" aria-label={t.home}>
        <Mark className="h-7 w-auto" />
        <span className={`${serif} text-[28px] leading-none tracking-[-0.01em]`}>Rayume</span>
      </Link>
      <p className="mt-4 max-w-[34ch] leading-relaxed text-ink/70">{t.tagline}</p>
      <Status />
    </>
  );
}

function Columns({ t, className = "" }: { t: (typeof text)["en"]; className?: string }) {
  return (
    <>
      {t.columns.map(([title, items], i) => (
        <nav key={title} aria-label={title} className={i === 0 ? className : "lg:col-span-2"}>
          <h3 className="text-[13px] font-medium text-ink">{title}</h3>
          <ul className="mt-3 space-y-0.5">
            {items.map(([label, href]) => (
              <li key={label}>
                {href ? (
                  <Link href={href} className="inline-flex min-h-8 items-center py-0.5 leading-snug text-ink/75 underline-offset-4 transition-colors hover:text-ink hover:underline pointer-coarse:min-h-11">
                    {label}
                  </Link>
                ) : (
                  label
                )}
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </>
  );
}

function Legal() {
  return (
    <div className="flex flex-col gap-3 border-t border-ink/10 pt-5 text-[13px] text-ink/70 sm:flex-row sm:items-center sm:justify-between">
      <p>© 2026 Rayume</p>
      <LangSwitch className="-mx-2" />
    </div>
  );
}

// the brand column and four link columns, the grid every version shares
function Grid({ t }: { t: (typeof text)["en"] }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:grid-cols-12 lg:gap-x-8">
      <div className="col-span-2 sm:col-span-4 lg:col-span-4">
        <Brand t={t} />
      </div>
      <Columns t={t} className="lg:col-span-2 lg:col-start-5" />
    </div>
  );
}

// The public site's footer (one of four versions while one is chosen, see `footers`).
// wordmark: the pool blue rising from the paper, the grid, then "Rayume" as wide as the page in a blue fading into
//   the water, cut by the bottom edge.
// water: the hero's caustics come back under a large closing line and the call, the grid below.
// night: the footer on the dark theme's ground, the closing line large, the wordmark as an outline.
// letter: no art at all; the closing line set very large across the page, the links in a ruled row under it.
export async function Footer() {
  const lang = await getLang();
  const t = text[lang];
  const c = close[lang];
  return (
    <>
      <footer data-v="wordmark" className="footer-v mt-12 overflow-hidden bg-[linear-gradient(to_bottom,var(--color-paper),color-mix(in_oklab,var(--color-pool)_75%,var(--color-paper))_50%)] text-[14px] lg:mt-16">
        <Container className="pt-12 lg:pt-16">
          <Grid t={t} />
          <div className="mt-12">
            <Legal />
          </div>
        </Container>
        <p
          aria-hidden
          className={`${serif} pointer-events-none mt-2 select-none whitespace-nowrap bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-accent)_22%,transparent),transparent_85%)] bg-clip-text text-center text-[25.5vw] leading-[0.74] tracking-[-0.045em] text-transparent [margin-bottom:-0.1em]`}
        >
          Rayume
        </p>
      </footer>

      <footer data-v="water" className="footer-v relative isolate mt-12 overflow-hidden text-[14px] lg:mt-16">
        <div aria-hidden className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_30%)]">
          <FooterWater />
        </div>
        <Container className="pb-8 pt-24 lg:pt-32">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className={`${serif} max-w-[16ch] text-[clamp(2.5rem,5.5vw,4.75rem)] leading-[1] tracking-[-0.03em]`}>{c.line}</p>
            <Link href="/signup" className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent-deep px-6 text-[15px] font-medium text-white transition hover:-translate-y-px hover:bg-accent-hover">
              {c.build}
            </Link>
          </div>
          <div className="mt-16 rounded-[20px] bg-paper/80 p-6 shadow-card backdrop-blur-sm sm:p-8 lg:mt-20">
            <Grid t={t} />
            <div className="mt-10">
              <Legal />
            </div>
          </div>
        </Container>
      </footer>

      <footer data-v="night" data-theme="dark" className="footer-v mt-12 overflow-hidden bg-paper text-[14px] text-ink lg:mt-16">
        <Container className="pt-16 lg:pt-24">
          <div className="flex flex-col gap-8 border-b border-ink/10 pb-14 lg:flex-row lg:items-end lg:justify-between lg:pb-20">
            <p className={`${serif} max-w-[16ch] text-[clamp(2.5rem,5.5vw,4.75rem)] leading-[1] tracking-[-0.03em]`}>{c.line}</p>
            <Link href="/signup" className="inline-flex h-12 shrink-0 items-center rounded-full bg-accent-deep px-6 text-[15px] font-medium text-white transition hover:-translate-y-px hover:bg-accent-hover">
              {c.build}
            </Link>
          </div>
          <div className="pt-12">
            <Grid t={t} />
          </div>
          <div className="mt-12">
            <Legal />
          </div>
        </Container>
        <p
          aria-hidden
          className={`${serif} pointer-events-none mt-4 select-none whitespace-nowrap text-center text-[25.5vw] leading-[0.74] tracking-[-0.045em] text-transparent [-webkit-text-stroke:1px_color-mix(in_oklab,var(--color-ink)_22%,transparent)] [margin-bottom:-0.1em]`}
        >
          Rayume
        </p>
      </footer>

      <footer data-v="letter" className="footer-v mt-12 text-[14px] lg:mt-16">
        <Container className="pb-10 pt-12 lg:pt-16">
          <div className="border-t border-ink/15 pt-10 lg:pt-14">
            <Link href={"/"} aria-label={t.home} className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-text">
              <Mark className="h-6 w-auto" />
              <span className={`${serif} text-[24px] leading-none`}>Rayume</span>
            </Link>
            <p className={`${serif} mt-8 max-w-[22ch] text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.98] tracking-[-0.035em]`}>
              {c.line}{" "}
              <Link href="/signup" className="text-accent-text underline decoration-accent-text/30 decoration-[0.06em] underline-offset-[0.12em] transition hover:decoration-accent-text">
                {c.build}.
              </Link>
            </p>
          </div>
          <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-ink/10 pt-8 sm:grid-cols-4 lg:grid-cols-12 lg:gap-x-8">
            <div className="col-span-2 sm:col-span-4 lg:col-span-4">
              <p className="max-w-[34ch] leading-relaxed text-ink/70">{t.tagline}</p>
              <Status />
            </div>
            <Columns t={t} className="lg:col-span-2 lg:col-start-5" />
          </div>
          <div className="mt-12">
            <Legal />
          </div>
        </Container>
      </footer>
      <FooterPicker />
    </>
  );
}
