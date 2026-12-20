import { authed } from "@/lib/auth";
import { templates } from "../templates/data";

// What onboarding keeps between its steps, in this tab only. The CV's text goes to the API when it leaves the CV step.
// imported: the CV text already imported, so going back over the CV step never imports it twice (it would duplicate
// the entries). resume: the one the last step wrote, so a reload there doesn't write (and spend) a second one.
export type Onboarding = { cv: string; template: string; imported: string; resume: string };

const key = "rayume:onboarding";
const blank: Onboarding = { cv: "", template: "classic", imported: "", resume: "" };
const known = (t: unknown): t is string => templates.some((x) => x.file === t);

export function readOnboarding(): Onboarding {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Partial<Record<keyof Onboarding, unknown>>;
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    return { cv: text(kept.cv), template: known(kept.template) ? kept.template : blank.template, imported: text(kept.imported), resume: text(kept.resume) };
  } catch {
    return blank;
  }
}

export function saveOnboarding(changes: Partial<Onboarding>) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...readOnboarding(), ...changes }));
  } catch {}
}

// Onboarding is over: marked on the account (users.onboarded_at), so /onboarding sends them on from now on.
// A failure only means they could see onboarding again; nothing waits for it.
export function markOnboarded() {
  return authed("PATCH", "/me", { onboarded: true }).catch(() => {});
}

// done: onboarding is over, so a later signup in this tab starts clean
export function clearOnboarding() {
  try {
    sessionStorage.removeItem(key);
  } catch {}
}

export const steps = [
  { path: "/onboarding/cv", label: { en: "Your CV", "pt-BR": "Seu CV" } },
  { path: "/onboarding/review", label: { en: "What we found", "pt-BR": "O que encontramos" } },
  { path: "/onboarding/details", label: { en: "A few questions", "pt-BR": "Algumas perguntas" } },
  { path: "/onboarding/template", label: { en: "Template", "pt-BR": "Modelo" } },
  { path: "/onboarding/write", label: { en: "Your resume", "pt-BR": "Seu currículo" } },
] as const;
