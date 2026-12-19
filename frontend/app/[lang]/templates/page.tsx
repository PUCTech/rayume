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
  en: { title: "Templates", lead: "The Overleaf favorites and our own, each shown with a real resume. Search them all, or filter by what you need." },
  "pt-BR": { title: "Modelos", lead: "Os favoritos do Overleaf e os nossos, cada um com um currículo de verdade. Busque entre todos ou filtre pelo que precisa." },
});

// One ground, top to bottom: a compact head (title and lead on one line), then the browser right under it: a
// search bar that sticks under the nav pill, the filters and the grid.
export default async function Templates() {
  const templates = await listTemplates();
  const t = text[await getLang()];
  return (
    <>
      {/* above the bar's paper (z-40), which reaches up behind the nav once the bar sticks */}
      <header className="relative z-40">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 pb-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:pb-6">
          <h1 className="font-heading text-[clamp(2.4rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.025em]">{t.title}</h1>
          <p className="max-w-[52ch] text-[16px] leading-[1.55] text-ink/70 lg:pb-1.5">{t.lead}</p>
        </div>
      </header>
      <Browser templates={templates} />
    </>
  );
}
