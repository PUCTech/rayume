// The browser's side of the bearer routes (docs/backend/api.md). Requests go through lib/auth.ts's authed
// (bearer token, refreshed as needed); signed out, the page goes to sign-in and comes back.
import { authed, ApiError, type Link } from "./auth";
import type { Currency } from "@/app/[lang]/pricing/plans";
import { copy, intl, pageLang, type Lang } from "./i18n";

export { ApiError };

export type ExperienceType = "professional" | "project" | "education" | "certification" | "volunteering";
export type ExperienceData = {
  title: string;
  organization: string | null;
  start: string | null; // YYYY-MM
  end: string | null; // null: current
  location: string | null;
  bullets: string[];
  hard_skills: string[];
  soft_skills: string[];
  section?: string | null; // the heading it prints under, when not its type's own (Hackathons, Awards)
  url?: string | null; // a certification's verification page, linked from its name
  code?: string | null; // its exam's code, CLF-C02, which the API fills for the ones it knows
};
export type Experience = { public_id: string; type: ExperienceType; raw_text: string; data: ExperienceData; position: number; created_at: string; updated_at: string };
export type ResumeEntry = ExperienceData & { type: ExperienceType };
export type ResumeProfile = { name: string; profession: string | null; summary: string | null; email: string; phone: string | null; address: string | null; links: Link[] };
// a resume's font, type size and margins (frontend/resumes/setup.json's keys); null is the template's own
export type ResumeSetup = { font: string | null; size: string | null; margin: string | null };
// tex: the whole document written by hand (an assistant over MCP), typeset instead of the template with the body
// one line of Technical Skills, "Languages: TypeScript, Python"; a resume without any lists every entry's hard skills
export type SkillGroup = { label: string; items: string[] };
export type LineRewrite = { now: string[]; was: string[]; why?: string | null; implied?: string[] };
export type ResumeContent = { profile: ResumeProfile; entries: ResumeEntry[]; skills?: SkillGroup[]; education_first?: boolean; setup?: ResumeSetup | null; tex?: string | null; language?: string | null; rewrites?: LineRewrite[]; left_out?: ResumeEntry[] }; // any BCP 47 tag: the resume text's, not the app's
export type ResumeItem = { public_id: string; version: number; title: string; template: string; job_posting_id: string | null; created_at: string; updated_at: string };
export type DeletedResume = ResumeItem & { deleted_at: string };
export type Resume = ResumeItem & { content: ResumeContent };
export type JobStage = "saved" | "applied" | "interviewing" | "offer" | "rejected" | "withdrawn";
export type JobPosting = {
  public_id: string;
  title: string;
  company: string;
  url: string | null;
  description?: string; // left out of the list
  keywords: string[];
  logo_url: string | null; // the API's copy of the company's logo
  // how well the Master Resume fits it (a Decisions model), null when never scored; met: the keywords it backs up
  fit?: { score: number; stack: boolean; level: boolean; education: boolean; seniority: "intern" | "junior" | "mid" | "senior"; scored_at: string; met?: string[] | null } | null;
  stage: JobStage;
  stage_on: string | null; // the day it got there; null while saved
  applied_on: string | null;
  sent_resume: { public_id: string; version: number; title: string } | null;
  created_at: string;
  updated_at: string;
  notes?: string | null;
  prep?: InterviewPrep | null; // left out of the list too
  news?: JobNews[]; // and this
};
// one thing a company answered, told by the user's AI app (docs/backend/mcp.md, News)
export type JobNews = { public_id: string; kind: "received" | "reply" | "assessment" | "interview" | "cancelled" | "offer" | "rejected" | "other"; happened_on: string; summary: string };
// a sheet for the interview: likely questions with your own lines that answer each, the requirements you lack, and what to ask
export type PrepLine = { title: string; organization: string | null; text: string; sent: boolean };
export type InterviewPrep = {
  language: Lang;
  questions: { question: string; lines: PrepLine[]; tip: string | null }[];
  gaps: { requirement: string; line: PrepLine | null }[]; // line: the closest thing you have
  ask: string[];
  resume: { public_id: string; version: number } | null;
  made_at: string;
};
export type EventKind = "interview" | "follow_up" | "deadline" | "other";
// something with a day in a job's process: day for all day, or starts_at, a moment each device shows in its own time zone
export type CalendarEvent = { public_id: string; job_posting_id: string; kind: EventKind; day: string | null; starts_at: string | null; minutes: number | null; place: string | null; note: string | null; created_at: string; updated_at: string };
// GET /calendar: follow_ups are the jobs worth one, by public id; feed is whether the private address is on
export type Calendar = { events: CalendarEvent[]; follow_ups: string[]; feed: boolean };
// GET /skills: one thing the current search's jobs ask for, once, whatever each posting calls it
export type Skill = {
  public_id: string;
  names: { en: string; "pt-BR": string };
  kind: "tool" | "practice" | "field" | "language" | "trait";
  status: "shown" | "missing" | "unknown"; // whether the Master Resume shows it
  stale: boolean; // the Master Resume changed since it was checked
  hidden: boolean; // answered "Not yet"
  jobs: number;
};
// POST /chat: Rayume's answer on the home page, with a resume line written from what was said, or the job a pasted
// posting is for
// replaces: the entry's line it's a better version of; revises: it takes the place of the line proposed just before
export type ChatDraft = { experience_id: string | null; type: ExperienceType; bullet: string; skills: string[]; replaces?: string | null; revises?: boolean };
// something to do with a saved job: a resume for it, or where it stands now, with an interview's day and time
export type ChatStep = { job_id: string; do: "tailor" | Exclude<JobStage, "saved">; day: string | null; time: string | null };
// a past conversation on the home page (GET /chats), without its messages
export type ChatItem = { public_id: string; title: string; updated_at: string; match?: string | null };
export type ChatReply = { reply: string; draft: ChatDraft | null; job: { title: string; company: string } | null; step: ChatStep | null; title: string | null; suggestion: string | null; seen: string | null; search: string | null };
export type Render = { kind: "pdf" | "preview"; version: number; template: string; status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

// replace: Back from sign-in skips the page that sent you there
const signIn = () => window.location.replace(`/login?redirect_to=${encodeURIComponent(location.pathname + location.search)}`);

// detail is the API's code, as in lib/auth.ts; 204 resolves to undefined; read reads a file instead of JSON
export async function api<T>(path: string, init: { method?: string; body?: object; read?: (res: Response) => Promise<T> } = {}): Promise<T> {
  try {
    return await authed<T>(init.method ?? "GET", path, init.body, init.read);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) signIn();
    throw e;
  }
}

// A resume version's PDF, as a blob URL: queues the render (or finds it done) and polls until it's typeset.
// The signed URL lives five minutes, so the file is fetched at once and kept as a blob.
export async function renderPdf(id: string, version?: number, signal?: AbortSignal): Promise<string> {
  const url = await renderUrl(`/resumes/${id}/renders/pdf${version ? `?version=${version}` : ""}`);
  if (signal?.aborted) throw new DOMException("aborted", "AbortError");
  const res = await fetch(url, { signal });
  if (!res.ok) throw new ApiError(res.status);
  return URL.createObjectURL(await res.blob());
}

// One poll per render, shared by every caller (the editor asks again after each save), given up after 90 s: a render
// nothing compiles (no dispatcher or worker running) would otherwise be polled forever, once per save.
const polls = new Map<string, Promise<string>>();
export const RENDER_TIMEOUT = 90_000;
function renderUrl(path: string): Promise<string> {
  let poll = polls.get(path);
  if (!poll) {
    poll = (async () => {
      const until = Date.now() + RENDER_TIMEOUT;
      let r = await api<Render>(path, { method: "POST" });
      // the dispatcher starts at once (the API notifies it), so a short render is often done in well under a second
      for (let wait = 300; r.status === "queued" || r.status === "running"; wait = Math.min(wait * 1.5, 3000)) {
        if (Date.now() + wait > until) throw new ApiError(504, "render_timeout");
        await new Promise((ok) => setTimeout(ok, wait));
        r = await api<Render>(path);
      }
      if (r.status !== "ok" || !r.url) throw new ApiError(500, r.error ?? "render_failed");
      return r.url;
    })().finally(() => polls.delete(path));
    polls.set(path, poll);
  }
  return poll;
}

// LaTeX as a PDF, or its blob URL, typeset now by the compile sandbox on the VM (POST /renders/live), in development
// too: nothing compiles on your machine. tex is the whole document; nothing is stored. A LaTeX error is an ApiError
// 422 whose body.lines are the compiler's "error: file.tex:LINE: message" lines; 429 asks to wait a second.
export const typesetPdf = (template: string, tex: string) =>
  api<Blob>("/renders/live", { method: "POST", body: { template, tex }, read: (res) => res.blob() });
export const toPdf = (template: string, tex: string) => typesetPdf(template, tex).then((blob) => URL.createObjectURL(blob));

// The user's plan (GET /me/plan). credit is what the days left of Plus take off a Pro, in centavos. limit and left are null while the plans aren't on sale: nothing is limited then.
export type PaidPlan = "plus" | "pro";
export type Payment = { public_id: string; plan: PaidPlan; months: number; amount: number; currency?: Currency; status: "pending" | "processing" | "paid" | "failed" | "expired" | "refunded" | "disputed"; created_at: string; paid_at: string | null };
export type MyPlan = { on_sale: boolean; plan: "free" | PaidPlan; periods: { plan: PaidPlan; until: string; months?: number }[]; limit: number | null; used: number; left: number | null; chat: { limit: number | null; used: number; left: number | null }; credit?: number; currency?: Currency | null; resets_at: string; payments: Payment[] };

// "January 1": a day of a plan, where its months are counted
export const planDay = (at: string | number, lang: Lang, year = false) =>
  new Intl.DateTimeFormat(intl[lang], { month: "long", day: "numeric", ...(year && { year: "numeric" }), timeZone: "America/Sao_Paulo" }).format(new Date(at)).replaceAll(" ", "\u00a0");

// what an API error means to the person, for a status line
const sayings = copy({
  en: {
    offline: "Can't reach Rayume. Check your connection.",
    busy: "Too many requests. Wait a minute and try again.",
    daily: "You've used today's AI. It opens up again over the next 24 hours; editing by hand still works.",
    month: (day: string) => `You've used this month's tailored resumes. More on ${day}. Editing, duplicating and your own AI still work.`,
    chat: (day: string) => `You've used this month's chat messages. More on ${day}.`,
    ai: "Rayume's AI didn't answer. Try again.",
    full: "You've reached the most an account keeps. Delete something you no longer use to make room.",
    conflict: "This changed in another tab. Reload to see it.",
    invalid: "Something here is too long or missing.",
    slow: "The PDF is taking longer than usual. Try again in a minute.",
    other: "Something went wrong. Try again.",
  },
  "pt-BR": {
    offline: "Não conseguimos falar com o Rayume. Confira sua conexão.",
    busy: "Muitos pedidos. Espere um minuto e tente de novo.",
    daily: "Você usou a IA de hoje. Ela volta aos poucos nas próximas 24 horas; editar à mão continua funcionando.",
    month: (day: string) => `Você usou os currículos adaptados deste mês. Mais em ${day}. Editar, duplicar e usar a sua própria IA continuam funcionando.`,
    chat: (day: string) => `Você usou as mensagens do chat deste mês. Mais em ${day}.`,
    ai: "A IA do Rayume não respondeu. Tente de novo.",
    full: "Você chegou ao máximo que uma conta guarda. Apague algo que não usa mais para abrir espaço.",
    conflict: "Isso mudou em outra aba. Recarregue para ver.",
    invalid: "Algo aqui está longo demais ou faltando.",
    slow: "O PDF está demorando mais que o normal. Tente de novo em um minuto.",
    other: "Algo deu errado. Tente de novo.",
  },
});

// What to tell the person about a failed request, in the page's language (<html lang>, set from the route)
export const say = (e: unknown, lang: Lang = pageLang()) => {
  const t = sayings[lang];
  return e instanceof ApiError
    ? e.status === 0
      ? t.offline
      : e.status === 429
        ? e.detail === "daily_limit" ? t.daily : e.detail === "plan_limit" || e.detail === "chat_limit" ? t[e.detail === "chat_limit" ? "chat" : "month"](planDay(Date.now() + (e.retryAfter ?? 0) * 1000, lang)) : t.busy
        : e.status === 502
          ? t.ai
          : e.status === 409
            ? String(e.detail).startsWith("too_many_") ? t.full : t.conflict
            : e.status === 422
              ? t.invalid
              : e.detail === "render_timeout"
                ? t.slow
                : t.other
    : t.other;
};
