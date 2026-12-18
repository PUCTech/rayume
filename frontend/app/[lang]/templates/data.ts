// The six templates the backend can typeset with a user's data (backend latex.BODY_TEMPLATES). The
// signed-in app uses this to name a resume's template and to pick one in onboarding; the public gallery
// reads every template from the API instead (./api.ts), since that list also holds imported ones that
// do not typeset yet. Keep these six here — they are the only ones that compile. layout and color are
// only what onboarding's picker shows, so they stay minimal.
export const templates = [
  { file: "classic", name: "Classic", layout: "One column", color: "Black & white" },
  { file: "jake", name: "Jake's Resume", layout: "One column", color: "Black & white" },
  { file: "awesome", name: "Awesome CV", layout: "One column", color: "Color" },
  { file: "altacv", name: "AltaCV", layout: "Two column", color: "Color" },
  { file: "moderncv", name: "moderncv", layout: "One column", color: "Black & white" },
  { file: "modern", name: "Modern", layout: "One column", color: "Color" },
];

// the gallery offers "Use this template" only on these; an imported one shows its sample PDF alone
export const usable = new Set<string>(templates.map((t) => t.file));
