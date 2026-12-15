import type { Lang } from "@/lib/i18n";

// The API's words for a template's shape (layout, colour, density, language), in each language. The API keeps
// them in English; a value missing here shows as the API wrote it.
const pt: Record<string, string> = {
  "One column": "Uma coluna",
  "Two column": "Duas colunas",
  "Black & white": "Preto e branco",
  Color: "Colorido",
  Compact: "Compacto",
  Roomy: "Espaçoso",
  Amharic: "Amárico",
  Arabic: "Árabe",
  Chinese: "Chinês",
  English: "Inglês",
  French: "Francês",
  German: "Alemão",
  Persian: "Persa",
  Portuguese: "Português",
  Spanish: "Espanhol",
  Swedish: "Sueco",
  Turkish: "Turco",
};

export const label = (lang: Lang, value: string) => (lang === "en" ? value : (pt[value] ?? value));
