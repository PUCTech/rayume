import { shareIn } from "../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../server-lang";
import { Browser } from "./browser";
import { listTemplates } from "./api";
import { templateOf } from "./data";
import { pageTitle } from "@/components/site";
import { PageSky } from "../page-sky";
import { Fan } from "./fan";


export const generateMetadata = shareIn({
  en: ["Templates · Rayume", "LaTeX resume templates that take your own resume in one click, each shown filled in with a real one."],
  "pt-BR": ["Modelos · Rayume", "Modelos de currículo em LaTeX que recebem o seu em um clique, cada um mostrado com um currículo de verdade."],
});

const text = copy({
  en: { title: "LaTeX templates, already filled in.", lead: "Overleaf favorites and our own. Every one takes your resume, so pick by looks and switch any time." },
  "pt-BR": { title: "Modelos em LaTeX, já preenchidos.", lead: "Favoritos do Overleaf e os nossos. Todos recebem o seu currículo: escolha pelo visual e troque quando quiser." },
});

// The head, with a hand of real pages behind the search bar, then the browser: a search bar that sticks under the
// nav, the filters and the grid. Only the templates Rayume can fill are listed; an import it can't keeps its own page and
// its line in the sitemap, which reads the same list whole.
export default async function Templates() {
  const templates = (await listTemplates()).filter((t) => templateOf(t.slug));
  const t = text[await getLang()];
  return (
    <>
      {/* above the bar's paper (z-40), which reaches up behind the nav once the bar sticks */}
      <header className="relative isolate z-40 -mt-24 overflow-hidden pt-24">
        <PageSky className="top-0!" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 px-5 sm:px-8 md:grid-cols-2 md:gap-24 lg:gap-8">
          <div className="relative z-10 py-8 md:self-center lg:py-14">
            <h1 className={`${pageTitle} max-w-[15ch]`}>{t.title}</h1>
            <p className="mt-5 max-w-[44ch] text-[17px] leading-[1.6] text-ink/80 sm:text-[18px]">{t.lead}</p>
          </div>
          <div className="h-48 md:h-72 lg:h-96">
            <Fan />
          </div>
        </div>
      </header>
      <Browser templates={templates} />
    </>
  );
}
