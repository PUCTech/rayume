import type { CSSProperties } from "react";

// a brand's colour on the ground it's on: itself on white, lifted toward the ink on dark, where Nubank's purple is 2:1
export const brandInk = (color: string, as: "mark" | "text" = "mark") => `color-mix(in oklab, ${color}, var(--color-ink) var(--brand-${as}))`;

// A company logo in its own brand colour (docs/design/SYSTEM.md, Colour: colour taken from the material). The SVGs
// in public/logos are one-colour glyphs, so the file is used as a mask and the brand colour fills it; `tile` puts
// it on a faint tile of the same colour.
export function BrandLogo({ src, color, size = 20, tile = false, className = "" }: { src: string; color: string; size?: number; tile?: boolean; className?: string }) {
  const glyph = (
    <span
      aria-hidden
      className="block shrink-0"
      style={{ width: size, height: size, backgroundColor: brandInk(color), mask: `url(${src}) center / contain no-repeat`, WebkitMask: `url(${src}) center / contain no-repeat` } as CSSProperties}
    />
  );
  if (!tile) return <span className={`inline-flex ${className}`}>{glyph}</span>;
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-lg ${className}`}
      style={{ width: size * 1.8, height: size * 1.8, backgroundColor: `color-mix(in oklab, ${color} 11%, var(--color-surface))` }}
    >
      {glyph}
    </span>
  );
}
