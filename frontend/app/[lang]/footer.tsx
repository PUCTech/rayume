import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { copy, } from "@/lib/i18n";
import { getLang } from "./server-lang";
import { Mark } from "./logo";
import { Status } from "./status";
import { LangSwitch } from "./lang-switch";

// shortcut: entries without an href are plain text until their pages exist, then they become links
type Column = [string, [string, string?][]];
const text = copy<{ columns: Column[]; home: string; tagline: string }>({
  en: {
    home: "Rayume home",
    tagline: "Your day to day tool to jobhunt.",
    columns: [
      ["Product", [["How it works", "/#how"], ["Templates", "/templates"], ["Browser extension", "/#extension"], ["Job tailoring", "/#tailoring"], ["Use with your AI", "/#ai-apps"]]],
      ["Resources", [["Resume guide", "/resources/resume-guide"], ["ATS checklist", "/resources/ats-checklist"], ["Interview prep", "/resources/interview-prep"], ["Blog", "/resources/blog"], ["Docs", "/docs"]]],
      ["Company", [["About", "/about"], ["Team", "/about#team"], ["Contact", "/contact"], ["GitHub", "https://github.com/PUCTech/rayume"]]],
      ["Legal", [["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"], ["Cookies", "/legal/cookies"], ["Dispute opt-out", "/legal/terms#opt-out"]]],
    ],
  },
  "pt-BR": {
    home: "Início do Rayume",
    tagline: "Sua ferramenta do dia a dia para buscar emprego.",
    columns: [
      ["Produto", [["Como funciona", "/#how"], ["Modelos", "/templates"], ["Extensão do navegador", "/#extension"], ["Currículo para cada vaga", "/#tailoring"], ["Usar com a sua IA", "/#ai-apps"]]],
      ["Conteúdos", [["Guia de currículo", "/resources/resume-guide"], ["Checklist de ATS", "/resources/ats-checklist"], ["Preparação para entrevistas", "/resources/interview-prep"], ["Blog", "/resources/blog"], ["Documentação", "/docs"]]],
      ["Empresa", [["Sobre", "/about"], ["Equipe", "/about#team"], ["Contato", "/contact"], ["GitHub", "https://github.com/PUCTech/rayume"]]],
      ["Legal", [["Privacidade", "/legal/privacy"], ["Termos", "/legal/terms"], ["Cookies", "/legal/cookies"], ["Recusar a arbitragem", "/legal/terms#opt-out"]]],
    ],
  },
});

// The public site's footer: the wordmark, the tagline and the live status on the left, four quiet columns of links,
// then a hairline bar with the year and the language switch.
export async function Footer() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <footer className="mx-auto max-w-6xl px-4 pb-10 pt-24 text-[14px] sm:px-6">
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-4 lg:grid-cols-[1.7fr_repeat(4,1fr)]">
        <div className="col-span-2 sm:col-span-4 lg:col-span-1">
          <Link href={"/"} className="inline-flex items-center gap-2" aria-label={t.home}>
            <Mark className="h-6 w-auto" />
            <span className={`${GeistSerifRegular.className} text-[22px] leading-none`}>Rayume</span>
          </Link>
          <p className="mt-4 max-w-64 leading-relaxed text-ink/70">{t.tagline}</p>
          <Status />
        </div>
        {t.columns.map(([title, items]) => (
          <nav key={title} aria-label={title}>
            <h3 className="text-[13px] font-medium text-ink">{title}</h3>
            <ul className="mt-4 space-y-3 text-ink/70">
              {items.map(([label, href]) => (
                <li key={label}>
                  {href ? (
                    <Link href={href} className="transition-colors hover:text-ink">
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
      <div className="mt-20 flex flex-col gap-3 border-t border-ink/[0.08] pt-6 text-[13px] text-ink/70 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 Rayume</p>
        <LangSwitch className="-mx-2" />
      </div>
    </footer>
  );
}
