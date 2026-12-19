"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion, useInView } from "motion/react";
import { ease, useStill } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { job, person, story } from "../(home)/story";

const text = copy({
  en: {
    signup: "Your experience, typeset for the job you want.",
    login: "Save a job and your resume sets itself for it.",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
  },
  "pt-BR": {
    signup: "Sua experiência, diagramada para a vaga que você quer.",
    login: "Salve uma vaga e seu currículo se ajusta a ela.",
    experience: "Experiência",
    education: "Formação",
    skills: "Habilidades",
  },
});

// where each of the job's terms waits above the sheet before it falls into the page (left %, top %, size px)
const spots: Record<string, [number, number, number]> = { Go: [10, 52, 42], PostgreSQL: [36, 22, 34], Kafka: [62, 58, 38], gRPC: [80, 8, 32] };
// the gaps between beats, in ms. Beat 1: the lines are set, 2: the terms appear, 3 to 6: each term lands
// a flight eases in and out, so the eye can follow a term from the field to the page
const arc = [0.65, 0, 0.35, 1] as const;
const beats = { signup: [500, 2300, 1300, 380, 380, 380], login: [200, 500, 1200, 380, 380, 380] };

// the deep field: our ultramarine sinking towards ink, with paper light falling where the sheet lies
const field: CSSProperties = {
  background: [
    "radial-gradient(75% 50% at 50% 62%, color-mix(in oklab, var(--color-surface) 22%, transparent), transparent 72%)",
    "linear-gradient(180deg, var(--color-accent-deep) 0%, color-mix(in oklab, var(--color-accent-deep) 82%, var(--color-ink)) 55%, color-mix(in oklab, var(--color-accent-deep) 55%, var(--color-ink)) 100%)",
  ].join(","),
};
const lift: CSSProperties = {
  boxShadow: "0 60px 120px -40px color-mix(in oklab, var(--color-ink) 75%, transparent), 0 0 0 1px color-mix(in oklab, var(--color-ink) 10%, transparent)",
};
// never closer to the caption than 340px, so short windows keep the terms clear of it
const sheet = "absolute top-[max(40%,340px)] left-1/2 aspect-[8.5/11] w-[84%] max-w-[680px] -translate-x-1/2 rounded-[6px]";

// the sequence waits while the tab is hidden
const subscribe = (cb: () => void) => (document.addEventListener("visibilitychange", cb), () => document.removeEventListener("visibilitychange", cb));
const useVisible = () => useSyncExternalStore(subscribe, () => document.visibilityState === "visible", () => true);

// one line of type: on sign up the lines arrive in reading order, on sign in they're there with the sheet
function Line({ i, play, shown, still, as = "p", className = "", children }: { i: number; play: boolean; shown: boolean; still: boolean; as?: "p" | "li"; className?: string; children: ReactNode }) {
  const M = motion[as];
  const off = { opacity: 0, y: 6 };
  return (
    <M className={className} initial={play ? off : false} animate={shown ? { opacity: 1, y: 0 } : off} transition={still ? { duration: 0 } : { duration: 0.6, delay: i * 0.11, ease }}>
      {children}
    </M>
  );
}

// The visual side of sign in and sign up: one large sheet of paper on a deep ultramarine field. On sign up, Lucas's
// resume (docs/design/SYSTEM.md, Continuity) typesets itself line by line; on sign in it's already set. Then the
// Nubank job's terms appear on the field and fall into the page one by one, where they settle as highlights.
// Plays once, and waits while off screen or hidden. Reduced motion shows the settled page. Decorative: the form is the page.
export function Story() {
  const lang = useLang();
  const t = text[lang];
  const s = story[lang];
  const signup = usePathname().endsWith("/signup");
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const visible = useVisible();

  const waits = beats[signup ? "signup" : "login"];
  const [beat, setBeat] = useState(0);
  const now = still ? waits.length : beat;
  useEffect(() => {
    if (still || !inView || !visible || beat >= waits.length) return;
    const id = setTimeout(() => setBeat((b) => b + 1), waits[beat]);
    return () => clearTimeout(id);
  }, [still, inView, visible, beat, waits]);
  const landed = (k: string) => job.keywords.indexOf(k) < now - 2;
  const quick = still ? { duration: 0 } : undefined;
  const line = { play: signup, shown: !signup || now >= 1, still };

  // The job's terms in the text. As each lifts off the field it turns into its highlight, then flies to where it
  // first appears in the page. Its other mentions light up after it.
  const seen = new Set<string>();
  const marked = new RegExp(`\\b(${job.keywords.join("|")})\\b`);
  const mark = (str: string) =>
    str.split(marked).map((part, i) => {
      if (i % 2 === 0) return part;
      const first = !seen.has(part);
      seen.add(part);
      const on = landed(part);
      const fade = (from: number, to: number, delay: number) => ({
        initial: { opacity: still ? to : from },
        animate: { opacity: to },
        transition: quick ?? { duration: 0.35, delay },
      });
      return (
        <span key={i} className="relative inline-block indent-0 leading-none">
          <span className={`rounded-[0.2em] transition-[opacity,background-color,color] duration-500 ${!first && on ? `bg-tint text-accent-text ${still ? "" : "delay-[1200ms]"}` : ""} ${first && on ? "opacity-0" : ""}`}>{part}</span>
          {first && on && (
            <motion.span layoutId={`term-${part}`} transition={quick ?? { duration: 1.3, ease: arc }} className="absolute inset-0">
              <motion.span {...fade(0, 1, 0)} className="absolute -inset-x-[0.12em] inset-y-0 rounded-[0.2em] bg-tint" />
              <motion.span {...fade(1, 0, 0)} className="absolute inset-0 text-white">
                {part}
              </motion.span>
              <motion.span {...fade(0, 1, 0)} className="relative text-accent-text">
                {part}
              </motion.span>
            </motion.span>
          )}
        </span>
      );
    });

  return (
    <aside aria-hidden className="hidden p-3 lg:block">
      <div ref={ref} data-theme="light" style={field} className="sticky top-3 h-[calc(100dvh-1.5rem)] overflow-hidden rounded-[20px] text-white">
        <LayoutGroup>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={quick ?? { duration: 0.8, ease }} className="absolute top-0 left-0 px-12 pt-12 xl:px-14 xl:pt-14">
            <p className="max-w-[20ch] font-heading text-[clamp(2rem,2.7vw,2.75rem)] leading-[1.06] tracking-[-0.02em]">{signup ? t.signup : t.login}</p>
            <p className="mt-5 flex items-center gap-2.5 text-[14px] text-white/80">
              <span className="grid size-7 place-items-center rounded-lg bg-white">
                <Image src={job.logo} alt="" width={18} height={18} className="size-[18px]" />
              </span>
              {s.role} · {job.company}
            </p>
          </motion.div>

          {/* the job's terms, waiting on the field */}
          <div className="absolute inset-x-0 top-[calc(max(40%,340px)-150px)] h-[130px]">
            {job.keywords.map((k, i) => {
              const [x, y, size] = spots[k];
              return (
                !landed(k) && (
                  <motion.span
                    key={k}
                    layoutId={`term-${k}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={now >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                    transition={{ duration: 0.9, delay: now === 2 ? i * 0.14 : 0, ease }}
                    style={{ left: `${x}%`, top: `${y}%`, fontSize: size }}
                    className="absolute font-serif leading-none whitespace-nowrap"
                  >
                    {k}
                  </motion.span>
                )
              );
            })}
          </div>

          {/* the other versions behind it, one for every job saved */}
          {[-5, 3.5].map((r, i) => (
            <motion.div
              key={r}
              initial={{ opacity: 0, rotate: 0 }}
              animate={{ opacity: 1, rotate: r }}
              transition={quick ?? { duration: 1.4, delay: 0.5 + i * 0.1, ease }}
              className={`${sheet} border border-white/20 ${i ? "bg-white/[0.07]" : "bg-white/[0.12]"}`}
            />
          ))}

          {/* the sheet: white like a print, large, running off the bottom of the field */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={quick ?? { duration: 1.1, delay: 0.1, ease }}
            style={lift}
            className={`@container ${sheet} bg-white font-serif text-ink`}
          >
            {/* sized in container units, so the page scales as one with the panel */}
            <div className="px-[9%] pt-[8%] text-[2.15cqw] leading-[1.55]">
              <Line i={0} {...line} className="text-center text-[5.2cqw] leading-none tracking-[0.01em]">
                {person.name}
              </Line>
              <Line i={1} {...line} className="mt-[1.8cqw] text-center text-[1.9cqw] text-ink/70">
                {person.email} | {person.github} | São Paulo
              </Line>

              <Line i={2} {...line} className="mt-[5cqw] border-b border-ink/70 pb-[0.3cqw] text-[2.5cqw] font-semibold">
                {t.experience}
              </Line>
              <Line i={3} {...line} className="mt-[1.4cqw] flex justify-between gap-3 font-semibold">
                <span>{s.employer}</span>
                <span className="shrink-0 font-normal text-ink/70">2024 – 2025</span>
              </Line>
              <ul className="mt-[1cqw] grid gap-[1cqw]">
                {s.tailored.map((b, i) => (
                  <Line key={i} i={4 + i} {...line} as="li" className="pl-[2.4cqw] -indent-[1.8cqw]">
                    {"• "}
                    {mark(b)}
                  </Line>
                ))}
              </ul>

              <Line i={7} {...line} className="mt-[4.4cqw] border-b border-ink/70 pb-[0.3cqw] text-[2.5cqw] font-semibold">
                {t.education}
              </Line>
              <Line i={8} {...line} className="mt-[1.4cqw] flex justify-between gap-3">
                <span className="font-semibold">{s.degree}</span>
                <span className="shrink-0 text-ink/70">2022 – 2026</span>
              </Line>

              <Line i={9} {...line} className="mt-[4.4cqw] border-b border-ink/70 pb-[0.3cqw] text-[2.5cqw] font-semibold">
                {t.skills}
              </Line>
              <Line i={10} {...line} className="mt-[1.4cqw]">
                {mark([...job.keywords, "TypeScript", "Docker", "Linux"].join(", "))}
              </Line>
            </div>
          </motion.div>
        </LayoutGroup>
      </div>
    </aside>
  );
}
