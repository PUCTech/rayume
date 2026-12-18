import { shareIn } from "../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { Browser } from "./browser";
import { listTemplates } from "./api";


export const generateMetadata = shareIn({
  en: ["Templates · Rayume", "Every LaTeX resume template Rayume can typeset, shown filled in with a real resume."],
  "pt-BR": ["Modelos · Rayume", "Todos os modelos de currículo em LaTeX que o Rayume sabe diagramar, preenchidos com um currículo de verdade."],
});

const text = copy({
  en: { title: "Templates", lead: "The Overleaf favorites and our own, each shown with a real resume." },
  "pt-BR": { title: "Modelos", lead: "Os favoritos do Overleaf e os nossos, cada um com um currículo de verdade." },
});

export default async function Templates() {
  const templates = await listTemplates();
  const t = text[await getLang()];
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-16 sm:px-8 lg:pt-24">
      <Browser templates={templates}>
        <div>
          <h1 className="font-heading text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.025em]">{t.title}</h1>
          <p className="mt-4 max-w-[44ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px]">{t.lead}</p>
        </div>
      </Browser>
    </div>
  );
}
