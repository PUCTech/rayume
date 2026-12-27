"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, type Calendar, type CalendarEvent, type ChatItem, type DeletedResume, type Experience, type ExperienceData, type JobPosting, type JobStage, type MyPlan, type Resume, type ResumeContent, type ResumeItem, type Skill } from "@/lib/api";
import { onSwitch, type User } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";
import { says } from "@/lib/utils";
import type { Posting } from "../app/data";
import { master as masterCard, type Saved } from "./data";
import { masterSkills, type Folded } from "./model";

// What the signed-in pages read from the API, one list per resource, fetched the first time a page asks and
// shared by every page after; each action writes through the API and updates its list. The server and the first
// render see undefined (still loading); error is set when a load failed.
type Snap<T> = { data?: T; error?: unknown };
function remote<T>(load: () => Promise<T>) {
  let snap: Snap<T> = {};
  let loading: Promise<void> | null = null;
  const subs = new Set<() => void>();
  const emit = (next: Snap<T>) => {
    snap = next;
    subs.forEach((f) => f());
  };
  const reload = () =>
    (loading ??= load()
      .then((data) => emit({ data }), (error) => emit({ data: snap.data, error }))
      .finally(() => (loading = null)));
  const subscribe = (f: () => void) => {
    subs.add(f);
    if (!snap.data && !loading) reload();
    return () => void subs.delete(f);
  };
  const listen = (f: () => void) => {
    subs.add(f);
    return () => void subs.delete(f);
  };
  onSwitch(() => {
    emit({});
    if (subs.size) reload();
  });
  const none: Snap<T> = {};
  return {
    read: () => snap.data,
    set: (data: T) => emit({ data }),
    reload,
    // on: false reads what's there without asking for it
    use: (on = true) => useSyncExternalStore(on ? subscribe : listen, () => snap, () => none),
  };
}

const me = remote(() => api<User>("/me"));
const resumes = remote(() => api<ResumeItem[]>("/resumes"));
const deleted = remote(() => api<DeletedResume[]>("/resumes/deleted"));
const jobs = remote(() => api<JobPosting[]>("/job-postings"));
const experiences = remote(() => api<Experience[]>("/experiences"));
const skills = remote(() => api<Skill[]>("/skills"));
const plan = remote(() => api<MyPlan>("/me/plan"));
const chats = remote(() => api<ChatItem[]>("/chats"));
const calendar = remote(() => api<Calendar>("/calendar"));

// the user's plan and what's left of the month, fetched again after each resume the AI writes, if a page has it
export const usePlan = plan.use;
export const reloadPlan = () => void (plan.read() && plan.reload());
export const useMe = () => me.use().data;
// the account as an answer just returned it (a picture upload)
export const setMe = (u: User) => me.set(u);
// the account if a page already loaded it (the verify link, opened in a signed-in browser)
export const loadedMe = me.read;
// the home page's past chats, the last one saved first; reloaded when their sidebar opens and after each save
export const useChats = chats.use;
export const reloadChats = chats.reload;
export const getChat = <M,>(id: string) => api<ChatItem & { messages: M[] }>(`/chats/${id}`);
export const findChats = (q: string) => api<ChatItem[]>(`/chats?q=${encodeURIComponent(q)}`);
export const saveChat = (id: string, title: string | undefined, messages: object[]) => api<ChatItem>(`/chats/${id}`, { method: "PUT", body: { title, messages } });
export async function deleteChat(id: string) {
  await api(`/chats/${id}`, { method: "DELETE" });
  chats.set((chats.read() ?? []).filter((c) => c.public_id !== id));
}
// what the jobs ask for, for the home page's questions. Fetched again when a job changes, if a page has it
export const useSkills = skills.use;
const reloadSkills = () => void (skills.read() && skills.reload());
// the ones the resume changed under are checked again (one AI call, or none when nothing did); a failure keeps the last answer
export const checkSkills = () => api<Skill[]>("/skills/check", { method: "POST" }).then(skills.set, () => {});
export async function hideSkill(id: string, hidden: boolean) {
  const s = await api<Skill>(`/skills/${id}`, { method: "PATCH", body: { hidden } });
  skills.set((skills.read() ?? []).map((x) => (x.public_id === id ? s : x)));
}
export const useExperiences = () => experiences.use().data;
// true when the account or its experience couldn't be read
export const useMasterFailed = () => [me.use().error, experiences.use().error].some(Boolean);
// the account too: its written_in follows the entries
const reloadMe = () => void (me.read() && me.reload());
export const reloadExperiences = () => {
  experiences.reload();
  reloadMe();
};
// one experience's data replaced as it is, without the AI (a skill added from /home, and its undo)
export async function saveExperience(id: string, data: ExperienceData) {
  const e = await api<Experience>(`/experiences/${id}`, { method: "PATCH", body: { data } });
  experiences.set((experiences.read() ?? []).map((x) => (x.public_id === id ? e : x)));
}

// A saved job's logo is the API's copy (logo_url); without one, the site's own for a few companies (public/logos/),
// matched by name; any other company gets its initial.
const logos = new Set(["ifood", "nubank", "spotify", "stripe", "vercel", "vtex"]);
const logoOf = (company: string) => {
  const slug = company.toLowerCase().replace(/[^a-z0-9]/g, "");
  return logos.has(slug) ? slug : undefined;
};

// A job as the pages show it: saved is when it was saved, applied the day the user says they applied and sent
// the resume that went with it. missing stays empty: the API doesn't say which keywords a resume lacks.
const toPosting = (j: JobPosting): Posting => ({
  id: j.public_id,
  title: j.title,
  company: j.company,
  url: j.url ?? undefined,
  description: j.description ?? "",
  keywords: j.keywords,
  missing: [],
  logo: j.logo_url ?? logoOf(j.company),
  fit: j.fit ?? undefined,
  saved: j.created_at,
  applied: j.applied_on ?? undefined,
  stage: j.stage,
  stageOn: j.stage_on ?? undefined,
  sent: j.sent_resume ? { id: j.sent_resume.public_id, version: j.sent_resume.version, title: j.sent_resume.title } : undefined,
  notes: j.notes ?? undefined,
  prep: j.prep ?? undefined,
  news: j.news,
});

export function useJobs(): Posting[] | undefined {
  const { data } = jobs.use();
  return useMemo(() => data?.map(toPosting), [data]);
}
export const useJobsError = () => jobs.use().error;

// A new job search leaves the last one behind: jobs saved up to preferences.past_jobs_until are past, and so are the
// resumes tailored to them. Nothing on them changes, so null brings them all back.
export function usePast() {
  const until = me.use().data?.preferences?.past_jobs_until;
  const all = useJobs();
  return useMemo(() => {
    const end = until ? Date.parse(until) : 0;
    const ids = new Set(all?.filter((j) => Date.parse(j.saved) <= end).map((j) => j.id));
    return { until: until ?? null, job: (j: Posting) => ids.has(j.id), resume: (r: Saved) => !!r.job && ids.has(r.job) };
  }, [until, all]);
}
export const setPast = (until: string | null) => updateMe({ preferences: { past_jobs_until: until } }).then(reloadSkills);

// The resumes as the pages show them, the Master Resume first: it isn't a row in resumes but your experience
// rendered whole, edited when it was last changed.
export function useResumes(): Saved[] | undefined {
  const list = resumes.use().data;
  const exp = experiences.use().data;
  const template = me.use().data?.preferences?.template ?? masterCard.template;
  return useMemo(() => {
    if (!list) return undefined;
    const updated = exp?.reduce((a, e) => (e.updated_at > a ? e.updated_at : a), "") || masterCard.updated;
    return [
      { ...masterCard, template, updated },
      ...list.map((r) => ({ id: r.public_id, title: r.title, template: r.template, job: r.job_posting_id ?? undefined, updated: r.updated_at, version: r.version })),
    ];
  }, [list, exp, template]);
}
export const reloadResumes = resumes.reload;
export const useResumesError = () => resumes.use().error;

// --- resumes

// A new resume, written by the AI from your experience (and tailored when a job is given): takes a while.
export async function createResume(body: { title: string; template: string; job_posting_id?: string }) {
  const r = await api<Resume>("/resumes", { method: "POST", body });
  resumes.reload();
  reloadPlan();
  return r;
}
export async function renameResume(id: string, title: string) {
  const r = await api<Resume>(`/resumes/${id}`, { method: "PATCH", body: { title } });
  const list = resumes.read();
  if (list) resumes.set([r, ...list.filter((x) => x.public_id !== id)]);
  return r;
}
export async function deleteResume(id: string) {
  await api(`/resumes/${id}`, { method: "DELETE" });
  const list = resumes.read();
  if (list) resumes.set(list.filter((x) => x.public_id !== id));
  deleted.reload();
}
export const useDeleted = () => deleted.use().data;
// back as it was, for 30 days after deleting it
export async function undeleteResume(id: string) {
  const r = await api<Resume>(`/resumes/${id}/undelete`, { method: "POST" });
  resumes.set([r, ...(resumes.read() ?? []).filter((x) => x.public_id !== id)]);
  deleted.set((deleted.read() ?? []).filter((x) => x.public_id !== id));
}
// A copy of a resume's current version, as a new resume (no AI call)
export async function duplicateResume(id: string) {
  const r = await api<Resume>(`/resumes/${id}/duplicate`, { method: "POST" });
  const list = resumes.read();
  if (list) resumes.set([r, ...list]);
  return r;
}
// A resume's history: every version, newest first, and putting an old one back on top (a new version, so nothing
// is lost: docs/backend/api.md)
export type VersionSummary = { version: number; template: string; created_at: string };
export const listVersions = (id: string) => api<VersionSummary[]>(`/resumes/${id}/versions`);
export async function restoreVersion(id: string, n: number) {
  const r = await api<Resume>(`/resumes/${id}/versions/${n}/restore`, { method: "POST" });
  const list = resumes.read();
  if (list) resumes.set([r, ...list.filter((x) => x.public_id !== id)]);
  return r;
}
// A resume fetched when its link is hovered or focused, so the editor opens on it instead of a fresh round trip.
// Used once, and only if it started in the last 30 s; a save still sends its base version, so a stale one is a 409.
const ahead = new Map<string, { at: number; resume: Promise<Resume> }>();
export function prefetchResume(id: string) {
  if (id === masterCard.id) return; // the master is the profile, not a /resumes/{id}
  const hit = ahead.get(id);
  if (hit && Date.now() - hit.at < 30_000) return;
  const resume = api<Resume>(`/resumes/${id}`);
  resume.catch(() => ahead.delete(id));
  ahead.set(id, { at: Date.now(), resume });
}
export function getResume(id: string) {
  const hit = ahead.get(id);
  ahead.delete(id);
  return hit && Date.now() - hit.at < 30_000 ? hit.resume : api<Resume>(`/resumes/${id}`);
}
// a new version from an edit or a template switch; base is the version it was edited from (409 when stale)
export async function saveVersion(id: string, base: number, body: { content?: ResumeContent; template?: string }) {
  const r = await api<Resume>(`/resumes/${id}/versions`, { method: "POST", body: { base_version: base, ...body } });
  const list = resumes.read();
  if (list) resumes.set([r, ...list.filter((x) => x.public_id !== id)]);
  return r;
}
// a resume's chat (GET /chat): the changes asked for from the extension and Rayume's replies, oldest first
export type ChatLog = { role: "user" | "assistant"; text: string }[];
export const chatLog = (id: string) => api<ChatLog>(`/chat?resume_id=${encodeURIComponent(id)}`);
// a change asked for in words (POST /changes): the AI writes it as a new version, with one line about it for the chat
export async function askChange(id: string, message: string) {
  const r = await api<Resume & { reply: string }>(`/resumes/${id}/changes`, { method: "POST", body: { message } });
  resumes.reload();
  return r;
}
export async function regenerate(id: string) {
  const r = await api<Resume>(`/resumes/${id}/regenerate`, { method: "POST", body: {} });
  resumes.reload();
  reloadPlan();
  return r;
}
// the resume in its other language, as a new version: the same entries and numbers, in other words
export async function translateResume(id: string, language: Lang) {
  const r = await api<Resume>(`/resumes/${id}/translate`, { method: "POST", body: { language } });
  resumes.reload();
  return r;
}

// a new experience from the user's own words, structured by the AI
export async function addExperience(type: Experience["type"], raw_text: string) {
  const e = await api<Experience>("/experiences", { method: "POST", body: { type, raw_text } });
  experiences.set([...(experiences.read() ?? []), e]);
  reloadMe();
  return e;
}

// --- jobs

export type JobFields = { title: string; company: string; url?: string; description: string };
export async function saveJob(v: JobFields) {
  const j = await api<JobPosting>("/job-postings", { method: "POST", body: { ...v, url: v.url ?? null } });
  jobs.set([j, ...(jobs.read() ?? [])]);
  reloadSkills();
  return toPosting(j);
}
type JobPatch = Partial<JobFields> & { applied_on?: string | null; stage?: JobStage; stage_on?: string; sent_resume?: { public_id: string; version?: number } | null; notes?: string | null };
export async function updateJob(id: string, patch: JobPatch) {
  const body = "url" in patch ? { ...patch, url: patch.url ?? null } : patch;
  const j = await api<JobPosting>(`/job-postings/${id}`, { method: "PATCH", body });
  jobs.set((jobs.read() ?? []).map((x) => (x.public_id === id ? j : x)));
  if (patch.description) reloadSkills();
  // a job that moved on isn't worth a follow-up any more
  if ("applied_on" in patch || patch.stage) reloadCalendar();
  return toPosting(j);
}
// what marking a job as applied says: the day, and the resume that went (none recorded without one), its current
// version unless one is named; no day moves it back to saved
export const applied = (day: string | null, resume?: { id: string; version?: number }): JobPatch => ({ applied_on: day, ...(day ? { sent_resume: resume ? { public_id: resume.id, version: resume.version } : null } : {}) });
export async function deleteJob(id: string) {
  await api(`/job-postings/${id}`, { method: "DELETE" });
  jobs.set((jobs.read() ?? []).filter((x) => x.public_id !== id));
  reloadSkills();
  reloadCalendar();
  // resumes tailored to it stay, tailored to nothing (on delete set null)
  resumes.reload();
}
// one job with its description, which the list leaves out
export async function loadJob(id: string) {
  const j = await api<JobPosting>(`/job-postings/${id}`);
  jobs.set((jobs.read() ?? []).map((x) => (x.public_id === id ? j : x)));
  return toPosting(j);
}

// scored again against the experience as it is now, its requirements checked one by one (fit.met)
export async function rescoreJob(id: string) {
  const j = await api<JobPosting>(`/job-postings/${id}/fit`, { method: "POST" });
  jobs.set((jobs.read() ?? []).map((x) => (x.public_id === id ? { ...x, ...j } : x)));
}

export async function prepareJob(id: string) {
  const j = await api<JobPosting>(`/job-postings/${id}/prep`, { method: "POST" });
  jobs.set((jobs.read() ?? []).map((x) => (x.public_id === id ? j : x)));
}

// one piece of news taken back: the stage and the dates it changed go back with it
export async function undoNews(job: string, news: string) {
  const j = await api<JobPosting>(`/job-postings/news/${news}/undo`, { method: "POST" });
  jobs.set((jobs.read() ?? []).map((x) => (x.public_id === job ? j : x)));
  reloadCalendar();
}

// Which of a job's requirements (its keywords) you meet. The API checks each against your experience by meaning
// (fit.met: "Bancos de dados" is met by PostgreSQL); a job it hasn't checked, or checked before your experience last
// changed, is checked again here, once. Until then, or if that fails, a requirement is met when your experience
// says it in those words. j is undefined while nothing needs to know.
const checked = new Set<string>();
export function useMet(j?: Posting) {
  const mine = useExperiences();
  const [busy, setBusy] = useState(false);
  const changed = mine?.reduce((a, e) => Math.max(a, Date.parse(e.updated_at)), 0) ?? 0;
  const id = j && j.keywords.length > 0 && changed > 0 && (!j.fit?.met || changed > Date.parse(j.fit.scored_at)) ? j.id : undefined;
  useEffect(() => {
    const once = `${id}:${changed}`;
    if (!id || checked.has(once)) return;
    checked.add(once);
    queueMicrotask(() => setBusy(true));
    rescoreJob(id).catch(() => {}).finally(() => setBusy(false));
  }, [id, changed]);
  const words = useMemo(() => (mine ?? []).map((e) => [e.data.title, e.data.organization, ...e.data.bullets, ...e.data.hard_skills, ...e.data.soft_skills].join("\n")).join("\n").replace(/<\/?[biu]>/g, ""), [mine]);
  return { busy, met: new Set(j?.keywords.filter((k) => (j.fit?.met ? j.fit.met.includes(k) : says(words, k)))) };
}

// --- the calendar: read again after each change, since the follow-ups the API suggests change with it

export const useCalendar = calendar.use;
export const reloadCalendar = () => void (calendar.read() && calendar.reload());
export type EventFields = Pick<CalendarEvent, "kind" | "day" | "starts_at" | "minutes" | "place" | "note">;
export async function addEvent(job: string, v: EventFields) {
  const e = await api<CalendarEvent>("/calendar/events", { method: "POST", body: { job_posting_id: job, ...v } });
  await calendar.reload();
  return e;
}
export async function updateEvent(id: string, v: EventFields) {
  const e = await api<CalendarEvent>(`/calendar/events/${id}`, { method: "PATCH", body: v });
  await calendar.reload();
  return e;
}
export async function deleteEvent(id: string) {
  await api(`/calendar/events/${id}`, { method: "DELETE" });
  await calendar.reload();
}
export const eventFile = (id: string) => api<Blob>(`/calendar/events/${id}/ics`, { read: (res) => res.blob() });
export async function dismissFollowUp(job: string) {
  await api(`/calendar/follow-ups/${job}`, { method: "DELETE" });
  await calendar.reload();
}
// a new private address, shown this once; the one before it stops working
export async function turnOnFeed() {
  const { url } = await api<{ url: string }>("/calendar/feed", { method: "PUT" });
  await calendar.reload();
  return url;
}
export async function turnOffFeed() {
  await api("/calendar/feed", { method: "DELETE" });
  await calendar.reload();
}

// --- you

export type MePatch = Partial<Pick<User, "name" | "username" | "profession" | "summary" | "phone" | "address" | "language" | "resume_language" | "links" | "skills" | "career_stage" | "target_role">> & { preferences?: Partial<User["preferences"]> };
export async function updateMe(patch: MePatch) {
  const u = await api<User>("/me", { method: "PATCH", body: patch });
  me.set(u);
  return u;
}

// --- the Master Resume: your profile and experiences, as a resume's content

export type Master = { content: ResumeContent; ids: string[] };
// the summary only when they want resumes to open with one (Settings, Personal information)
export function masterOf(u: User, list: Experience[]): Master {
  const entries = list.map((e) => ({ type: e.type, ...e.data }));
  const content = {
    profile: { name: u.name, profession: u.profession, summary: u.preferences?.summary === false ? null : u.summary, email: u.email, phone: u.phone, address: u.address, links: u.links },
    entries,
    // its entries' language, not the app's: an English CV in a pt-BR account prints English headings
    language: u.written_in,
    skills: masterSkills(u.preferences?.skill_groups ?? [], entries, u.skills, u.written_in),
    setup: u.preferences?.master_setup,
  };
  return { content, ids: list.map((e) => e.public_id) };
}
export async function loadMaster(): Promise<Master> {
  const [u, list] = await Promise.all([api<User>("/me"), api<Experience[]>("/experiences")]);
  experiences.set(list); // onboarding reads through here: the pages after it don't think the account is still empty
  me.set(u);
  experiences.set(list);
  return masterOf(u, list);
}

// Writes what the master's editor (or the experience settings) folded out of the page: the profile through
// PATCH /me, each experience through POST, PATCH or DELETE, and the order. synced is what the API has: each
// entry's key (model.ts's fold) and its public id, as last written; it's updated as each call lands, so a save
// after a failed one picks up where it stopped and never adds an entry twice.
// skills: every one its lines have had while it was open
export type Synced = { content: ResumeContent; keys: string[]; ids: Map<string, string>; skills: string[] };
export const syncedOf = (m: Master): Synced => ({ skills: m.content.skills?.flatMap((g) => g.items) ?? [], content: m.content, keys: m.content.entries.map((_, i) => `e${i}`), ids: new Map(m.ids.map((id, i) => [`e${i}`, id])) });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export async function saveMaster(synced: Synced, next: Folded) {
  const p = next.content.profile;
  const was = synced.content.profile;
  const patch = Object.fromEntries((["name", "phone", "address", "summary", "links"] as const).filter((k) => !same(p[k], was[k])).map((k) => [k, p[k]]));
  // a skill taken off its line leaves the profile and every entry; one written on it goes to the profile
  const now = next.content.skills ?? [];
  const shown = now.flatMap((g) => g.items);
  const gone = synced.skills.filter((s) => !shown.includes(s));
  const entries = next.content.entries.map((e) => (gone.length ? { ...e, hard_skills: e.hard_skills.filter((s) => !gone.includes(s)) } : e));
  const grouped = !!synced.skills.length && !same(now, synced.content.skills);
  const known = (me.read()?.skills ?? []).filter((s) => !gone.includes(s));
  const skills = grouped ? { skills: [...known, ...shown.filter((s) => !known.includes(s) && !entries.some((e) => e.hard_skills.includes(s)))] } : {};
  const setup = next.content.setup ?? null;
  const look = (s: ResumeContent["setup"]) => [s?.font || null, s?.size || null, s?.margin || null];
  const preferences = { ...(grouped ? { skill_groups: now } : {}), ...(same(look(setup), look(synced.content.setup)) ? {} : { master_setup: setup }) };
  if (Object.keys(patch).length || Object.keys(preferences).length) {
    await updateMe({ ...patch, ...skills, ...(Object.keys(preferences).length ? { preferences } : {}) });
    synced.content = { ...synced.content, profile: { ...was, ...patch }, skills: next.content.skills, setup };
    synced.skills = [...new Set([...synced.skills, ...shown])];
  }
  const before = new Map(synced.keys.map((k, i) => [k, synced.content.entries[i]]));
  for (const k of synced.keys)
    if (!next.keys.includes(k)) {
      const id = synced.ids.get(k);
      if (id) await api(`/experiences/${id}`, { method: "DELETE" });
      synced.ids.delete(k);
    }
  for (const [i, k] of next.keys.entries()) {
    const { type, ...data } = entries[i];
    const id = synced.ids.get(k);
    if (!id) synced.ids.set(k, (await api<Experience>("/experiences", { method: "POST", body: { type, data: data satisfies ExperienceData } })).public_id);
    else if (!same(before.get(k), entries[i])) await api(`/experiences/${id}`, { method: "PATCH", body: { type, data } });
  }
  const order = next.keys.map((k) => synced.ids.get(k)!);
  if (!same(order, synced.keys.map((k) => synced.ids.get(k)))) await api("/experiences/order", { method: "PUT", body: { ids: order } });
  synced.content = { ...next.content, entries };
  synced.keys = next.keys;
  reloadExperiences();
}

// resumes tailored just now (new/new.tsx): the editor opens them on what changed, when anything did
export const justTailored = new Set<string>();
