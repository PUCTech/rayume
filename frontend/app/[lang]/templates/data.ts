// The templates the backend can typeset with a user's data (backend latex.BODY_TEMPLATES). The
// signed-in app uses this to name a resume's template and to pick one in onboarding; the public gallery
// reads every template from the API instead (./api.ts), since that list also holds imported ones that
// do not typeset yet. Keep them in step with latex.BODY_TEMPLATES: they are the only ones Rayume can fill. layout and color are
// only what onboarding's picker shows, so they stay minimal.
export const templates = [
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
  { file: "dtu-sample-resume", name: "DTU Resume", layout: "One column", color: "Black & white" },
];

// the gallery offers "Use this template" only on these; an imported one shows its sample PDF alone
export const usable = new Set<string>(templates.map((t) => t.file));

// the one to offer beside a template that can't be filled: the same columns first, then the same use of colour
export const closest = (t: { layout: string | null; color: string | null }) => {
  const score = (x: (typeof templates)[number]) => (x.layout === t.layout ? 2 : 0) + (x.color === t.color ? 1 : 0);
  return templates.reduce((best, x) => (score(x) > score(best) ? x : best));
};
