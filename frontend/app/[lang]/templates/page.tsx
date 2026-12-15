import { shareIn } from "../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Browser } from "./browser";
import { listTemplates } from "./api";

const serif = GeistSerifRegular.className;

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
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:pt-10">
      <Browser templates={templates}>
        <div>
          <h1 className={`${serif} text-[clamp(2.2rem,4vw,3rem)] leading-none tracking-[-0.03em]`}>{t.title}</h1>
          <p className="mt-2 text-ink/65">{t.lead}</p>
        </div>
      </Browser>
    </div>
  );
}
