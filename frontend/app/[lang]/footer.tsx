import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { copy } from "@/lib/i18n";
import { Container } from "@/components/site";
import { getLang } from "./server-lang";
import { Mark } from "./logo";
import { Status } from "./status";
import { LangSwitch } from "./lang-switch";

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

// The public site's footer: the hero's pool blue rising from the paper, the wordmark, one line on Rayume and the live
// status beside four columns of links, the year and the language switch, then the wordmark again, set as large as
// the page is wide and cut by the bottom edge, like the masthead of a printed page turned upside down.
export async function Footer() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <footer className="mt-12 overflow-hidden bg-[linear-gradient(to_bottom,var(--color-paper),color-mix(in_oklab,var(--color-pool)_70%,var(--color-paper))_55%)] text-[14px] lg:mt-16">
      <Container className="pt-12 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:grid-cols-12 lg:gap-x-8">
          <div className="col-span-2 sm:col-span-4 lg:col-span-4">
            <Link href={"/"} className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-text" aria-label={t.home}>
              <Mark className="h-7 w-auto" />
              <span className={`${GeistSerifRegular.className} text-[28px] leading-none tracking-[-0.01em]`}>Rayume</span>
            </Link>
            <p className="mt-4 max-w-[34ch] leading-relaxed text-ink/70">{t.tagline}</p>
            <Status />
          </div>
          {t.columns.map(([title, items], i) => (
            <nav key={title} aria-label={title} className={i === 0 ? "lg:col-span-2 lg:col-start-5" : "lg:col-span-2"}>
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
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-ink/10 pt-5 text-[13px] text-ink/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Rayume</p>
          <LangSwitch className="-mx-2" />
        </div>
      </Container>
      {/* the wordmark as wide as the page, cut by the bottom edge; decorative (the logo link above names it) */}
      <p
        aria-hidden
        className={`${GeistSerifRegular.className} pointer-events-none mt-4 select-none whitespace-nowrap text-center text-[25.5vw] leading-[0.72] tracking-[-0.045em] text-ink/[0.07] [margin-bottom:-0.12em]`}
      >
        Rayume
      </p>
    </footer>
  );
}
