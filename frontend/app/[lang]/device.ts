// How Rayume looks on this device (Settings → Appearance, and ⌘K's dark mode).
export type Look = "theme" | "contrast" | "links" | "motion" | "colors";

// What the page is in now: the root layout's script sets these on <html> from the saved choice, else the device's.
export const looks = (key: Look, on: string) => typeof document !== "undefined" && document.documentElement.dataset[key] === on;

// Keeps a choice on this device and has the root layout's script apply it at once.
export function setLook(key: Look, value: string) {
  try {
    localStorage.setItem(`rayume:${key}`, value);
  } catch {}
  window.dispatchEvent(new Event("rayume:theme"));
}
