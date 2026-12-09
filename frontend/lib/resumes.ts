// The browser's side of docs/backend/endpoints/resumes.md and renders.md, as far as the frontend uses them.
import { authed } from "./auth";

export type Resume = { public_id: string; version: number; title: string; template: string };
type Render = { status: "queued" | "running" | "ok" | "failed"; url: string | null; error: string | null };

// Gemini writes version 1 from the Master Resume (/experiences). 400 no_experiences, 429, 502 tailor_failed
export const createResume = (title: string, template: string) => authed<Resume>("POST", "/resumes", { title, template });

// A version's PDF: queued (or found, for the same input), then polled until it compiles. Resolves to a signed URL
// that works for a few minutes; rejects with the compile's user-safe error, or after about 90 s.
export async function pdfUrl(id: string, version: number): Promise<string> {
  const path = `/resumes/${encodeURIComponent(id)}/renders/pdf?version=${version}`;
  let render = await authed<Render>("POST", path);
  for (let i = 0; render.status !== "ok"; i++) {
    if (render.status === "failed") throw new Error(render.error ?? "The PDF didn't compile.");
    if (i >= 60) throw new Error("The PDF is taking longer than usual.");
    await new Promise((r) => setTimeout(r, 1500));
    render = await authed<Render>("GET", path);
  }
  return render.url!;
}
