// Reduce motion: the person's choice (Settings → Appearance → Accessibility), which the root layout's script sets on
// <html> as data-motion, else the device's prefers-reduced-motion (the attribute is only there while dark mode is
// flagged on).
export function reducedMotion() {
  const choice = document.documentElement.dataset.motion;
  return choice ? choice === "reduce" : matchMedia("(prefers-reduced-motion: reduce)").matches;
}
