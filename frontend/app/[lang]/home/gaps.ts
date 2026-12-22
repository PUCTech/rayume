import { plain, says } from "../../../lib/utils";

export type Gap<J> = { skill: string; jobs: J[] };

// What the saved jobs ask for that the experience doesn't show, the most asked for first. The API checks a job's
// requirements by meaning (fit.met); one found in any job is shown for all of them, and one no job was checked for is
// unknown, not missing. The experience saying it in those words counts too, so adding a skill clears it at once.
// One job asking for something is that job's business; two or more is a pattern.
export function gaps<J extends { keywords: string[]; fit?: { met?: string[] | null } }>(jobs: J[], experience: string): Gap<J>[] {
  const met = new Set(jobs.flatMap((j) => j.fit?.met ?? []).map(plain));
  const checked = new Set(jobs.flatMap((j) => (j.fit?.met ? j.keywords : [])).map(plain));
  const found = new Map<string, Gap<J>>();
  for (const j of jobs)
    for (const k of j.keywords) {
      if (!checked.has(plain(k)) || met.has(plain(k)) || says(experience, k)) continue;
      const g = found.get(plain(k)) ?? { skill: k, jobs: [] };
      if (!g.jobs.includes(j)) g.jobs.push(j);
      found.set(plain(k), g);
    }
  return [...found.values()].filter((g) => g.jobs.length > 1).sort((a, b) => b.jobs.length - a.jobs.length);
}
