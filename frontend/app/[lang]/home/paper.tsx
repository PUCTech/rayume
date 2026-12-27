"use client";

import { useEffect, useRef, useState } from "react";
import type { Experience } from "@/lib/api";
import type { User } from "@/lib/auth";
import { plain } from "@/lib/experiences";
import { reducedMotion } from "@/lib/motion";
import { useLang } from "../lang";
import { text } from "./text";

// The Master Resume's words on a sheet, for when it can't be typeset (panel.tsx): a line just added is lit and
// scrolled to
export function Paper({ me, experiences }: { me: User; experiences: Experience[] }) {
  const t = text[useLang()];
  const [known] = useState(() => new Set(experiences.flatMap((e) => e.data.bullets)));
  const fresh = useRef<HTMLLIElement>(null);
  const lines = experiences.reduce((n, e) => n + e.data.bullets.length, 0);
  useEffect(() => {
    fresh.current?.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [lines]);
  const skills = [...new Set(experiences.flatMap((e) => e.data.hard_skills))];
  const head = "mt-5 border-b border-ink/50 pb-1 text-[13px] font-semibold";
  return (
    <div data-theme="light" className="font-serif min-h-full rounded-md bg-white px-6 py-7 text-[11.5px] leading-[1.5] text-ink shadow-card">
      <p className="text-center text-[21px] leading-tight">{me.name}</p>
      <p className="mt-1 truncate text-center text-[10.5px] opacity-70">{[me.address, me.email].filter(Boolean).join(", ")}</p>
      {experiences.length === 0 && <p className="mt-10 text-center text-[13px] opacity-70">{t.empty}</p>}
      {experiences.map((e) => (
        <section key={e.public_id} className="mt-4">
          <p className="flex justify-between gap-3 font-semibold">
            <span className="min-w-0 truncate">{[e.data.organization, e.data.title].filter(Boolean).join(", ")}</span>
            <span className="shrink-0 font-normal opacity-70">{e.data.start?.slice(0, 4)}</span>
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-3.5">
            {e.data.bullets.map((b, i) => {
              const isNew = !known.has(b);
              return (
                <li key={i} ref={isNew ? fresh : undefined} className={isNew ? "-mx-1 rounded bg-ink/[0.06] px-1" : undefined}>
                  {plain(b)}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {skills.length > 0 && (
        <>
          <p className={head}>{t.skills}</p>
          <p className="mt-1.5">{skills.join(", ")}</p>
        </>
      )}
    </div>
  );
}
