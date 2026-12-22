import overleaf from "./overleaf.json";

export type Fillable = { file: string; name: string; layout: string; color: string; picture?: string };

// The templates set by hand (frontend/resumes/<file>.tex), with a sample in public/resumes: the ones onboarding and
// the landing page show. The public gallery reads every template from the API instead (./api.ts).
export const templates: Fillable[] = [
  { file: "classic", name: "Classic", layout: "One column", color: "Black & white" },
  { file: "jake", name: "Jake's Resume", layout: "One column", color: "Black & white" },
  { file: "awesome", name: "Awesome CV", layout: "One column", color: "Color" },
  { file: "altacv", name: "AltaCV", layout: "Two column", color: "Color" },
  { file: "moderncv", name: "moderncv", layout: "One column", color: "Black & white" },
  { file: "modern", name: "Modern", layout: "One column", color: "Color" },
  { file: "cv-harvard-like", name: "Harvard-like CV", layout: "One column", color: "Black & white" },
  { file: "clean-resume", name: "Clean Resume", layout: "One column", color: "Black & white" },
  { file: "mbzuai-resume-template", name: "MBZUAI Resume", layout: "One column", color: "Color" },
  { file: "minimal-cv-template", name: "Minimal CV", layout: "One column", color: "Color" },
  { file: "sde-template-sharath", name: "SDE Resume", layout: "One column", color: "Color" },
];

// out of the gallery (the API's RETIRED), but still filled: resumes already use it
const retired: Fillable = { file: "dtu-sample-resume", name: "DTU Resume", layout: "One column", color: "Black & white" };

// every template Rayume can write a resume in: those, and the Overleaf imports scripts/overleaf/adapt.py rewrote (it
// writes overleaf.json). The backend decides the same from the template's LaTeX (models.Template.fills)
const all = new Map([...templates, retired, ...(overleaf as Fillable[])].map((t) => [t.file, t]));
export const templateOf = (slug: string | null | undefined) => all.get(slug ?? "");
export const templateName = (slug: string) => templateOf(slug)?.name ?? slug;
