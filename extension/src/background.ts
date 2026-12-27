import { MARK_D } from "../../frontend/app/[lang]/logo";
import { capture } from "./capture";
import { guessLang, text, type Lang } from "./i18n";
import type { Skill } from "../../frontend/app/[lang]/fit";
import { API, SITE, diffEdits, editsOf, swap, type Command, type Content, type Edit, keyFor, STALE, type Entry, type Fit, type FitReply, type Job, type Me, type Next, type PageReply, type Preferences, type Session, type Stage } from "./state";

// The service worker: signs in with the site's refresh cookie, calls the API and writes each job's progress to
// chrome.storage.local, where the popup reads it. It outlives the popup, so a tailoring keeps going after a click away.

class SignedOut extends Error {}
class ApiError extends Error {
  constructor(readonly status: number, readonly detail: string, readonly retryAfter = 0) {
    super(detail);
  }
}

// ---- auth (docs/extension/README.md#signing-in) ----
// The access token lives in chrome.storage.session: in memory, shared by the worker's restarts, gone with the browser.
type Token = { access: string; exp: number };

async function refresh(): Promise<string> {
  // One refresh at a time from the extension. A site tab refreshing at the same moment is covered by the API's
  // grace window (auth.md, POST /auth/refresh).
  return navigator.locks.request("rayume:refresh", async () => {
    const { token } = (await chrome.storage.session.get("token")) as { token?: Token };
    if (token && token.exp - Date.now() > 30_000) return token.access; // another call refreshed while we waited
    const res = await fetch(`${API}/auth/refresh`, { method: "POST", credentials: "include" });
    if (!res.ok) {
      await chrome.storage.session.remove("token");
      throw new SignedOut();
    }
    const body = (await res.json()) as { access_token: string; expires_in: number };
    await chrome.storage.session.set({ token: { access: body.access_token, exp: Date.now() + body.expires_in * 1000 } });
    // someone else signed in on the site since (or 0.9.2 kept no record): nothing of the last account stays here
    const { account } = (await chrome.storage.local.get("account")) as { account?: string };
    const now = accountOf(body.access_token);
    if (account !== now) {
      await chrome.storage.local.set({ account: now });
      await chrome.storage.session.remove(["lang", "session"]); // an open panel sees the session go and asks again
      await forgetJobs();
    }
    return body.access_token;
  });
}

// the token's `sub` is the account's public_id
const accountOf = (token: string): string => JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;

async function accessToken(): Promise<string> {
  const { token } = (await chrome.storage.session.get("token")) as { token?: Token };
  return token && token.exp - Date.now() > 30_000 ? token.access : refresh();
}

async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await accessToken()}` },
  });
  if (res.status === 401 && retry) {
    await chrome.storage.session.remove("token");
    return api(path, init, false);
  }
  if (res.status === 401) throw new SignedOut();
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, typeof body?.detail === "string" ? body.detail : "error", Number(res.headers.get("Retry-After")));
  return body as T;
}

// ---- state ----
// Who's signed in, read from the token itself: a copy kept beside it outlived a deleted account. A job's entry belongs
// to one account: read() ignores another's, and write() starts it over, so switching accounts on one browser never
// shows or reuses someone else's jobs and resumes.
const whoami = async () => accountOf(await accessToken());
// the account's language, cached by the session command; what the worker writes for the popup is in it
async function words() {
  const { lang } = (await chrome.storage.session.get("lang")) as { lang?: Lang };
  return text[lang ?? guessLang()];
}
async function read(key: string): Promise<Entry | undefined> {
  const entry = (await chrome.storage.local.get(key))[key] as Entry | undefined;
  return entry?.user === (await whoami()) ? entry : undefined;
}
async function write(key: string, change: Partial<Entry>) {
  const current = await read(key);
  await chrome.storage.local.set({ [key]: { messages: [], phase: "idle", ...current, ...change, user: await whoami() } });
}
async function forgetJobs() {
  const all = await chrome.storage.local.get(null);
  await chrome.storage.local.remove(Object.keys(all).filter((k) => k.startsWith("job:") || k.startsWith("fits:")));
}

// Settings → Extension as GET /me last said, in chrome.storage.local so the worker knows them before asking again;
// the defaults (backend Preferences) until then and after Sign out.
const defaults: Preferences = { template: "classic", tailor_action: "ask", page_button: true, side_panel: false };
async function prefs(): Promise<Preferences> {
  const { prefs } = (await chrome.storage.local.get("prefs")) as { prefs?: Partial<Preferences> };
  return { ...defaults, ...prefs };
}
async function remember(picked?: Partial<Preferences>) {
  const now = { ...defaults, ...picked }; // ?? defaults: an API from before preferences existed
  await chrome.storage.local.set({ prefs: now });
  // the toolbar icon opens the side panel, or the popup
  await chrome.action.setPopup({ popup: now.side_panel ? "" : "popup.html" });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: now.side_panel });
  for (const t of await chrome.tabs.query({})) if (t.id) await fitPanel(t, false).catch(() => undefined);
}
void prefs().then(remember); // the popup setting isn't kept across browser restarts

// The side panel belongs to the job sites (the manifest's content script matches, where the pill runs): moving the
// window's active tab to any other site closes it. There, with the side panel picked, the toolbar icon opens the popup
// instead, so Rayume still reads any other career page. Without the tabs permission a tab's url is only known on
// those sites, so an unknown url is another site. Not sidePanel.setOptions per tab: a tab's own options without a
// path left the icon opening nothing on LinkedIn.
const jobSites = chrome.runtime
  .getManifest()
  .content_scripts!.flatMap((c) => c.matches ?? [])
  .map((m) => new RegExp(`^${m.replace(/[.?+^$()|[\]{}\\]/g, "\\$&").replace(/\*/g, ".*")}$`));
const onJobSite = (url?: string) => !!url && jobSites.some((re) => re.test(url));
async function fitPanel(tab: chrome.tabs.Tab, close: boolean) {
  const job = onJobSite(tab.url);
  const { side_panel } = await prefs();
  await chrome.action.setPopup({ tabId: tab.id!, popup: side_panel && job ? "" : "popup.html" });
  if (close && !job && tab.active) await chrome.sidePanel.close({ windowId: tab.windowId }).catch(() => undefined); // not open: nothing to close
}
chrome.tabs.onUpdated.addListener((_id, change, tab) => void ((change.url || change.status === "complete") && fitPanel(tab, true).catch(() => undefined)));
chrome.tabs.onActivated.addListener(({ tabId }) => void chrome.tabs.get(tabId).then((t) => fitPanel(t, true)).catch(() => undefined));
// a change on the site reaches the pill with the next job page; at most one GET /me a minute for it
let freshened = 0;
let fresh: Promise<void> | undefined;
function freshen() {
  if (fresh && Date.now() - freshened < 60_000) return fresh;
  freshened = Date.now();
  return (fresh = api<Me>("/me").then(
    async (me) => {
      await chrome.storage.session.set({ lang: me.language });
      await remember(me.preferences);
    },
    () => undefined,
  ));
}

// A finished job while the popup is closed: a tick (or ! when it failed) on the toolbar icon. The popup clears it.
function badge(ok: boolean) {
  void chrome.action.setBadgeBackgroundColor({ color: ok ? "#1E7B52" : "#C2362B" }); // success / error tokens
  void chrome.action.setBadgeText({ text: ok ? "✓" : "!" });
}

// The API runs one AI call per user at a time and answers a second with 429 at once, so tailorings started together
// (the side panel's async mode) queue here: each waits its turn for the AI call, saying so, then runs on its own.
async function oneAtATime<T>(key: string, step: string, work: () => Promise<T>): Promise<T> {
  const { held } = await navigator.locks.query();
  if (held?.some((l) => l.name === "rayume:ai")) await write(key, { step: (await words()).stepQueued });
  return navigator.locks.request("rayume:ai", async () => {
    await write(key, { step, startedAt: Date.now() }); // the wait doesn't count towards STALE
    return work();
  });
}
// when this browser session started, for the side panel's list of this session's jobs
void chrome.storage.session.get("since").then((s) => s.since || chrome.storage.session.set({ since: Date.now() }));

// Chrome stops an idle worker after 30 s; an AI call can take longer. Any extension API call resets that timer.
async function busy<T>(work: () => Promise<T>): Promise<T> {
  const ping = setInterval(() => chrome.runtime.getPlatformInfo(), 20_000);
  try {
    return await work();
  } finally {
    clearInterval(ping);
  }
}

// what the user reads when a step fails; the API's codes are in docs/backend/api.md
async function explain(error: unknown): Promise<string> {
  const t = await words();
  if (error instanceof SignedOut) return "signed_out";
  if (!(error instanceof ApiError)) return t.errOffline;
  if (error.status === 429) return error.detail === "daily_limit" ? t.errDaily : error.detail === "plan_limit" ? t.errPlan(Date.now() + error.retryAfter * 1000) : t.err429;
  if (error.detail === "no_experiences") return "no_experiences";
  if (error.status === 502) return t.err502;
  if (error.status === 404) return t.err404;
  if (error.status === 413 || error.status === 422) return t.errRead;
  if (error.detail === "render_failed") return t.errRender;
  // nothing picked the render up in 90 s: the resume is written, Try again only waits for its PDF again
  if (error.detail === "render_timeout") return t.errSlow;
  return t.errOurs;
}

// ---- the work ----
async function savePosting(key: string, job: Job): Promise<string> {
  const entry = await read(key);
  if (entry?.postingId) return entry.postingId;
  await write(key, { step: (await words()).stepSave });
  // already saved (on the site, in another browser, before a reinstall): use it instead of saving a second copy
  const id = postingKey(job.url);
  const saved = (await api<{ public_id: string; url: string | null }[]>("/job-postings")).find((p) => p.url && postingKey(p.url) === id);
  const posting =
    saved ??
    (await api<{ public_id: string }>("/job-postings", {
      method: "POST",
      // the API's caps; a page can hold a longer title. The logo's URL is LinkedIn's: the API keeps its own copy
      body: JSON.stringify({ title: job.title.slice(0, 200), company: (job.company || "Unknown company").slice(0, 200), url: job.url, description: job.description, logo_source: job.logo || null }),
    }));
  await write(key, { postingId: posting.public_id });
  return posting.public_id;
}
// the same job saved twice: LinkedIn's by id, any other site's by its address
const postingKey = (url: string) => url.match(/linkedin\.com\/jobs\/view\/(\d+)/)?.[1] ?? url;

// ---- the fit score (docs/extension/README.md#the-fit-score) ----
// Only the LinkedIn job the user opened is scored: nothing is fetched for the rest of the list, whose cards get a
// badge only once they've been opened. Cached per account in chrome.storage.local as `fits:<public_id>`.
// The score and the job's skills land in either order, so an entry can hold one without the other; both expire together.
type Fits = Record<string, Partial<Fit> & { skills?: Skill[]; at: number }>;
const FIT_DAYS = 7;
const FIT_KEEP = 500;
const linkedInId = (url: string) => url.match(/linkedin\.com\/jobs\/view\/(\d+)/)?.[1];
// the cache key: the LinkedIn job id, else the page's address (a JSON-LD job elsewhere; never a badge, ids only)
const jobKey = (url: string) => linkedInId(url) ?? url;
async function cachedFits(): Promise<[string, Fits]> {
  const key = `fits:${await whoami()}`;
  const all = ((await chrome.storage.local.get(key))[key] ?? {}) as Fits;
  const fresh = Object.entries(all).filter(([, f]) => Date.now() - f.at < FIT_DAYS * 86_400_000);
  return [key, Object.fromEntries(fresh)];
}
async function keepFit(id: string, found: Omit<Partial<Fits[string]>, "at">) {
  await navigator.locks.request("rayume:fits", async () => {
    const [key, fits] = await cachedFits();
    const kept = Object.entries({ ...fits, [id]: { ...fits[id], ...found, at: fits[id]?.at ?? Date.now() } }).sort(([, a], [, b]) => b.at - a.at).slice(0, FIT_KEEP);
    await chrome.storage.local.set({ [key]: Object.fromEntries(kept) });
  });
}
type SavedFit = { url: string | null; keywords: string[]; fit: (Fit & { met?: string[] | null }) | null };
let listing: Promise<SavedFit[]> | undefined; // the score and the skills ask together: one request
async function savedJob(id: string) {
  listing ??= api<SavedFit[]>("/job-postings").finally(() => (listing = undefined));
  return (await listing).find((p) => p.url && jobKey(p.url) === id);
}
const asPreview = (job: Job) => JSON.stringify({ title: job.title.slice(0, 200), company: (job.company || "Unknown company").slice(0, 200), description: job.description });
const scoring = new Map<string, Promise<Fit | null>>(); // one call per job, shared by tabs asking together
// the job's score: cached, else the saved posting's `fit`, else POST /job-postings/fit (saves nothing). Any failure
// (429, 502, offline, no experience) is null and not retried: the next time the job is opened asks again.
function scoreJob(id: string, job: Job): Promise<Fit | null> {
  const running = scoring.get(id);
  if (running) return running;
  const work = (async () => {
    const cached = (await cachedFits())[1][id];
    if (cached?.score !== undefined) return cached as Fit;
    const { score, stack, level, education } = (await savedJob(id))?.fit ?? (await api<{ fit: Fit }>("/job-postings/fit", { method: "POST", body: asPreview(job) })).fit;
    await keepFit(id, { score, stack, level, education });
    return { score, stack, level, education };
  })()
    .catch(() => null)
    .finally(() => scoring.delete(id));
  scoring.set(id, work);
  return work;
}
// What the job asks for: cached, else the saved posting's, else POST /job-postings/skills (saves nothing). That one costs
// more than a score, so the pill and the badges never ask for it. A failure is null, and the next open asks again.
const readingSkills = new Map<string, Promise<Skill[] | null>>();
function skillsOf(id: string, job: Job): Promise<Skill[] | null> {
  const running = readingSkills.get(id);
  if (running) return running;
  const work = (async () => {
    const cached = (await cachedFits())[1][id]?.skills;
    if (cached) return cached;
    const saved = await savedJob(id);
    const met = saved?.fit?.met;
    // never checked against the resume: shown as only what it asks for, and not kept, since a later check fills it in
    if (saved && !met) return saved.keywords.map((label) => ({ label, met: null }));
    const skills = saved ? saved.keywords.map((label) => ({ label, met: met!.includes(label) })) : (await api<{ skills: Skill[] }>("/job-postings/skills", { method: "POST", body: asPreview(job) })).skills;
    await keepFit(id, { skills });
    return skills;
  })()
    .catch(() => null)
    .finally(() => readingSkills.delete(id));
  readingSkills.set(id, work);
  return work;
}
// LinkedIn's pane lands after the address changes, so a read can hold the last job's text under the new id: the
// last description each tab scored tells it apart, and the read waits for the pane to switch
const lastScored = new Map<number, { id: string; description: string }>();
async function readOpenJob(tabId: number): Promise<Job | null> {
  for (let i = 0; i < 4; i++) {
    const [read] = await chrome.scripting.executeScript({ target: { tabId }, func: capture }).catch(() => []);
    const job = read?.result as Job | null | undefined;
    const id = job && linkedInId(job.url);
    if (!job || !id) return null;
    const last = lastScored.get(tabId);
    if (!last || last.id === id || last.description !== job.description) {
      lastScored.set(tabId, { id, description: job.description });
      return job;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}
async function fitReply(tabId: number) {
  if (!(await prefs()).page_button) return null;
  await freshen(); // a token whose account was deleted or signed out is only found out by asking the API
  try {
    await accessToken(); // signed out: no score and no badges
  } catch {
    return null;
  }
  const job = await readOpenJob(tabId);
  const score = job ? ((await scoreJob(linkedInId(job.url)!, job))?.score ?? null) : null;
  const [, fits] = await cachedFits().catch(() => ["", {} as Fits] as const);
  return { score, scores: Object.fromEntries(Object.entries(fits).flatMap(([id, f]) => (f.score === undefined ? [] : [[id, f.score]]))), name: (await words()).fitName };
}

type Render = { status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

// the PDF of a version: queue it (or find it), then poll until it compiles; returns a signed URL good for 5 minutes.
// One poll per version, shared: a retry or the popup asking while one is running joins it instead of adding another.
const polls = new Map<string, Promise<string>>();
function pdfUrl(resumeId: string, version: number): Promise<string> {
  const path = `/resumes/${resumeId}/renders/pdf?version=${version}`;
  let poll = polls.get(path);
  if (!poll) {
    poll = pollRender(path).finally(() => polls.delete(path));
    polls.set(path, poll);
  }
  return poll;
}
async function pollRender(path: string): Promise<string> {
  let render = await api<Render>(path, { method: "POST" });
  for (let i = 0; render.status !== "ok"; i++) {
    if (render.status === "failed") throw new ApiError(500, "render_failed");
    if (i > 60) throw new ApiError(500, "render_timeout");
    await new Promise((r) => setTimeout(r, 1500));
    render = await api<Render>(path);
  }
  return render.url!;
}

const readQuietly = (key: string) => read(key).catch(() => undefined);
const working = (e?: Entry) => !!e && ["saving", "tailoring", "changing"].includes(e.phase) && Date.now() - (e.startedAt ?? 0) < STALE;
type Posting = { public_id: string; title: string; company: string; url: string | null; logo_url: string | null; stage: Stage; applied_on: string | null; sent_resume: { public_id: string; version: number } | null };
type Resume = { public_id: string; version: number; job_posting_id: string | null; updated_at: string };

async function sync(key: string, job: Job) {
  if (working(await read(key))) return;
  const [postings, resumes] = await Promise.all([api<Posting[]>("/job-postings"), api<Resume[]>("/resumes")]);
  const entry = await read(key);
  if (working(entry)) return;
  const posting = postings.find((p) => p.public_id === entry?.postingId) ?? postings.find((p) => p.url && postingKey(p.url) === postingKey(job.url));
  if (!posting) return entry?.applied ? write(key, { applied: undefined, stage: undefined, sent: undefined }) : undefined;
  const mine = resumes.filter((r) => r.job_posting_id === posting.public_id).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const resume = resumes.find((r) => r.public_id === entry?.resumeId) ?? mine.find((r) => r.public_id === posting.sent_resume?.public_id) ?? mine[0];
  const known = resume?.public_id === entry?.resumeId ? (entry?.messages ?? []) : [];
  const messages = resume && !known.length ? [{ from: "rayume" as const, text: (await words()).ready(posting.company), edits: await editsIn(resume.public_id, resume.version) }] : known;
  if (working(await read(key))) return;
  await write(key, {
    job: entry?.job ?? job,
    phase: !resume || (entry?.error && entry.phase === "saved") ? "saved" : "ready",
    step: undefined,
    postingId: posting.public_id,
    resumeId: resume?.public_id,
    version: resume?.version,
    messages,
    applied: posting.applied_on ?? undefined,
    stage: posting.stage,
    sent: posting.sent_resume && posting.sent_resume.public_id === resume?.public_id ? posting.sent_resume.version : undefined,
  });
}

async function markApplied(key: string, on: boolean) {
  const entry = await read(key);
  if (!entry?.postingId) return;
  const day = on ? new Date().toLocaleDateString("en-CA") : null;
  const sent = on && entry.resumeId ? { sent_resume: { public_id: entry.resumeId, version: entry.version } } : {};
  try {
    const posting = await api<Posting>(`/job-postings/${entry.postingId}`, { method: "PATCH", body: JSON.stringify({ applied_on: day, ...sent }) });
    await write(key, { applied: posting.applied_on ?? undefined, stage: posting.stage, sent: on ? entry.version : undefined, error: undefined });
  } catch (e) {
    await write(key, { error: await explain(e) });
  }
}

type CalendarEvent = { job_posting_id: string; kind: string; day: string | null; starts_at: string | null; minutes: number | null };
async function next(): Promise<Next[]> {
  const [postings, resumes, calendar] = await Promise.all([
    api<Posting[]>("/job-postings"),
    api<Resume[]>("/resumes"),
    api<{ events: CalendarEvent[]; follow_ups: string[] }>("/calendar"),
  ]);
  const today = new Date().toLocaleDateString("en-CA");
  const make = (kind: Next["kind"], p: Posting, more: Partial<Next> = {}): Next => ({ kind, id: p.public_id, title: p.title, company: p.company, logo: p.logo_url, url: p.url ?? `${SITE}/jobs?job=${p.public_id}`, ...more });
  const interviews = calendar.events
    .filter((e) => e.kind === "interview" && (e.starts_at ? Date.parse(e.starts_at) + (e.minutes ?? 60) * 60_000 > Date.now() : e.day! >= today))
    .flatMap((e) => postings.filter((p) => p.public_id === e.job_posting_id).map((p) => make("interview", p, { url: `${SITE}/prep/${p.public_id}`, at: e.starts_at ?? undefined, day: e.day ?? undefined })));
  const rest = postings.filter((p) => !interviews.some((i) => i.id === p.public_id));
  const waiting = rest.filter((p) => p.stage === "saved" && !p.applied_on);
  const written = (p: Posting) => resumes.some((r) => r.job_posting_id === p.public_id);
  return [
    ...interviews.slice(0, 2),
    ...waiting.filter(written).map((p) => make("send", p)).slice(0, 3),
    ...rest.filter((p) => calendar.follow_ups.includes(p.public_id)).map((p) => make("follow", p, { url: `${SITE}/jobs?job=${p.public_id}` })).slice(0, 2),
    ...waiting.filter((p) => !written(p)).map((p) => make("tailor", p)),
  ].slice(0, 5);
}

async function save(key: string, job: Job) {
  await write(key, { job, phase: "saving", startedAt: Date.now(), error: undefined });
  try {
    await savePosting(key, job);
    await write(key, { phase: "saved", step: undefined });
  } catch (e) {
    await write(key, { phase: "idle", step: undefined, error: await explain(e) });
  }
}

// What was touched, for the chat: a tailoring says so itself (its rewrites and what it left out), a change asked for in
// words is compared with the version before. Only a nicety: if reading fails, the chat just has no list.
const contentOf = (resumeId: string, version: number) => api<{ content: Content }>(`/resumes/${resumeId}/versions/${version}`).then((r) => r.content);
async function editsIn(resumeId: string, version: number, asked = false): Promise<Edit[] | undefined> {
  try {
    const names = await words();
    if (!asked) return editsOf(await contentOf(resumeId, version), names);
    const [before, now] = await Promise.all([contentOf(resumeId, version - 1), contentOf(resumeId, version)]);
    return diffEdits(before, now, names);
  } catch {
    return undefined;
  }
}

async function undo(key: string, message: number, edit: number, on: boolean) {
  const mark = async (undone: boolean, more: Partial<Entry> = {}) => {
    const messages = (await read(key))?.messages ?? [];
    await write(key, { ...more, messages: messages.map((m, i) => (i === message ? { ...m, edits: m.edits?.map((e, j) => (j === edit ? { ...e, undone } : e)) } : m)) });
  };
  await navigator.locks.request(`rayume:undo:${key}`, async () => {
    const entry = await read(key);
    const line = entry?.messages[message]?.edits?.[edit];
    if (!entry?.resumeId || !line || !!line.undone === on || working(entry)) return;
    await mark(on, { error: undefined });
    try {
      const current = await api<{ version: number; content: Content }>(`/resumes/${entry.resumeId}`);
      const content = swap(current.content, line, on);
      if (!content) return await mark(!on, { error: (await words()).errMoved });
      const saved = await api<{ version: number }>(`/resumes/${entry.resumeId}/versions`, { method: "POST", body: JSON.stringify({ base_version: current.version, content }) });
      await write(key, { version: saved.version });
    } catch (e) {
      await mark(!on, { error: await explain(e) });
    }
  });
}

async function tailor(key: string, job: Job, template: string) {
  await write(key, { job, phase: "tailoring", startedAt: Date.now(), error: undefined });
  try {
    // a retry after the PDF failed: the resume is written, so only compile it again (no second AI call)
    let resume = await read(key).then((e) => (e?.resumeId && e.version ? { public_id: e.resumeId, version: e.version } : null));
    if (!resume) {
      const create = async () => {
        const postingId = await savePosting(key, job);
        return oneAtATime(key, (await words()).stepWrite, () =>
          api<{ public_id: string; version: number }>("/resumes", {
            method: "POST",
            body: JSON.stringify({ title: `${job.company}, ${job.title}`.slice(0, 200), template, job_posting_id: postingId }),
          }),
        );
      };
      resume = await create().catch(async (e) => {
        // the job was deleted on the site since it was saved here: save it again, once
        if (!(e instanceof ApiError && e.detail === "job_posting_not_found")) throw e;
        await write(key, { postingId: undefined });
        return create();
      });
      await write(key, { resumeId: resume.public_id, version: resume.version });
    }
    await write(key, { step: (await words()).stepCompile });
    const [, edits] = await Promise.all([pdfUrl(resume.public_id, resume.version), editsIn(resume.public_id, resume.version)]);
    await write(key, {
      phase: "ready",
      step: undefined,
      messages: [{ from: "rayume", text: (await words()).ready(job.company), edits }],
    });
    badge(true);
  } catch (e) {
    const entry = await read(key).catch(() => undefined);
    await write(key, { phase: entry?.postingId ? "saved" : "idle", step: undefined, error: await explain(e) });
    badge(false);
  }
}

// A change asked for in the chat, or (no message) the whole resume tailored again from the current Master Resume.
async function change(key: string, message?: string) {
  const entry = await read(key);
  if (!entry?.resumeId) return;
  const messages = message ? [...entry.messages, { from: "you" as const, text: message }] : entry.messages;
  const t = await words();
  await write(key, { phase: "changing", startedAt: Date.now(), error: undefined, messages, step: message ? t.updating : t.stepRewrite });
  try {
    const resume = await oneAtATime(key, message ? t.updating : t.stepRewrite, async () =>
      message
        ? api<{ version: number; reply: string }>(`/resumes/${entry.resumeId}/changes`, { method: "POST", body: JSON.stringify({ message }) })
        : { ...(await api<{ version: number }>(`/resumes/${entry.resumeId}/regenerate`, { method: "POST", body: "{}" })), reply: t.retailored },
    );
    await write(key, { step: t.stepCompile, version: resume.version });
    const [, edits] = await Promise.all([pdfUrl(entry.resumeId, resume.version), editsIn(entry.resumeId, resume.version, !!message)]);
    await write(key, { phase: "ready", step: undefined, messages: [...messages, { from: "rayume", text: resume.reply, edits }] });
    badge(true);
  } catch (e) {
    // the resume was deleted on the site: back to the saved job, so Tailor can write a new one
    const gone = e instanceof ApiError && e.status === 404;
    await write(key, gone ? { phase: "saved", step: undefined, resumeId: undefined, version: undefined, messages: [], error: await explain(e) } : { phase: "ready", step: undefined, error: await explain(e) });
    badge(false);
  }
}

chrome.runtime.onMessage.addListener((command: Command, sender, reply) => {
  // a job site's content script (page.ts) may only ask about its own tab, its fit score and open Rayume on it
  const fromPage = !sender.url?.startsWith(chrome.runtime.getURL(""));
  if (fromPage && (!["page", "open", "fit"].includes(command.type) || !sender.tab?.id)) return false;
  const run = async () => {
    switch (command.type) {
      case "page": {
        const picked = await prefs();
        void freshen();
        if (!picked.page_button) return null;
        const [read] = await chrome.scripting.executeScript({ target: { tabId: sender.tab!.id! }, func: capture }).catch(() => []);
        const known = read?.result && (await readQuietly(keyFor(read.result as Job)));
        const t = await words();
        return (read?.result ? { label: known?.applied ? t.pillApplied : known?.resumeId ? t.pillReady : t.pill, panel: picked.side_panel, mark: MARK_D } : null) satisfies PageReply;
      }
      case "fit":
        return (sender.tab?.id ? fitReply(sender.tab.id) : null) satisfies Promise<FitReply> | null;
      case "score":
        return scoreJob(jobKey(command.job.url), command.job);
      case "skills":
        return busy(() => skillsOf(jobKey(command.job.url), command.job));
      case "open":
        // the pill's click is a user gesture, and it ends at the first await: open before anything else
        return (command.panel ? chrome.sidePanel.open({ tabId: sender.tab!.id! }) : chrome.action.openPopup({ windowId: sender.tab!.windowId })).then(
          () => null,
          () => null,
        );
      case "session":
        // with no experience to write from, the popup hides Tailor instead of letting it fail
        return accessToken().then(
          () => Promise.all([api<Me>("/me"), api<unknown[]>("/experiences")]).then(
            async ([me, list]) => {
              await chrome.storage.session.set({ lang: me.language });
              await remember(me.preferences);
              const session: Session = { signedIn: true, hasExperience: list.length > 0, me };
              await chrome.storage.session.set({ session });
              return session;
            },
            (e) => ({ signedIn: !(e instanceof SignedOut) }), // unknown: keep Tailor, its own call explains a failure
          ),
          async () => {
            await chrome.storage.session.remove("session");
            return { signedIn: false };
          },
        );
      case "logout":
        // the site's session too: the extension has none of its own (it signs in with the site's refresh cookie)
        await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" }).catch(() => undefined);
        await chrome.storage.session.remove(["token", "lang", "session"]);
        await forgetJobs();
        await remember();
        return null;
      case "sync":
        return sync(command.key, command.job).catch(() => undefined);
      case "next":
        return next().catch(() => []);
      case "applied":
        return markApplied(command.key, command.on);
      case "save":
        return void busy(() => save(command.key, command.job));
      case "tailor":
        return void busy(() => tailor(command.key, command.job, command.template));
      case "change":
        return void busy(() => change(command.key, command.message));
      case "regenerate":
        return void busy(() => change(command.key));
      case "undo":
        return void busy(() => undo(command.key, command.message, command.edit, command.on));
      case "downloaded": {
        const entry = await read(command.key);
        if (entry?.resumeId) await api("/events", { method: "POST", body: JSON.stringify({ name: "resume.downloaded", resume_id: entry.resumeId }) }).catch(() => null);
        return null;
      }
      case "pdf": {
        const entry = await read(command.key);
        return entry?.resumeId && entry.version ? pdfUrl(entry.resumeId, entry.version).catch(() => null) : null;
      }
    }
  };
  run().then(reply);
  return true; // reply comes asynchronously
});
