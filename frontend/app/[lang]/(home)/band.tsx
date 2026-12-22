import type { ReactNode } from "react";

// A section band: a breath of the pool's blue that thins into the paper at both ends (page.tsx)
export function Band({ children }: { children: ReactNode }) {
  return (
    <div className="[--band:color-mix(in_oklab,var(--color-pool)_45%,var(--color-paper))] bg-[linear-gradient(transparent,var(--band)_7rem,var(--band)_calc(100%-7rem),transparent)]">
      {children}
    </div>
  );
}

// The resumes' face (hero/world.ts), flat: two eyes and a smile in the current colour
export const Face = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 12 12" shapeRendering="crispEdges" className={`fill-current ${className}`}>
    <path d="M2 3h2v3H2zM8 3h2v3H8zM3 8h1v1H3zM8 8h1v1H8zM4 9h4v1H4z" />
  </svg>
);
