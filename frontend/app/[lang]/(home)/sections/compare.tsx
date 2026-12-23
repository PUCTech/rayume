import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { BrandMark, type Brand } from "../../brands";
import { Chapter, Statement } from "../kit";

const text = copy({
  en: {
    title: "You could do this with four tools.",
    rest: "Plenty of people do. Here is the part each one leaves to you.",
    good: "Good at",
    left: "Leaves you",
    tools: [
      ["Word", "Opening on any computer.", "A page two that appears when you move one bullet, and a folder of files called final_v7."],
      ["Canva", "Looking great on screen.", "Columns, icons and skill bars that a parser can read out of order."],
      ["Overleaf", "Perfect typesetting.", "Writing the LaTeX. And the bullets."],
      ["ChatGPT", "Finding the words.", "Telling it your story again for each job, checking for things you never did, and all the formatting."],
    ],
  },
  "pt-BR": {
    title: "Dá para fazer isso com quatro ferramentas.",
    rest: "Muita gente faz. Esta é a parte que cada uma deixa para você.",
    good: "É boa em",
    left: "Deixa para você",
    tools: [
      ["Word", "Abrir em qualquer computador.", "Uma página dois que aparece quando você move um tópico, e uma pasta de arquivos final_v7."],
      ["Canva", "Ficar lindo na tela.", "Colunas, ícones e barras de habilidade que um sistema pode ler fora de ordem."],
      ["Overleaf", "Diagramar com perfeição.", "Escrever o LaTeX. E os tópicos."],
      ["ChatGPT", "Achar as palavras.", "Contar a sua história de novo a cada vaga, conferir o que você nunca fez e cuidar de toda a formatação."],
    ],
  },
});

const brands: Brand[] = ["word", "canva", "overleaf", "openai"];

export async function Compare() {
  const t = text[await getLang()];
  return (
    <Chapter id="why" labelledBy="why-title">
      <Statement id="why-title" rest={t.rest}>
        {t.title}
      </Statement>
      <ul className="mt-10 grid grid-cols-1 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
        {t.tools.map(([name, good, left], i) => (
          <li key={name} className="grid content-start gap-6 border-ink/10 py-8 max-sm:border-t sm:border-l sm:px-6 sm:py-2 sm:max-lg:mb-12 lg:row-span-3 lg:grid-rows-subgrid lg:px-8">
            <h3 className="flex items-center gap-2.5 text-[18px] font-medium leading-6">
              <BrandMark brand={brands[i]} className="size-5" />
              {name}
            </h3>
            <p className="text-[16px] leading-6">
              <span className="block text-[13px] leading-5 text-ink/65">{t.good}</span>
              {good}
            </p>
            <p className="text-[16px] leading-6">
              <span className="block text-[13px] leading-5 text-ink/65">{t.left}</span>
              {left}
            </p>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
