import type { Template } from "./api";

// what the gallery's search box looks through; every word must appear somewhere, in any order, so
// "deedy two column" or "howtotex" both work
const haystack = (t: Template) =>
  [t.name, t.author, t.source, t.layout, t.color, t.density, t.language, t.ats && "ATS-friendly", t.abstract].filter(Boolean).join(" ").toLowerCase();

export const matchesQuery = (t: Template, query: string) => {
  const text = haystack(t);
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.includes(w));
};
