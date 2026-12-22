import type { Experience } from "@/lib/experiences";

// What the import left out of an entry, worth asking before a resume is written from it: when (no dates), what
// they did (no bullets, where a resume line needs some) and a number (bullets, none with a figure in it).
export type Gap = "when" | "what" | "number";
export type Ask = { entry: Experience; gap: Gap };

// shortcut: a CV with many bare entries is capped at 8 questions; ask per entry in Experience if people want more
const MAX = 8;
// a figure in a bullet: a digit not stuck to a letter, so "S3", "GPT-4" and "OAuth2" aren't results but "3 clinics",
// "40%" and "80,000 requests" are
const FIGURE = /(?<!\w-?)\d/;

export function asks(list: Experience[]): Ask[] {
  const out: Ask[] = [];
  for (const entry of list) {
    const { type, data } = entry;
    // a certification is fine undated (CVs list a dozen, and 8 "when did you get it" questions crowd out the rest)
    if (!data.start && type !== "certification") out.push({ entry, gap: "when" });
    if (!data.bullets.length && ["professional", "project", "volunteering"].includes(type)) out.push({ entry, gap: "what" });
    if (data.bullets.length && !data.bullets.some((b) => FIGURE.test(b)) && ["professional", "project"].includes(type)) out.push({ entry, gap: "number" });
  }
  return out.slice(0, MAX);
}

// The answers join the entry's own text, so the AI's refine writes the entry from both (and never from nothing:
// an entry the import gave no lines starts from its title and organization)
export function withAnswers(e: Experience, said: string[], max: number): string {
  const extra = said.join("\n");
  const base = e.raw_text.trim() || [e.data.title, e.data.organization].filter(Boolean).join(", ");
  return `${base.slice(0, Math.max(0, max - extra.length - 2))}\n\n${extra}`.slice(0, max);
}
