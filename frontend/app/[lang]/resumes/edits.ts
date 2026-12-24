// What a tailoring changed, line by line, and each one undone or done again: the site's What changed (changes.tsx) and the
// extension's chat (extension/src/state.ts) both read it here, so nothing in this file imports from the site.
export type ResumeEntry = { title: string; organization?: string | null; start?: string | null; bullets: string[]; [more: string]: unknown };
export type Content = {
  profile: { profession?: string | null; summary?: string | null; [more: string]: unknown };
  entries: ResumeEntry[];
  tex?: string | null;
  rewrites?: { now: string[]; was: string[]; why?: string | null; implied?: string[] }[];
  left_out?: ResumeEntry[];
  [more: string]: unknown;
};
// One line a tailoring or a change touched. now: what it says, two lines for a long one that was split (none: it was left out); was: the lines it replaced
// (none: it's new); why: what in the job it answers. implied: what it names that
// the person never wrote, only what their tools are by definition. entry: where it goes back to, for a line of an entry.
export type Edit = { title: string; field?: "profession" | "summary"; entry?: ResumeEntry; whole?: boolean; now: string[]; was: string[]; why?: string; implied?: string[]; undone?: boolean };

type Names = { summary: string; headline: string };

const same = (a: ResumeEntry, b: ResumeEntry) => a.title === b.title && (a.organization ?? null) === (b.organization ?? null) && (a.start ?? null) === (b.start ?? null);
const age = (e: ResumeEntry) => (e.start ? `${e.end ?? "9999-99"} ${e.start}` : "");
const nameOf = (e: ResumeEntry) => [e.title, e.organization].filter(Boolean).join(", ");

// What a tailoring did, as the resume says it now: a line that was put back is listed too, as undone, so it can be done again.
export function editsOf(content: Content, names: Names): Edit[] {
  const { profession, summary } = content.profile;
  const cut = (content.left_out ?? []).flatMap((e) => e.bullets);
  const edits = (content.rewrites ?? []).flatMap((r): Edit[] => {
    const line = { now: r.now, was: r.was, why: r.why ?? undefined, ...(r.implied?.length ? { implied: r.implied } : {}) };
    for (const [field, title, text] of [["profession", names.headline, profession], ["summary", names.summary, summary]] as const) {
      if (r.now[0] === text) return [{ title, field, ...line }];
      if (r.was.length && r.was[0] === text) return [{ title, field, ...line, undone: true }];
    }
    // one half of a split line may have been cut to fit the page; one that was edited leaves nothing safe to undo
    const entry = content.entries.find((e) => e.bullets.some((b) => r.now.includes(b)));
    const now = r.now.filter((l) => entry?.bullets.includes(l));
    if (entry) return r.now.every((l) => now.includes(l) || cut.includes(l)) ? [{ title: nameOf(entry), entry, ...line, now }] : [];
    const back = r.was.length > 0 && content.entries.find((e) => r.was.every((l) => e.bullets.includes(l)));
    return back ? [{ title: nameOf(back), entry: back, ...line, undone: true }] : [];
  });
  const place = (e: Edit) => (e.field ? -1 : content.entries.indexOf(e.entry!));
  const left = (content.left_out ?? []).flatMap((e): Edit[] => {
    const now = content.entries.find((x) => same(x, e));
    const back = !!now && e.bullets.every((b) => now.bullets.includes(b));
    // what it holds is all the entry has: it was left out whole, and came back
    if (!now || (back && now.bullets.every((b) => e.bullets.includes(b)))) return [{ title: nameOf(e), entry: e, whole: true, now: [], was: e.bullets, ...(now ? { undone: true } : {}) }];
    return e.bullets.map((b) => ({ title: nameOf(e), entry: e, now: [], was: [b], ...(now.bullets.includes(b) ? { undone: true } : {}) }));
  });
  return [...edits.sort((a, b) => place(a) - place(b)), ...left];
}

export function diffEdits(before: Content, after: Content, names: Names): Edit[] {
  const edits: Edit[] = [];
  for (const field of ["profession", "summary"] as const) {
    const [old, now] = [before.profile[field], after.profile[field]];
    if ((old ?? "") !== (now ?? "")) edits.push({ title: field === "summary" ? names.summary : names.headline, field, now: now ? [now] : [], was: old ? [old] : [] });
  }
  for (const entry of after.entries) {
    const old = before.entries.find((e) => same(e, entry));
    const removed = old?.bullets.filter((b) => !entry.bullets.includes(b)) ?? [];
    const added = entry.bullets.filter((b) => !old?.bullets.includes(b));
    for (let i = 0; i < Math.max(removed.length, added.length); i++) edits.push({ title: nameOf(entry), entry, now: added.slice(i, i + 1), was: removed.slice(i, i + 1) });
  }
  for (const e of before.entries) if (!after.entries.some((x) => same(x, e))) edits.push({ title: nameOf(e), entry: e, whole: true, now: [], was: e.bullets });
  return edits;
}

// The content with one edit undone (or done again), or null when what it touched isn't there anymore: edited on the site.
export function swap<T extends Content>(content: T, edit: Edit, undo: boolean): T | null {
  if (content.tex) return null;
  const [from, to] = undo ? [edit.now, edit.was] : [edit.was, edit.now];
  if (edit.field) {
    if ((content.profile[edit.field] ?? "") !== (from[0] ?? "")) return null;
    return { ...content, profile: { ...content.profile, [edit.field]: to[0] ?? null } };
  }
  const at = content.entries.findIndex((e) => same(e, edit.entry!));
  if (edit.whole) {
    if (undo) {
      if (at >= 0) return null;
      // where it reads newest first: before the first of its kind that is older
      const older = content.entries.findIndex((e) => e.type === edit.entry!.type && age(e) < age(edit.entry!));
      const to = older < 0 ? content.entries.length : older;
      return { ...content, entries: [...content.entries.slice(0, to), edit.entry!, ...content.entries.slice(to)] };
    }
    return at < 0 ? null : { ...content, entries: content.entries.filter((_, i) => i !== at) };
  }
  if (at < 0) return null;
  const { bullets } = content.entries[at];
  if (from.some((b) => !bullets.includes(b))) return null;
  const first = from.length ? Math.min(...from.map((b) => bullets.indexOf(b))) : bullets.length;
  const kept = (part: string[]) => part.filter((b) => !from.includes(b) && !to.includes(b));
  const next = [...kept(bullets.slice(0, first)), ...to, ...kept(bullets.slice(first))];
  return next.length > 8 ? null : { ...content, entries: content.entries.map((e, i) => (i === at ? { ...e, bullets: next } : e)) };
}

// The text in runs, lit where its words aren't in what it replaced
export function lit(text: string, was: string[]): { text: string; hit: boolean }[] {
  const bare = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, "");
  const said = new Set(was.flatMap((w) => w.split(/\s+/)).map(bare));
  return text.split(/\s+/).reduce<{ text: string; hit: boolean }[]>((runs, w) => {
    const hit = was.length > 0 && !said.has(bare(w));
    const last = runs.at(-1);
    if (last?.hit === hit) last.text += ` ${w}`;
    else runs.push({ text: w, hit });
    return runs;
  }, []);
}
