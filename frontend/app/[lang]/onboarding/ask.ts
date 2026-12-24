import type { Experience } from "@/lib/experiences";

// What the import left out of an entry, worth asking before a resume is written from it: when (no dates), what
// they did (no bullets, where a resume line needs some) and a number (bullets, none with a figure in it).
export type Gap = "when" | "what" | "number";
export type Ask = { entry: Experience; gap: Gap };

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
  return out;
}

// The few asked first, in the CV's order: what they did, then when, then one number at most. The rest wait until the
// end, for whoever wants to go on.
const FIRST = 4;
const rank: Record<Gap, number> = { what: 0, when: 1, number: 2 };
export function split(all: Ask[]): { first: Ask[]; rest: Ask[] } {
  const numbers = all.filter((a) => a.gap === "number");
  const picked = new Set(
    all
      .filter((a) => a.gap !== "number" || a === numbers[0])
      .sort((a, b) => rank[a.gap] - rank[b.gap])
      .slice(0, FIRST),
  );
  return { first: all.filter((a) => picked.has(a)), rest: all.filter((a) => !picked.has(a)) };
}

// The answers join the entry's own text, so the AI's refine writes the entry from both (and never from nothing:
// an entry the import gave no lines starts from its title and organization)
export function withAnswers(e: Experience, said: string[], max: number): string {
  const extra = said.join("\n");
  const base = e.raw_text.trim() || [e.data.title, e.data.organization].filter(Boolean).join(", ");
  return `${base.slice(0, Math.max(0, max - extra.length - 2))}\n\n${extra}`.slice(0, max);
}
