import { cn } from "@/lib/utils";
import { Scene } from "./scenes";

// A guide's picture, and the blog's: what the guide does to a piece of your job hunt, on its own colour. Fills its
// parent; `wide` leaves the left of it (the top, on phones) for the words.
const tones: Record<string, string> = {
  "resume-guide": "#4338f5",
  "github-profile": "#8a4dff",
  "ats-checklist": "#12a37a",
  applications: "#ff6a4d",
  "interview-prep": "#1f8fff",
  blog: "#0fa3b8",
  "first-offer": "#ff4d8d",
};

export function Cover({ slug, wide = false, className = "" }: { slug: string; wide?: boolean; className?: string }) {
  const tone = tones[slug];
  return (
    <div
      aria-hidden
      style={{ backgroundImage: `radial-gradient(120% 130% at ${wide ? "88% 85%" : "70% 100%"}, color-mix(in oklab, ${tone} 34%, transparent), color-mix(in oklab, ${tone} 7%, transparent) 62%)` }}
      className={cn("pointer-events-none absolute inset-0 isolate overflow-hidden rounded-[inherit] bg-surface", className)}
    >
      <div
        style={{ backgroundImage: `radial-gradient(circle, color-mix(in oklab, ${tone} 60%, transparent) 1.1px, transparent 1.6px)` }}
        className="absolute inset-0 -z-10 bg-[length:22px_22px] [mask-image:radial-gradient(70%_90%_at_90%_100%,black,transparent)]"
      />
      <div className={`absolute grid place-items-center ${wide ? "inset-x-0 bottom-0 h-[22rem] px-6 lg:inset-y-0 lg:left-[52%] lg:h-auto lg:pl-0 lg:pr-14" : "inset-0 px-6"}`}>
        <Scene slug={slug} />
      </div>
    </div>
  );
}
