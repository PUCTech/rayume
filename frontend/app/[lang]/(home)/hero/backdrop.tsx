// The hero's liquid backdrop: three soft ultramarine pools drifting slowly behind the headline and the demo, so the
// glass above them has colour to bend. Transform-only CSS animations (hero.css), still under reduced motion and
// paused while the hero is off screen (data-paused, set by Hero).
export function Backdrop() {
  return (
    <div aria-hidden className="hero-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="hero-pool hero-pool-a" />
      <div className="hero-pool hero-pool-b" />
      <div className="hero-pool hero-pool-c" />
      {/* a fine paper grain over the colour, so the gradients don't band */}
      <div className="hero-grain" />
      {/* the pools fade into the paper at the bottom, under the next section */}
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-paper" />
    </div>
  );
}
