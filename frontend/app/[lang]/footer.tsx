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

// The public site's footer, calm and editorial: the serif wordmark, one line on what Rayume is and the live status
// on the left, four quiet columns of links on the right, then a hairline with the year and the language switch.
export async function Footer() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <footer className="mt-16 border-t border-ink/10 text-[14px] lg:mt-24">
      <Container className="pb-10 pt-16 lg:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-4 lg:grid-cols-12 lg:gap-x-8">
          <div className="col-span-2 sm:col-span-4 lg:col-span-4">
            <Link href={"/"} className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-text" aria-label={t.home}>
              <Mark className="h-7 w-auto" />
              <span className={`${GeistSerifRegular.className} text-[28px] leading-none tracking-[-0.01em]`}>Rayume</span>
            </Link>
            <p className="mt-5 max-w-[34ch] leading-relaxed text-ink/70">{t.tagline}</p>
            <Status />
          </div>
          {t.columns.map(([title, items], i) => (
            <nav key={title} aria-label={title} className={i === 0 ? "lg:col-span-2 lg:col-start-5" : "lg:col-span-2"}>
              <h3 className="text-[13px] text-ink/70">{title}</h3>
              <ul className="mt-4 space-y-1">
                {items.map(([label, href]) => (
                  <li key={label}>
                    {href ? (
                      <Link href={href} className="inline-flex min-h-8 items-center py-1 leading-snug text-ink/85 underline-offset-4 transition-colors hover:text-ink hover:underline pointer-coarse:min-h-11">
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
        <div className="mt-16 flex flex-col gap-3 border-t border-ink/10 pt-6 text-[13px] text-ink/70 sm:flex-row sm:items-center sm:justify-between lg:mt-20">
          <p>© 2026 Rayume</p>
          <LangSwitch className="-mx-2" />
        </div>
      </Container>
    </footer>
  );
}
