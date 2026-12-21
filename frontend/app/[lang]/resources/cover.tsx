import Image from "next/image";
import { cn } from "@/lib/utils";

// A guide's cover: one liquid-metal shape on its own dark ground, drawn by `scripts/covers.mjs` into public/covers/metal.
// The ground is the same in light and dark, so words on it are always white. Decorative: the title says it all.
const ground: Record<string, string> = {
  "resume-guide": "#0B0E2A",
  "github-profile": "#2A0B33",
  "ats-checklist": "#0B6B50",
  applications: "#3A0D12",
  "interview-prep": "#2B1A05",
  "first-offer": "#33081F",
};

// fills its parent. wide: the shape on the right, for words on the left; otherwise it's above the middle, for words
// under it. scrim darkens the side the words are on.
export function Cover({ slug, sizes, wide = false, priority = false, className = "" }: { slug: string; sizes: string; wide?: boolean; priority?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("absolute inset-0 overflow-hidden", className)} style={{ background: ground[slug] }}>
      <Image src={`/covers/metal/${slug}${wide ? "-wide" : ""}.webp`} alt="" fill quality={90} sizes={sizes} priority={priority} className="object-cover" />
      <span className={`absolute inset-0 ${wide ? "bg-linear-to-r from-black/60 via-black/50 via-50% to-transparent to-75%" : "bg-linear-to-t from-black/85 via-black/60 via-60% to-transparent to-90%"}`} />
    </span>
  );
}
