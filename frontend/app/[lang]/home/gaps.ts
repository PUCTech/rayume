import { plain, says } from "../../../lib/utils";

export type Gap<J> = { skill: string; jobs: J[] };

// What the saved jobs ask for that the experience doesn't show, the most asked for first. A requirement counts as
// shown when the API matched it by meaning (fit.met) or the experience says it in those words, so adding a skill
// clears it at once. One job asking for something is that job's business; two or more is a pattern.
export function gaps<J extends { keywords: string[]; fit?: { met?: string[] | null } }>(jobs: J[], experience: string): Gap<J>[] {
  const found = new Map<string, Gap<J>>();
  for (const j of jobs)
    for (const k of j.keywords) {
      if (j.fit?.met?.includes(k) || says(experience, k)) continue;
      const g = found.get(plain(k)) ?? { skill: k, jobs: [] };
      if (!g.jobs.includes(j)) g.jobs.push(j);
      found.set(plain(k), g);
    }
  return [...found.values()].filter((g) => g.jobs.length > 1).sort((a, b) => b.jobs.length - a.jobs.length);
}
