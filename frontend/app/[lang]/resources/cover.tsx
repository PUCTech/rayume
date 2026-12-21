import Image from "next/image";
import { cn } from "@/lib/utils";
import "./cover.css";

// A guide's or post's cover: generative art drawn in code (flow fields, contour maps, harmonographs and warped
// rings over soft gradients, in one of six palettes), seeded by the slug. `scripts/covers.mjs` draws them into
// public/covers, a light and a dark version of each, because a dense field is megabytes of SVG. The page's theme
// picks the version. Decorative: the title says it all.

const src = (slug: string, wide: boolean, dark: boolean) => `/covers/${slug}${wide ? "-wide" : ""}${dark ? "-dark" : ""}.webp`;

// light by default, dark when the page is (html[data-theme=dark]); the hidden one isn't fetched while lazy
function Pair({ slug, wide, sizes, className = "", priority = false }: { slug: string; wide: boolean; sizes: string; className?: string; priority?: boolean }) {
  return (
    <>
      <Image src={src(slug, wide, false)} alt="" fill quality={90} sizes={sizes} priority={priority} className={`object-cover [[data-theme=dark]_&]:hidden ${className}`} />
      <Image src={src(slug, wide, true)} alt="" fill quality={90} sizes={sizes} className={`hidden object-cover [[data-theme=dark]_&]:block ${className}`} />
    </>
  );
}

// the lead and list cover: a 32:22 plate; sizes is how wide it's shown, so a small one fetches a small image
export function Cover({ slug, priority = false, sizes = "(min-width: 1024px) 240px, 192px", className = "" }: { slug: string; priority?: boolean; sizes?: string; className?: string }) {
  return (
    <div aria-hidden className={cn("relative block aspect-[32/22] w-full overflow-hidden rounded-card bg-mist", className)}>
      <Pair slug={slug} wide={false} priority={priority} sizes={sizes} />
    </div>
  );
}

// the article header's ground: the wide cover across the top of the page, washed toward the page colour behind the
// title (left on wide screens, all over on phones) so the words keep their contrast, and fading into the page below
export function CoverGround({ slug }: { slug: string }) {
  return (
    <div aria-hidden className="cv-ground pointer-events-none absolute -top-48 left-1/2 -z-10 h-[calc(100%+12rem)] w-screen -translate-x-1/2 print:hidden">
      <Pair slug={slug} wide sizes="100vw" priority className="cv-rise" />
      <div className="absolute inset-0 bg-paper/60 lg:bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-paper)_80%,transparent)_0%,color-mix(in_oklab,var(--color-paper)_62%,transparent)_38%,transparent_62%)]" />
    </div>
  );
}
