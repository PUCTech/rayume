import type { Captured } from "./capture";
import type { Lang } from "./i18n";

// What the popup shows for one job (LinkedIn or any page with a JobPosting), kept in chrome.storage.local under `job:<linkedin id>` (else `job:<url>`). The service
// worker (background.ts) does the work and writes it; the popup only reads it and sends commands, so closing the
// popup mid-tailoring loses nothing.
export type Job = Omit<Captured, "html">;
export type ResumeEntry = { title: string; organization?: string | null; start?: string | null; bullets: string[]; [more: string]: unknown };
export type Content = {
  profile: { profession?: string | null; summary?: string | null; [more: string]: unknown };
  entries: ResumeEntry[];
  tex?: string | null;
  rewrites?: { now: string[]; was: string[]; why?: string | null }[];
  left_out?: ResumeEntry[];
  [more: string]: unknown;
};
// One line a tailoring or a change touched. now: what it says, two lines for a long one that was split (none: it was left out); was: the lines it replaced
// (none: it's new); why: what in the job it answers. entry: where it goes back to, for a line of an entry.
export type Edit = { title: string; field?: "profession" | "summary"; entry?: ResumeEntry; whole?: boolean; now: string[]; was: string[]; why?: string; undone?: boolean };
export type Message = { from: "you" | "rayume"; text: string; edits?: Edit[] };
type Names = { summary: string; headline: string };

const same = (a: ResumeEntry, b: ResumeEntry) => a.title === b.title && (a.organization ?? null) === (b.organization ?? null) && (a.start ?? null) === (b.start ?? null);
const nameOf = (e: ResumeEntry) => [e.title, e.organization].filter(Boolean).join(", ");

export function editsOf(content: Content, names: Names): Edit[] {
  const { profession, summary } = content.profile;
  const edits = (content.rewrites ?? []).flatMap((r): Edit[] => {
    const line = { now: r.now, was: r.was, why: r.why ?? undefined };
    if (r.now[0] === profession) return [{ title: names.headline, field: "profession", ...line }];
    if (r.now[0] === summary) return [{ title: names.summary, field: "summary", ...line }];
    const entry = content.entries.find((e) => e.bullets.some((b) => r.now.includes(b)));
    // one half of a split line may have been cut to fit the page; one that was edited leaves nothing safe to undo
    const cut = (content.left_out ?? []).flatMap((e) => e.bullets);
    const now = r.now.filter((l) => entry?.bullets.includes(l));
    return entry && r.now.every((l) => now.includes(l) || cut.includes(l)) ? [{ title: nameOf(entry), entry, ...line, now }] : [];
  });
  const place = (e: Edit) => (e.field ? -1 : content.entries.indexOf(e.entry!));
  const left = (content.left_out ?? []).flatMap((e): Edit[] => {
    const now = content.entries.find((x) => same(x, e));
    if (!now) return [{ title: nameOf(e), entry: e, whole: true, now: [], was: e.bullets }];
    return e.bullets.filter((b) => !now.bullets.includes(b)).map((b) => ({ title: nameOf(e), entry: e, now: [], was: [b] }));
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
export function swap(content: Content, edit: Edit, undo: boolean): Content | null {
  if (content.tex) return null;
  const [from, to] = undo ? [edit.now, edit.was] : [edit.was, edit.now];
  if (edit.field) {
    if ((content.profile[edit.field] ?? "") !== (from[0] ?? "")) return null;
    return { ...content, profile: { ...content.profile, [edit.field]: to[0] ?? null } };
  }
  const at = content.entries.findIndex((e) => same(e, edit.entry!));
  if (edit.whole) {
    if (undo) return at < 0 ? { ...content, entries: [...content.entries, edit.entry!] } : null;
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
export type Phase = "idle" | "saving" | "saved" | "tailoring" | "ready" | "changing";
export type Entry = {
  user: string; // the account's public_id: another account on this browser never sees it
  job: Job;
  phase: Phase;
  step?: string; // what the worker is doing now, while saving / tailoring / changing
  startedAt?: number; // a phase older than STALE was cut off (the browser closed): the popup offers a retry
  error?: string;
  postingId?: string;
  resumeId?: string;
  version?: number;
  messages: Message[];
  applied?: string;
  stage?: Stage;
  sent?: number;
};
export type Stage = "saved" | "applied" | "interviewing" | "offer" | "rejected" | "withdrawn";
export type Fit = { score: number; stack?: boolean; level?: boolean; education?: boolean };
export type Next = { kind: "interview" | "send" | "follow" | "tailor"; id: string; title: string; company: string; logo: string | null; url: string; at?: string; day?: string };

export type Command =
  | { type: "session" }
  | { type: "sync"; key: string; job: Job }
  | { type: "next" }
  | { type: "applied"; key: string; on: boolean }
  | { type: "save"; key: string; job: Job }
  | { type: "tailor"; key: string; job: Job; template: string }
  | { type: "change"; key: string; message: string }
  | { type: "regenerate"; key: string }
  | { type: "undo"; key: string; message: number; edit: number; on: boolean }
  | { type: "pdf"; key: string }
  // the PDF was saved to disk (POST /events)
  | { type: "downloaded"; key: string }
  | { type: "logout" }
  // the popup's job: its fit score (null: none), from the same cache as the badges
  | { type: "score"; job: Job }
  // what that job asks for and which of it the resume shows (null: none), only while the popup or the panel is open on it
  | { type: "skills"; job: Job }
  // from the job sites' content script (page.ts): is this tab a job (and the pill wanted)? / the pill was clicked
  | { type: "page" }
  | { type: "open"; panel: boolean }
  // the open LinkedIn job's fit score, and every score this account has cached, for the job list's badges
  | { type: "fit" };
// the worker's answer to "page": the pill's words and mark, and where its click opens Rayume; null for no pill
export type PageReply = { label: string; panel: boolean; mark: string } | null;
// the worker's answer to "fit": the open job's score (null: none), the cached scores by LinkedIn job id, and the
// badges' accessible name ("Fit with your resume"); null when signed out or the pill is off
export type FitReply = { score: number | null; scores: Record<string, number>; name: string } | null;
// preferences come from Settings → Extension on the site (users.preferences)
export type Preferences = { template: string; tailor_action: "ask" | "tailor" | "save"; page_button: boolean; side_panel: boolean };
export type Me = { public_id: string; name: string; email: string; picture_url: string | null; language: Lang; preferences: Preferences };
export type Session = { signedIn: boolean; hasExperience?: boolean; me?: Me };

export const STALE = 3 * 60_000;
export const API = import.meta.env.VITE_API_URL ?? "https://api.rayume.com";
export const SITE = import.meta.env.VITE_SITE_URL ?? "https://rayume.com";
export const REPO = "https://github.com/PUCTech/rayume";
export const keyFor = (job: Job) => `job:${job.url.match(/linkedin\.com\/jobs\/view\/(\d+)/)?.[1] ?? job.url}`;

export const send = <T,>(command: Command): Promise<T> => chrome.runtime.sendMessage(command);
