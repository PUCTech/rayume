import { copy } from "@/lib/i18n";

// The gallery's and a template's words, read by the pages and by their Markdown copies (markdown.ts)
export const gallery = copy({
  en: { title: "LaTeX templates, already filled in.", lead: "Overleaf favorites and our own. Every one takes your resume, so pick by looks and switch any time." },
  "pt-BR": { title: "Modelos em LaTeX, já preenchidos.", lead: "Favoritos do Overleaf e os nossos. Todos recebem o seu currículo: escolha pelo visual e troque quando quiser." },
});

export const panel = copy({
  en: { author: "Author", license: "License", ats: "ATS-friendly", twoColumns: "Two columns can confuse ATS", like: "What it's like", imported: "Rayume can\u2019t fill this one in yet.", importedTex: "Here is its main LaTeX file to edit yourself; some also need a class file from the original project.", tex: "Download LaTeX", pdf: "Download PDF", sample: "Download sample", abstract: "About it" },
  "pt-BR": { author: "Autor", license: "Licença", ats: "Bom para ATS", twoColumns: "Duas colunas podem confundir o ATS", like: "Como ele é", imported: "O Rayume ainda não preenche este.", importedTex: "Aqui está o arquivo LaTeX principal para você editar; alguns também precisam de uma classe do projeto original.", tex: "Baixar LaTeX", pdf: "Baixar PDF", sample: "Baixar exemplo", abstract: "Sobre ele" },
});
