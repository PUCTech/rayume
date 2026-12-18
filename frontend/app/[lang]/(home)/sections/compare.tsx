import { copy } from "@/lib/i18n";
import { Section, SectionHead, Reveal } from "@/components/site";
import { getLang } from "../../server-lang";
import { BrandMark, type Brand } from "../../brands";
import { Mark } from "../../logo";

type Tick = "yes" | "part" | "no";
const tools: { name: string; brand?: Brand; cells: Tick[] }[] = [
  { name: "Rayume", cells: ["yes", "yes", "yes", "yes"] },
  { name: "Canva", brand: "canva", cells: ["part", "part", "no", "yes"] },
  { name: "Word", brand: "word", cells: ["yes", "part", "no", "yes"] },
  { name: "Google Docs", brand: "docs", cells: ["yes", "part", "no", "yes"] },
  { name: "Notion", brand: "notion", cells: ["no", "part", "no", "yes"] },
  { name: "Overleaf", brand: "overleaf", cells: ["yes", "no", "no", "no"] },
  { name: "ChatGPT", brand: "openai", cells: ["no", "yes", "part", "yes"] },
];

const text = copy({
  en: {
    title: "Why not just use what you already have?",
    lead: "Every other tool does one part of the job. Rayume does all four.",
    caption: "How Rayume compares with other resume tools",
    criteria: [["Reads well in ATS", "ATS"], ["Writes it with you", "Writes"], ["Tailors to each job", "Tailors"], ["No code", "No code"]],
    notes: ["Writes it, tailors it, typesets it. You just hit send.", "Gorgeous, until the ATS reads it as alphabet soup.", "Move one bullet and a mystery page two appears.", "Free, fine, and identical to the other 400 applicants.", "Cute as a link. Exports like a ransom note.", "Stunning, right after you spend a weekend learning LaTeX.", "Calls you “synergy-driven.” Formatting not included."],
    tick: { yes: "Yes", part: "Partly", no: "No" },
    tool: "Tool",
    note: "Note",
  },
  "pt-BR": {
    title: "Por que não usar o que você já tem?",
    lead: "Cada ferramenta faz uma parte do trabalho. O Rayume faz as quatro.",
    caption: "Como o Rayume se compara a outras ferramentas de currículo",
    criteria: [["Lido direito pelo ATS", "ATS"], ["Escreve com você", "Escreve"], ["Adapta a cada vaga", "Adapta"], ["Sem código", "Sem código"]],
    notes: ["Escreve, adapta e diagrama. Você só aperta enviar.", "Lindo, até o ATS ler como sopa de letrinhas.", "Mexa em um tópico e surge uma página dois misteriosa.", "De graça, ok, e igualzinho ao dos outros 400 candidatos.", "Fofo como link. Exporta como bilhete de sequestro.", "Impecável, logo depois de você passar um fim de semana aprendendo LaTeX.", "Te chama de “orientado a sinergia”. Formatação não inclusa."],
    tick: { yes: "Sim", part: "Em parte", no: "Não" },
    tool: "Ferramenta",
    note: "Observação",
  },
});

function Mark3({ v, us, label }: { v: Tick; us: boolean; label: string }) {
  return (
    <span className="inline-flex">
      <span aria-hidden className={`grid size-6 place-items-center rounded-full ${v === "yes" ? (us ? "bg-accent-deep text-white" : "bg-ink/[0.07] text-ink") : v === "part" ? "text-ink/60" : "text-ink/30"}`}>
        {v === "yes" ? (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>
        ) : v === "part" ? (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="5.5" /><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" stroke="none" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4.5 8h7" /></svg>
        )}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

// Why not other tools: a hairline table on paper, the Rayume row lifted onto white. Desktop shows the one-liners in
// their own column; phones keep a compact matrix with short headers and the one-liner under each name.
export async function Compare() {
  const t = text[await getLang()];
  return (
    <Section id="why" labelledBy="why-h">
      <SectionHead id="why-h" title={t.title} lead={t.lead} titleWidth="max-w-[16ch]" />
      <Reveal className="mt-12 lg:mt-16">
        <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[15px]">
          <caption className="sr-only">{t.caption}</caption>
          <colgroup>
            <col className="w-[46%] sm:w-[34%] lg:w-[18%]" />
            <col span={4} />
            <col className="max-lg:hidden lg:w-[38%]" />
          </colgroup>
          <thead>
            <tr className="text-[13px] text-ink/70">
              <th scope="col" className="border-b border-ink/15 pb-3 pl-3 font-normal sm:pl-4">
                <span className="sr-only">{t.tool}</span>
              </th>
              {t.criteria.map(([label, short]) => (
                <th key={label} scope="col" className="border-b border-ink/15 px-1 pb-3 text-center align-bottom font-normal leading-tight">
                  <span className="lg:hidden">
                    <abbr title={label} className="no-underline">{short}</abbr>
                  </span>
                  <span className="max-lg:hidden">{label}</span>
                </th>
              ))}
              <th scope="col" className="border-b border-ink/15 pb-3 pl-6 font-normal max-lg:hidden">
                <span className="sr-only">{t.note}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tools.map((row, i) => {
              const us = !row.brand;
              // the Rayume row sits on white with rounded ends; the rest are hairline rows on paper
              const cell = us ? "bg-surface py-4 sm:py-5" : `py-4 ${i > 1 ? "border-t border-ink/10" : ""}`;
              return (
                <tr key={row.name}>
                  <th scope="row" className={`${cell} pl-3 pr-2 text-left align-middle font-normal sm:pl-4 ${us ? "rounded-l-2xl" : ""}`}>
                    <span className="flex items-center gap-2.5">
                      {row.brand ? <BrandMark brand={row.brand} className="size-4 shrink-0 text-ink/70" /> : <Mark className="h-[18px] w-auto shrink-0 text-accent-text" />}
                      <span className={`truncate ${us ? "font-medium" : ""}`}>{row.name}</span>
                    </span>
                    <span className={`mt-1 block text-[13px] leading-snug lg:hidden ${us ? "text-ink" : "text-ink/70"}`}>{t.notes[i]}</span>
                  </th>
                  {row.cells.map((c, j) => (
                    <td key={j} className={`${cell} text-center align-middle ${us && j === 3 ? "max-lg:rounded-r-2xl" : ""}`}>
                      <Mark3 v={c} us={us} label={t.tick[c]} />
                    </td>
                  ))}
                  <td className={`${cell} pl-6 pr-4 align-middle text-[14px] max-lg:hidden ${us ? "rounded-r-2xl text-ink" : "text-ink/70"}`}>{t.notes[i]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Reveal>
    </Section>
  );
}
