import type { ExperienceType, ResumeContent, ResumeEntry } from "@/lib/api";

// What a resume says against the Master Resume it came from, as a unified diff: master lines it left out or
// rewrote (del), its own (add), and what both say (same). The matching is the MCP's compare_with_master's
// (backend/src/backend/resume_diff.py): entries by title, organization and start; bullets by likeness, best pairs
// first, at least half their words alike; words without their tags, case or edge punctuation. Change both.

export type Word = { text: string; hit: boolean };
export type Line = { kind: "same" | "add" | "del"; words: Word[]; old?: number; now?: number };
// kept: in both; added: only in the resume; left: only in the master
export type Part = { id: string; type: ExperienceType | "summary" | "skills"; title: string; organization: string; state: "kept" | "added" | "left"; lines: Line[]; adds: number; dels: number };

const bare = (s: string) => s.replace(/<\/?[biu]>/g, "").trim();
const split = (s: string) => bare(s).split(/\s+/).filter(Boolean);
const key = (w: string) => w.toLowerCase().replace(/^[.,;:!?()"']+|[.,;:!?()"']+$/g, "");

// The indexes of each side's words that both say, in order (the longest common subsequence). Bullets are short
// (300 characters), so the table stays small.
function common(a: string[], b: string[]) {
  const n = a.map(key);
  const m = b.map(key);
  const t = Array.from({ length: n.length + 1 }, () => new Array<number>(m.length + 1).fill(0));
  for (let i = n.length - 1; i >= 0; i--) for (let j = m.length - 1; j >= 0; j--) t[i][j] = n[i] === m[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const inA = new Set<number>();
  const inB = new Set<number>();
  for (let i = 0, j = 0; i < n.length && j < m.length; ) {
    if (n[i] === m[j]) (inA.add(i++), inB.add(j++));
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return { inA, inB };
}

const whole = (kind: "add" | "del", s: string): Line => ({ kind, words: split(s).map((text) => ({ text, hit: false })) });

// One text rewritten as another: a line each with the words that changed lit, or one line when they say the same
function rewritten(master: string, resume: string): Line[] {
  const a = split(master);
  const b = split(resume);
  const { inA, inB } = common(a, b);
  if (inA.size === a.length && inB.size === b.length) return [{ kind: "same", words: b.map((text) => ({ text, hit: false })) }];
  return [
    { kind: "del", words: a.map((text, i) => ({ text, hit: !inA.has(i) })) },
    { kind: "add", words: b.map((text, j) => ({ text, hit: !inB.has(j) })) },
  ];
}

// The resume's bullets in its order, each under the master's it rewrites; a master bullet it left out keeps its
// place, before the first bullet that came after it.
function bullets(master: string[], resume: string[]): Line[] {
  const pairs = master
    .flatMap((m, i) => {
      const a = split(m);
      return resume.map((r, j) => ({ i, j, score: (2 * common(a, split(r)).inA.size) / Math.max(1, a.length + split(r).length) }));
    })
    .filter((p) => p.score >= 0.5)
    .sort((x, y) => y.score - x.score);
  const from = new Map<number, number>(); // resume bullet → master bullet
  const used = new Set<number>();
  for (const { i, j } of pairs) if (!from.has(j) && !used.has(i)) (from.set(j, i), used.add(i));

  const left = master.map((_, i) => i).filter((i) => !used.has(i));
  const out: Line[] = [];
  resume.forEach((r, j) => {
    const i = from.get(j);
    if (i === undefined) return void out.push(whole("add", r));
    while (left.length && left[0] < i) out.push(whole("del", master[left.shift()!]));
    out.push(...rewritten(master[i], r));
  });
  return [...out, ...left.map((i) => whole("del", master[i]))];
}

const skillsOf = (c: ResumeContent) => [...new Set((c.skills?.length ? c.skills.flatMap((g) => g.items) : c.entries.flatMap((e) => e.hard_skills)).map((s) => s.trim()))];
const list = (kind: Line["kind"], items: string[]): Line[] => (items.length ? [{ kind, words: items.map((s, i) => ({ text: i < items.length - 1 ? `${s},` : s, hit: false })) }] : []);

export function diff(master: ResumeContent, resume: ResumeContent): Part[] {
  const parts: Omit<Part, "adds" | "dels">[] = [];
  const said = master.profile.summary ?? "";
  const says = resume.profile.summary ?? "";
  if (said || says) {
    const lines = said && says ? rewritten(said, says) : [whole(says ? "add" : "del", says || said)];
    parts.push({ id: "summary", type: "summary", title: "", organization: "", state: said && says ? "kept" : says ? "added" : "left", lines });
  }

  // each entry with the master's: the same title, organization and start, else the one whose title or organization
  // was edited here
  const rest = [...master.entries];
  const take = (is: (e: ResumeEntry) => boolean) => {
    const k = rest.findIndex(is);
    return k < 0 ? undefined : rest.splice(k, 1)[0];
  };
  const exact = resume.entries.map((e) => take((m) => m.title === e.title && m.organization === e.organization && m.start === e.start));
  const twins = resume.entries.map((e, k) => exact[k] ?? take((m) => m.type === e.type && m.start === e.start && (m.title === e.title || (!!e.organization && m.organization === e.organization))));
  const name = (e: ResumeEntry) => [e.title, e.organization].filter(Boolean).join(", ");
  resume.entries.forEach((e, k) => {
    const m = twins[k];
    const renamed = m && name(m) !== name(e) ? rewritten(name(m), name(e)) : [];
    parts.push({ id: `r${k}`, type: e.type, title: e.title, organization: e.organization ?? "", state: m ? "kept" : "added", lines: m ? [...renamed, ...bullets(m.bullets, e.bullets)] : e.bullets.map((b) => whole("add", b)) });
  });

  const had = skillsOf(master);
  const has = skillsOf(resume);
  const low = (l: string[]) => new Set(l.map((s) => s.toLowerCase()));
  const lines = [...list("same", has.filter((s) => low(had).has(s.toLowerCase()))), ...list("del", had.filter((s) => !low(has).has(s.toLowerCase()))), ...list("add", has.filter((s) => !low(had).has(s.toLowerCase())))];
  if (lines.length) parts.push({ id: "skills", type: "skills", title: "", organization: "", state: "kept", lines });

  rest.forEach((e, k) => parts.push({ id: `m${k}`, type: e.type, title: e.title, organization: e.organization ?? "", state: "left", lines: e.bullets.map((b) => whole("del", b)) }));

  // lines numbered down each side, as a diff's gutters are
  let old = 0;
  let now = 0;
  return parts.map((p) => {
    const numbered = p.lines.map((l) => ({ ...l, ...(l.kind !== "add" ? { old: ++old } : {}), ...(l.kind !== "del" ? { now: ++now } : {}) }));
    return { ...p, lines: numbered, adds: numbered.filter((l) => l.kind === "add").length, dels: numbered.filter((l) => l.kind === "del").length };
  });
}
