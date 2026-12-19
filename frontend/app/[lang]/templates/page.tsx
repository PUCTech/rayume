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
  en: { title: "Templates", lead: "The Overleaf favorites and our own, each shown with a real resume. Start with a pick, or search the lot." },
  "pt-BR": { title: "Modelos", lead: "Os favoritos do Overleaf e os nossos, cada um com um currículo de verdade. Comece por uma sugestão ou busque entre todos." },
});

// A quiet wash head (it runs up under the nav pill), then the browser: picks, a sticky search bar, filters and the grid.
export default async function Templates() {
  const templates = await listTemplates();
  const t = text[await getLang()];
  return (
    <>
      <header className="border-b border-ink/[0.06] bg-wash pt-28 sm:pt-32">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-5 pb-12 pt-6 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pb-16 lg:pt-12">
          <h1 className="font-heading text-[clamp(2.6rem,5.4vw,4.5rem)] leading-[1.02] tracking-[-0.025em] lg:col-span-7">{t.title}</h1>
          <p className="max-w-[46ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px] lg:col-span-5 lg:col-start-8 lg:mb-2 lg:self-end">{t.lead}</p>
        </div>
      </header>
      <Browser templates={templates} />
    </>
  );
}
