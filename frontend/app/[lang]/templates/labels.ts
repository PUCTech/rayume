import type { Lang } from "@/lib/i18n";

// The API's words for a template's shape (layout, colour, density), in each language. The API keeps
// them in English; a value missing here shows as the API wrote it.
const pt: Record<string, string> = {
  "One column": "Uma coluna",
  "Two column": "Duas colunas",
  "Black & white": "Preto e branco",
  Color: "Colorido",
  Compact: "Compacto",
  Roomy: "Espaçoso",
};

export const label = (lang: Lang, value: string) => (lang === "en" ? value : (pt[value] ?? value));
