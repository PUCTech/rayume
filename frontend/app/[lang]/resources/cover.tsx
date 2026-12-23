import { cn } from "@/lib/utils";
import { Sheets } from "../sheets";

// A guide's cover, and the blog's: the sweep of pages in its own colour. Fills its parent, rounded with it.
const tones: Record<string, string> = {
  "resume-guide": "#4338f5",
  "github-profile": "#8a4dff",
  "ats-checklist": "#12a37a",
  applications: "#ff6a4d",
  "interview-prep": "#1f8fff",
  blog: "#0fa3b8",
  "first-offer": "#ff4d8d",
};

export function Cover({ slug, className = "" }: { slug: string; className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0 isolate block overflow-hidden rounded-[inherit] bg-mist", className)}>
      <Sheets shape={Object.keys(tones).indexOf(slug) % 2 ? "right" : "corner"} tone={tones[slug]} />
    </span>
  );
}
