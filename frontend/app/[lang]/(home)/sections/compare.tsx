import { copy } from "@/lib/i18n";
import { Reveal } from "@/components/site";
import { getLang } from "../../server-lang";
import { BrandMark, type Brand } from "../../brands";
import { Mark } from "../../logo";
import { Chapter, Statement } from "../kit";

type Tick = "yes" | "part" | "no";
const tools: { name: string; brand?: Brand; cells: Tick[] }[] = [
  { name: "Rayume", cells: ["yes", "yes", "yes", "yes", "yes"] },
  { name: "Word", brand: "word", cells: ["yes", "part", "part", "no", "no"] },
  { name: "Canva", brand: "canva", cells: ["part", "part", "yes", "no", "no"] },
  { name: "Overleaf", brand: "overleaf", cells: ["yes", "no", "part", "no", "no"] },
  { name: "ChatGPT", brand: "openai", cells: ["part", "yes", "no", "part", "no"] },
];

const text = copy({
  en: {
    title: "You could do this with four tools.",
    rest: "Plenty of people do. Then they do the copying, the pasting and the remembering themselves.",
    caption: "What Rayume, Word, Canva, Overleaf and ChatGPT each do for a resume",
    task: "Task",
    rows: ["Comes out in the right order when a machine reads it", "Helps you write the lines", "Lays out the page for you", "Rewrites it for each job", "Remembers which one you sent where"],
    tick: { yes: "Yes", part: "Partly", no: "No" },
  },
  "pt-BR": {
    title: "Dá para fazer isso com quatro ferramentas.",
    rest: "Muita gente faz. E aí copiar, colar e lembrar de tudo fica por conta dela.",
    caption: "O que Rayume, Word, Canva, Overleaf e ChatGPT fazem por um currículo",
    task: "Tarefa",
    rows: ["Sai na ordem certa quando uma máquina lê", "Ajuda você a escrever as linhas", "Diagrama a página por você", "Reescreve para cada vaga", "Lembra qual você mandou para onde"],
    tick: { yes: "Sim", part: "Em parte", no: "Não" },
  },
});

function Tick({ v, us, label }: { v: Tick; us: boolean; label: string }) {
  return (
    <span className="inline-flex">
      <span aria-hidden className={`grid size-7 place-items-center rounded-full md:size-8 ${us ? "bg-white text-accent-deep" : v === "yes" ? "bg-sky text-accent-text" : v === "part" ? "text-ink/60" : "text-ink/30"}`}>
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={v === "yes" ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
          {v === "yes" ? (
            <path d="m3.5 8.5 3 3 6-7" />
          ) : v === "part" ? (
            <>
              <circle cx="8" cy="8" r="5.5" />
              <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" stroke="none" />
            </>
          ) : (
            <path d="M4.5 8h7" />
          )}
        </svg>
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export async function Compare() {
  const t = text[await getLang()];
  return (
    <Chapter ground="right" id="why" labelledBy="why-title">
      <Statement id="why-title" rest={t.rest}>
        {t.title}
      </Statement>
      <Reveal className="mt-10 md:mt-14">
        <table className="w-full table-fixed border-separate border-spacing-0 text-left">
          <caption className="sr-only">{t.caption}</caption>
          <colgroup>
            <col className="w-[34%] md:w-[38%]" />
            <col className="w-[17%] md:w-[15%]" />
            <col span={4} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">{t.task}</span>
              </th>
              {tools.map((o, i) => (
                <th key={o.name} scope="col" className={`text-center font-medium ${i ? "pb-3" : "rounded-t-2xl bg-accent-deep pb-3 pt-6 text-white md:pt-7"}`}>
                  <span className="flex flex-col items-center gap-2 text-[15px]">
                    {o.brand ? <BrandMark brand={o.brand} className="size-6" /> : <Mark className="h-6 w-auto" />}
                    <span className="max-md:sr-only">{o.name}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, r) => {
              const band = r % 2 ? "" : "bg-ink/[0.035]";
              const last = r === t.rows.length - 1;
              return (
                <tr key={row}>
                  <th scope="row" className={`rounded-l-xl py-4 pl-3 pr-3 text-[14px] font-medium leading-[1.35] md:py-6 md:pl-6 md:text-[17px] ${band}`}>
                    {row}
                  </th>
                  {tools.map((o, i) => (
                    <td key={o.name} className={`text-center align-middle ${i === 0 ? `bg-accent-deep ${last ? "rounded-b-2xl" : ""}` : `${band} ${i === tools.length - 1 ? "rounded-r-xl" : ""}`}`}>
                      <Tick v={o.cells[r]} us={i === 0} label={t.tick[o.cells[r]]} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Reveal>
    </Chapter>
  );
}
