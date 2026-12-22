"use client";

import { useEffect, useRef, useState } from "react";
import { api, type Resume, type ResumeContent, type ResumeEntry } from "@/lib/api";
import { masterOf, useExperiences, useMe } from "./store";
import { master, type Saved } from "./data";
import { wordsFor, type ResumeLang } from "./tex";

// A resume card's page: the resume's own content (name, contact, its sections and bullets) laid out as a small
// sheet, so every card looks like the person's resume and no two look alike. It's a sketch in the site's serif, not
// the typeset template: that needs a render per card.
// shortcut: one GET /resumes/{id}/versions/{n} per card, fetched when the card scrolls into view; a list endpoint that returns
// content (or preview renders) would replace it once there are many resumes.

const loaded = new Map<string, Promise<ResumeContent>>();
// a version never changes, so it is fetched once
const contentOf = (id: string, version?: number) => {
  const key = `${id}:${version}`;
  let hit = loaded.get(key);
  if (!hit) {
    hit = api<Resume>(`/resumes/${id}${version ? `/versions/${version}` : ""}`).then((r) => r.content);
    hit.catch(() => loaded.delete(key));
    loaded.set(key, hit);
  }
  return hit;
};

// the master is the profile and the experiences, already in the store; any other resume is fetched once seen
function useContent(r: Saved, seen: boolean): ResumeContent | undefined {
  const me = useMe();
  const experiences = useExperiences();
  const [content, setContent] = useState<ResumeContent>();
  const isMaster = r.id === master.id;
  useEffect(() => {
    if (isMaster || !seen) return;
    let live = true;
    contentOf(r.id, r.version).then((c) => live && setContent(c), () => {});
    return () => {
      live = false;
    };
  }, [isMaster, seen, r.id, r.version]);
  if (isMaster) return me && experiences ? masterOf(me, experiences).content : undefined;
  return content;
}

const order: [ResumeEntry["type"], string][] = [
  ["professional", "Experience"],
  ["project", "Projects"],
  ["education", "Education"],
  ["certification", "Certifications"],
  ["volunteering", "Volunteering"],
];
const year = (ym: string | null) => (ym ? ym.slice(0, 4) : "");
const span = (e: ResumeEntry, lang: ResumeLang) => [year(e.start), e.end === null ? (e.start ? wordsFor(lang).present : "") : year(e.end)].filter(Boolean).join(" – ");

function Page({ c }: { c: ResumeContent }) {
  // the card speaks the resume's language, as its PDF does
  const lang = c.language ?? "en";
  const contact = [c.profile.address, c.profile.email, c.profile.phone, ...c.profile.links.map((l) => l.label)].filter(Boolean).join("  ·  ");
  const skills = [...new Set(c.skills?.length ? c.skills.flatMap((g) => g.items) : c.entries.flatMap((e) => e.hard_skills))].slice(0, 14);
  return (
    <div className="font-serif text-[1.55cqw] leading-[1.35] text-ink">
      <p className="text-center text-[4.6cqw] font-semibold uppercase leading-none tracking-[0.04em]">{c.profile.name}</p>
      {contact && <p className="mt-[1.4cqw] truncate text-center text-[1.45cqw] text-ink/70">{contact}</p>}
      {order.map(([type, title]) => {
        const list = c.entries.filter((e) => e.type === type);
        if (!list.length) return null;
        return (
          <section key={type} className="mt-[3cqw]">
            <p className="border-b border-ink/60 pb-[0.5cqw] text-[2cqw] font-semibold">{wordsFor(lang).headings[title] ?? title}</p>
            {list.slice(0, 3).map((e, i) => (
              <div key={i} className="mt-[1.3cqw]">
                <p className="flex justify-between gap-[2cqw]">
                  <span className="truncate font-semibold">{[e.organization, e.title].filter(Boolean).join(", ")}</span>
                  <span className="shrink-0 text-ink/70">{span(e, lang)}</span>
                </p>
                {e.bullets.slice(0, 2).map((b, j) => (
                  <p key={j} className="line-clamp-2 pl-[1.6cqw] -indent-[1.2cqw]">
                    •&nbsp;{b}
                  </p>
                ))}
              </div>
            ))}
          </section>
        );
      })}
      {skills.length > 0 && (
        <section className="mt-[3cqw]">
          <p className="border-b border-ink/60 pb-[0.5cqw] text-[2cqw] font-semibold">{wordsFor(lang).skills}</p>
          <p className="mt-[1.3cqw] line-clamp-2">{skills.join(", ")}</p>
        </section>
      )}
    </div>
  );
}

// the sheet's lines while its content loads
function Bones() {
  return (
    <div aria-hidden className="animate-pulse motion-reduce:animate-none">
      <div className="mx-auto h-[4cqw] w-1/2 rounded-full bg-mist" />
      <div className="mx-auto mt-[2cqw] h-[1.6cqw] w-3/4 rounded-full bg-mist" />
      {[0, 1, 2].map((s) => (
        <div key={s} className="mt-[5cqw] space-y-[1.6cqw]">
          <div className="h-[2cqw] w-1/3 rounded-full bg-mist" />
          <div className="h-[1.5cqw] rounded-full bg-mist" />
          <div className="h-[1.5cqw] w-11/12 rounded-full bg-mist" />
          <div className="h-[1.5cqw] w-4/5 rounded-full bg-mist" />
        </div>
      ))}
    </div>
  );
}

export function ResumeSheet({ r }: { r: Saved }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const content = useContent(r, seen);
  return (
    // the container is the card; the page's sizes are fractions of its width (cqw), so it scales with the card. A
    // sheet of paper: light tokens in dark mode and high contrast too, or its ink would turn white on white
    <div ref={box} data-theme="light" className="absolute inset-0 overflow-hidden bg-white" style={{ containerType: "inline-size" }}>
      <div className="p-[7cqw]">
        {content ? (
          <div className="transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-[1cqw] starting:opacity-0">
            <Page c={content} />
          </div>
        ) : (
          <Bones />
        )}
      </div>
      {/* the page runs on past the card: fade its foot into the paper */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-linear-to-t from-white to-transparent" />
    </div>
  );
}
