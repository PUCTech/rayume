import { cn } from "@/lib/utils";
import { Place, Plush } from "../(home)/sewn";
import type { Who } from "../plush";

// A guide's cover, and the blog's: its own hills and sky, and the ray that lives there (docs/design/SYSTEM.md, The felt world). Fills its
// parent, rounded with it. Words on it are ink, and stay in the sky.
const looks: Record<string, { hills: string; sky: string; who: Who }> = {
  "resume-guide": { hills: "#7f93ff", sky: "#abcef9", who: "pipa" },
  "github-profile": { hills: "#9a83e0", sky: "#ffd3e4", who: "nina" },
  "ats-checklist": { hills: "#5fae7e", sky: "#ffe9a8", who: "otto" },
  applications: { hills: "#e0785c", sky: "#ffd9ae", who: "zeca" },
  "interview-prep": { hills: "#5b9be0", sky: "#ffe3c2", who: "teo" },
  blog: { hills: "#6fb7c9", sky: "#ffd9ae", who: "otto" },
  "first-offer": { hills: "#e87fa8", sky: "#ffe6bd", who: "luna" },
};

export function Cover({ slug, ray, words = false, className = "" }: { slug: string; ray: string; words?: boolean; className?: string }) {
  const { hills, sky, who } = looks[slug];
  return (
    <span aria-hidden style={{ background: `color-mix(in srgb, ${sky} 60%, var(--color-surface))` }} className={cn("pointer-events-none absolute inset-0 isolate block overflow-hidden rounded-[inherit]", className)}>
      <Place hills={hills} sky={sky} words={words} />
      <Plush who={who} className={`absolute ${ray}`} />
    </span>
  );
}
