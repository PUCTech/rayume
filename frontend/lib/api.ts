// The browser's side of the bearer routes (docs/backend/endpoints/). Requests go through lib/auth.ts's authed
// (bearer token, refreshed as needed); signed out, the page goes to sign-in and comes back.
import { authed, ApiError, type Link } from "./auth";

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
};
export type Experience = { public_id: string; type: ExperienceType; raw_text: string; data: ExperienceData; position: number; created_at: string; updated_at: string };
export type ResumeEntry = ExperienceData & { type: ExperienceType };
export type ResumeProfile = { name: string; profession: string | null; summary: string | null; email: string; phone: string | null; address: string | null; links: Link[] };
export type ResumeContent = { profile: ResumeProfile; entries: ResumeEntry[] };
export type ResumeItem = { public_id: string; version: number; title: string; template: string; job_posting_id: string | null; created_at: string; updated_at: string };
export type Resume = ResumeItem & { content: ResumeContent };
export type JobPosting = {
  public_id: string;
  title: string;
  company: string;
  url: string | null;
  description?: string; // left out of the list
  keywords: string[];
  applied_on: string | null;
  sent_resume: { public_id: string; version: number; title: string } | null;
  created_at: string;
  updated_at: string;
};
export type Render = { kind: "pdf" | "preview"; version: number; template: string; status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

const signIn = () => window.location.assign(`/login?redirect_to=${encodeURIComponent(location.pathname + location.search)}`);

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
  const q = version ? `?version=${version}` : "";
  let r = await api<Render>(`/resumes/${id}/renders/pdf${q}`, { method: "POST" });
  for (let wait = 800; r.status === "queued" || r.status === "running"; wait = Math.min(wait * 1.5, 3000)) {
    await new Promise((ok) => setTimeout(ok, wait));
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    r = await api<Render>(`/resumes/${id}/renders/pdf${q}`);
  }
  if (r.status !== "ok" || !r.url) throw new ApiError(500, r.error ?? "render_failed");
  const res = await fetch(r.url, { signal });
  if (!res.ok) throw new ApiError(res.status);
  return URL.createObjectURL(await res.blob());
}

// The page as written, typeset now by the compile sandbox (POST /renders/live), as a blob URL: the editor's live
// preview off the dev server. tex is the whole document; nothing is stored. A LaTeX error is an ApiError 422
// whose body.lines are the compiler's "error: file.tex:LINE: message" lines; 429 asks to wait a second.
export const livePdf = (template: string, tex: string) =>
  api<Blob>("/renders/live", { method: "POST", body: { template, tex }, read: (res) => res.blob() }).then((blob) => URL.createObjectURL(blob));

// what an API error means to the person, for a status line
export const say = (e: unknown) =>
  e instanceof ApiError
    ? e.status === 0
      ? "Can't reach Rayume. Check your connection."
      : e.status === 429
        ? "Too many requests. Wait a minute and try again."
        : e.status === 502
          ? "Rayume's AI didn't answer. Try again."
          : e.status === 409
            ? "This changed in another tab. Reload to see it."
            : e.status === 422
              ? "Something here is too long or missing."
              : "Something went wrong. Try again."
    : "Something went wrong. Try again.";
