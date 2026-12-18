import type { Template } from "./api";
import type { Lang } from "@/lib/i18n";
import { label } from "./labels";

// what the gallery's search box looks through; every word must appear somewhere, in any order, so
// "deedy two column" or "howtotex" both work
// (in pt-BR the shape words match in Portuguese too: "duas colunas")
const haystack = (t: Template, lang: Lang) => {
  const shape = [t.layout, t.color, t.density, t.language].filter((v): v is string => Boolean(v));
  return [t.name, t.author, t.source, ...shape, ...(lang === "en" ? [] : shape.map((v) => label(lang, v))), t.ats && "ATS-friendly", t.abstract].filter(Boolean).join(" ").toLowerCase();
};

export const matchesQuery = (t: Template, query: string, lang: Lang = "en") => {
  const text = haystack(t, lang);
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.includes(w));
};
