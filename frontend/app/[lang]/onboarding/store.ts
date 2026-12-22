import { authed } from "@/lib/auth";
import { templateOf } from "../templates/data";

// What onboarding keeps in this tab: the template picked (signup can preset it), and the resume saved, so a reload
// after saving doesn't write (and spend) a second one.
export type Onboarding = { template: string; resume: string };

const key = "rayume:onboarding";
const blank: Onboarding = { template: "classic", resume: "" };
const known = (t: unknown): t is string => typeof t === "string" && !!templateOf(t);

export function readOnboarding(): Onboarding {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Partial<Record<keyof Onboarding, unknown>>;
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    return { template: known(kept.template) ? kept.template : blank.template, resume: text(kept.resume) };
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
