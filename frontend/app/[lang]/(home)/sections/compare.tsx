import { copy } from "@/lib/i18n";
import { Reveal } from "@/components/site";
import { getLang } from "../../server-lang";
import { Mark } from "../../logo";
import { BrandLogo } from "../brand-logo";
import { Chapter, Statement } from "../kit";

type Tick = "yes" | "part" | "no";
const tools: { name: string; logo?: string; brand?: string; cells: Tick[] }[] = [
  { name: "Rayume", cells: ["yes", "yes", "yes", "yes"] },
  { name: "Teal", logo: "/logos/tools/teal.svg", brand: "#005149", cells: ["yes", "yes", "no", "no"] },
  { name: "Huntr", logo: "/logos/tools/huntr.png", cells: ["yes", "yes", "no", "part"] },
  { name: "Rezi", logo: "/logos/tools/rezi.png", cells: ["yes", "part", "no", "yes"] },
  { name: "Overleaf", logo: "/logos/tools/overleaf.svg", cells: ["no", "no", "yes", "no"] },
  { name: "ChatGPT", logo: "/logos/apps/openai.svg", brand: "var(--color-ink)", cells: ["part", "no", "part", "yes"] },
];

const text = copy({
  en: {
    title: "Other tools do parts of this.",
    rest: "Some write, some track, some set the page. Rayume does all of it for the same job, so nothing gets copied between tabs.",
    caption: "What Rayume, Teal, Huntr, Rezi, Overleaf and ChatGPT each do",
    tool: "Tool",
    cols: [
      ["Tailors", "your resume to each job"],
      ["Tracks", "every job you applied to"],
      ["LaTeX", "pages, and the source"],
      ["AI apps", "can work in it"],
    ],
    tick: { yes: "Yes", part: "Partly", no: "No" },
    note: "Half a circle means it does part of it. Checked in December 2026.",
  },
  "pt-BR": {
    title: "Outras ferramentas fazem partes disso.",
    rest: "Umas escrevem, umas organizam, umas montam a página. O Rayume faz tudo para a mesma vaga, e você não copia nada de uma aba para outra.",
    caption: "O que Rayume, Teal, Huntr, Rezi, Overleaf e ChatGPT fazem",
    tool: "Ferramenta",
    cols: [
      ["Adapta", "o currículo a cada vaga"],
      ["Organiza", "suas candidaturas"],
      ["LaTeX", "na página e no código"],
      ["IA", "Claude e outros trabalham nele"],
    ],
    tick: { yes: "Sim", part: "Em parte", no: "Não" },
    note: "Meio círculo quer dizer que faz uma parte. Conferido em dezembro de 2026.",
  },
});

function Cell({ v, us, label }: { v: Tick; us: boolean; label: string }) {
  return (
    <span className={`inline-flex align-middle ${us ? "text-accent-text" : v === "yes" ? "text-ink" : v === "part" ? "text-ink/65" : "text-ink/30"}`}>
      <svg aria-hidden viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth={v === "yes" ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round">
        {v === "yes" ? (
          <path d="m3 8.5 3.2 3.2L13 4.5" />
        ) : v === "part" ? (
          <>
            <circle cx="8" cy="8" r="5" />
            <path d="M8 3a5 5 0 0 1 0 10z" fill="currentColor" stroke="none" />
          </>
        ) : (
          <path d="M5 8h6" />
        )}
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export async function Compare() {
  const t = text[await getLang()];
  return (
    <Chapter ground="right" id="why" labelledBy="why-title">
      <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-12">
        <Statement id="why-title" rest={t.rest} className="lg:col-span-4 lg:max-w-[14ch]!">
          {t.title}
        </Statement>
        <Reveal className="lg:col-span-8">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left">
            <caption className="sr-only">{t.caption}</caption>
            <colgroup>
              <col className="w-[29%] md:w-[24%]" />
              <col span={4} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t.tool}</span>
                </th>
                {t.cols.map(([a, b]) => (
                  <th key={a} scope="col" className="px-1 pb-4 align-bottom text-[13px] font-medium leading-5 md:px-3 md:text-[15px]">
                    {a} <span className="block font-normal text-ink/65 max-md:sr-only md:text-[14px]">{b}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tools.map((o, i) => (
                <tr key={o.name} className={i ? "" : "bg-tint text-accent-text"}>
                  <th scope="row" className={`h-14 pl-2 text-[15px] font-medium max-[359px]:text-[13px] md:pl-5 md:text-[17px] ${i ? "" : "rounded-l-xl"}`}>
                    <span className="flex items-center gap-1.5 md:gap-2.5">
                      <span className="grid size-4 shrink-0 md:size-5 place-items-center">
                        {o.brand && o.logo ? (
                          <BrandLogo src={o.logo} color={o.brand} size={18} />
                        ) : o.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={o.logo} alt="" width={20} height={20} className="size-full object-contain" />
                        ) : (
                          <Mark className="h-full w-auto" />
                        )}
                      </span>
                      {o.name}
                    </span>
                  </th>
                  {o.cells.map((v, k) => (
                    <td key={k} className={`px-1 md:px-3 ${!i && k === 3 ? "rounded-r-xl" : ""}`}>
                      <Cell v={v} us={!i} label={t.tick[v]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-5 pl-2 text-[13px] leading-5 text-ink/65 md:pl-5">{t.note}</p>
        </Reveal>
      </div>
    </Chapter>
  );
}
