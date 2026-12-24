import Image from "next/image";
import type { Posting } from "../app/data";

// The monogram tiles, picked by the company's name so a company keeps its colour everywhere: tints of the
// accent family and of ink, each with a letter that passes AA on it (docs/design/SYSTEM.md).
const tiles = [
  "bg-[color-mix(in_oklab,var(--color-accent)_16%,var(--color-surface))] text-accent-text",
  "bg-[color-mix(in_oklab,var(--color-accent)_30%,var(--color-surface))] text-accent-text",
  "bg-accent-deep text-white",
  "bg-ink text-on-ink",
  "bg-[color-mix(in_oklab,var(--color-ink)_12%,var(--color-surface))] text-ink",
  "bg-[color-mix(in_oklab,var(--color-accent)_55%,var(--color-ink))] text-on-ink",
];
const tileOf = (name: string) => tiles[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % tiles.length];

// a logo is a site file's name (the demo jobs: "nubank") or a full URL (the API's copy of a saved job's logo)
export const logoSrc = (logo: string) => (logo.includes("/") ? logo : `/logos/${logo}.svg`);

// a company's logo, or its initial on a coloured tile when there is none (a job saved by hand)
export function Logo({ p, className }: { p: Pick<Posting, "company" | "logo">; className: string }) {
  return p.logo ? (
    // our logos are one-colour (ink) SVGs, so on the dark theme they turn light; a site's own image keeps its colours
    <Image
      src={logoSrc(p.logo)}
      alt=""
      width={24}
      height={24}
      unoptimized
      className={`${className} shrink-0 rounded-md ${logoSrc(p.logo).endsWith(".svg") ? "[[data-theme=dark]_&]:brightness-0 [[data-theme=dark]_&]:invert" : ""}`}
    />
  ) : (
    <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-md text-[0.8em] font-semibold ${tileOf(p.company)}`}>
      <span className="text-[11px] leading-none">{p.company.trim()[0]?.toUpperCase()}</span>
    </span>
  );
}
