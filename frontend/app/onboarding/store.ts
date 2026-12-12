
// What onboarding keeps between its steps, in this tab only. The CV's text goes to the API when it leaves the CV step.
// imported: the CV text already imported, so going back over the CV step or into Refine doesn't import it twice.
// resume: the one Refine made, reused while the template is the same.
export type Onboarding = { cv: string; template: string; imported: string; resume: { id: string; version: number; template: string } | null };

// the templates the backend can typeset (backend/src/backend/latex.py, BODY_TEMPLATES) and the editor can edit
// shortcut: by hand; read it from GET /templates once the API says which templates render
export const renderable = new Set(["classic", "modern"]);

const key = "rayume:onboarding";
const blank: Onboarding = { cv: "", template: "classic", imported: "", resume: null };

export function readOnboarding(): Onboarding {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Partial<Onboarding>;
    const r = kept.resume;
    return {
      cv: typeof kept.cv === "string" ? kept.cv : "",
      template: renderable.has(kept.template ?? "") ? kept.template! : blank.template,
      imported: typeof kept.imported === "string" ? kept.imported : "",
      resume: r && typeof r.id === "string" && Number.isInteger(r.version) && typeof r.template === "string" ? r : null,
    };
  } catch {
    return blank;
  }
}

export function saveOnboarding(changes: Partial<Onboarding>) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...readOnboarding(), ...changes }));
  } catch {}
}

export const steps = [
  { path: "/onboarding/cv", label: "Your CV" },
  { path: "/onboarding/about", label: "About you" },
  { path: "/onboarding/template", label: "Template" },
  { path: "/onboarding/refine", label: "Your resume" },
] as const;
