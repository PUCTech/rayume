"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Resume, ResumeEntry, ResumeProfile } from "@/lib/api";
import { authed, type User } from "@/lib/auth";
import { kinds, listExperiences } from "@/lib/experiences";
import { FieldError } from "../../(auth)/form";
import { createResume } from "../../resumes/store";
import { dates, words, type ResumeLang } from "../../resumes/tex";
import { templates } from "../../templates/data";
import { Tick } from "../cv/cv";
import { explain, heading, lede, next as button, useSlow } from "../shell";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "../store";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { reducedMotion } from "@/lib/motion";
import { X } from "@/components/icons";
import { buttonClass } from "@/components/site";

const text = copy({
  en: {
    steps: (name: string) => ["Reading your experience", "Picking what fits best", "Rewriting your bullets", `Laying it out in ${name}`],
    myResume: "My resume",
    ready: "Your resume is ready",
    nothing: "Nothing to write from yet",
    snag: "Rayume hit a snag",
    writing: "Writing your resume",
    opening: "Opening your resumes.",
    empty: "Your experience is empty, so there's no resume to write. Add your jobs, projects or schools, and Rayume writes from them.",
    nothingSaved: "Nothing was saved. Try again; your CV and details are kept.",
    slow: "Taking longer than usual: the AI is busy right now, and Rayume keeps trying.",
    from: (name: string) => `From your experience, in ${name}. This takes about ten seconds.`,
    done: ", done",
    retry: "Try again",
    toResumes: "Go to your resumes",
    addExperience: "Add your experience",
    later: "Finish later",
  },
  "pt-BR": {
    steps: (name: string) => ["Lendo sua experiência", "Escolhendo o que combina melhor", "Reescrevendo seus tópicos", `Diagramando no ${name}`],
    myResume: "Meu currículo",
    ready: "Seu currículo está pronto",
    nothing: "Ainda não há de onde escrever",
    snag: "O Rayume tropeçou",
    writing: "Escrevendo seu currículo",
    opening: "Abrindo seus currículos.",
    empty: "Sua experiência está vazia, então não há currículo para escrever. Adicione seus empregos, projetos ou estudos, e o Rayume escreve a partir deles.",
    nothingSaved: "Nada foi salvo. Tente de novo; seu CV e seus dados continuam aqui.",
    slow: "Demorando mais que o normal: a IA está ocupada agora, e o Rayume continua tentando.",
    from: (name: string) => `A partir da sua experiência, no ${name}. Leva uns dez segundos.`,
    done: ", feito",
    retry: "Tentar de novo",
    toResumes: "Ir para seus currículos",
    addExperience: "Adicionar sua experiência",
    later: "Terminar depois",
  },
});

const STEP_MS = 1600;
// how long "Your resume is ready" stays before the sheet drops into /resumes
const READY_MS = 1700;
const LEAVE_MS = 700;
const sections: Record<string, string> = { professional: "Experience", education: "Education", project: "Projects", certification: "Certifications", volunteering: "Volunteering" };
// a heading as the resume prints it, in its language
const titleOf = (k: string, lang: ResumeLang) => words[lang].headings[sections[k]] ?? sections[k];

// One POST per visit: React runs an effect twice in development, and a second call would write (and spend) a
// second resume. Keyed by the template and the attempt.
const asked = new Map<string, Promise<Resume>>();

type Sheet = { profile: Pick<ResumeProfile, "name" | "email" | "phone" | "address" | "profession">; entries: ResumeEntry[]; lang: ResumeLang };

// The last step: the AI writes the first resume from the experience (POST /resumes) while a sheet in the picked
// template sets the user's own entries, line by line. When the API answers, the sheet swaps to what it wrote
// (the rewritten bullets ink in over the originals), gets its tick, and drops into /resumes, where it's listed.
export function Write() {
  const router = useRouter();
  const [{ template, resume: written }] = useState(readOnboarding);
  const tpl = templates.find((x) => x.file === template) ?? templates[0];
  const w = text[useLang()];
  const steps = w.steps(tpl.name);
  const [attempt, setAttempt] = useState(0);
  const [paced, setStep] = useState(0);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Sheet | null>(null);
  const [done, setDone] = useState<Sheet | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [id, setId] = useState("");
  const slow = useSlow(!done && !error);

  // the sheet starts from what the user has: their profile and entries as imported, before the AI touches them
  useEffect(() => {
    Promise.all([authed<User>("GET", "/me"), listExperiences()]).then(
      ([me, list]) => setDraft({ profile: me, entries: kinds.flatMap((k) => list.filter((e) => e.type === k).map((e) => ({ ...e.data, type: e.type }))), lang: me.language }),
      () => {},
    );
  }, []);

  useEffect(() => {
    // written already (a reload after it answered): onboarding is over
    if (written) {
      clearOnboarding();
      markOnboarded().then(() => router.replace("/resumes"));
      return;
    }
    const key = `${template}:${attempt}`;
    if (!asked.has(key)) asked.set(key, createResume({ title: w.myResume, template }));
    let gone = false;
    asked.get(key)!.then(
      (r) => {
        if (gone) return;
        saveOnboarding({ resume: r.public_id });
        markOnboarded();
        setId(r.public_id);
        setDone({ profile: r.content.profile, entries: r.content.entries, lang: r.content.language ?? "en" });
      },
      (e) => !gone && setError(explain(e)),
    );
    return () => {
      gone = true;
    };
  }, [template, attempt, written, router, w.myResume]);

  // the steps are paced, not reported: the last one waits for the API
  useEffect(() => {
    if (error || done || paced >= steps.length - 1) return;
    const id = setTimeout(() => setStep(paced + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [paced, error, done, steps.length]);
  const step = done ? steps.length : paced;

  // Ready: a beat to see it, then /resumes opens with ?new= so the card says it's new. Where the browser has View
  // Transitions, this sheet becomes that card: both are named resume-<id>, and the browser morphs one into the other
  // while the rest of the page crossfades. Elsewhere, or with reduced motion, the sheet drops away first.
  useEffect(() => {
    if (!done) return;
    const url = `/resumes?${new URLSearchParams({ new: id })}`;
    const quick = reducedMotion();
    const morph = !quick && !!document.startViewTransition;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const go = () => {
      clearOnboarding();
      if (!morph) return router.replace(url);
      // The new page is captured once its card is in the DOM (the list is cached, so that's a few ms); 1.5 s at most,
      // then it goes as is. A MutationObserver, not requestAnimationFrame: a transition pauses rendering while this
      // runs, so frames never come, and the browser gives up after 4 s with the page frozen.
      const card = `[data-resume-card="${CSS.escape(id)}"]`;
      document.startViewTransition(
        () =>
          new Promise<void>((done) => {
            const watch = new MutationObserver(() => document.querySelector(card) && finish());
            const limit = setTimeout(() => finish(), 1500);
            const finish = () => {
              watch.disconnect();
              clearTimeout(limit);
              done();
            };
            watch.observe(document.body, { childList: true, subtree: true });
            router.replace(url);
          }),
      );
    };
    if (morph) timers.push(setTimeout(go, READY_MS));
    else timers.push(setTimeout(() => setLeaving(true), quick ? 900 : READY_MS), setTimeout(go, (quick ? 900 : READY_MS) + LEAVE_MS));
    return () => timers.forEach(clearTimeout);
  }, [done, id, router]);

  const empty = error === "empty";
  const retry = () => {
    setError("");
    setStep(0);
    setAttempt((a) => a + 1);
  };

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`font-heading ${heading}`}>{done ? w.ready : empty ? w.nothing : error ? w.snag : w.writing}</h1>
      <p className={lede}>
        {done ? w.opening : empty ? w.empty : error ? w.nothingSaved : slow ? w.slow : w.from(tpl.name)}
      </p>

      {!empty && <Page sheet={done ?? draft} final={!!done} leaving={leaving} id={id} />}

      {!empty && (
        <ol className="mt-7 grid gap-3.5">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 motion-reduce:transition-none ${i <= step ? "text-ink" : "text-ink/70"}`}>
              {error && i === step ? (
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full ring-2 ring-error ring-inset">
                  {/* a cross, not only the red: the failed step reads without colour */}
                  <X weight="bold" className="size-3 text-error" />
                </span>
              ) : (
                <Tick state={i < step ? "done" : i === step ? "now" : "todo"} />
              )}
              {s}
              {i < step && <span className="sr-only">{w.done}</span>}
            </li>
          ))}
        </ol>
      )}
      <p role="status" className="sr-only">
        {done ? w.ready : error ? "" : `${steps[Math.min(step, steps.length - 1)]}…`}
      </p>

      {error && !empty && (
        <div className="mt-6 grid justify-items-start gap-3">
          <FieldError id="write-error">{error}</FieldError>
          <button type="button" onClick={retry} className={button}>
            {w.retry}
          </button>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-end gap-3 pt-10 pb-6 lg:pb-10">
        {empty ? (
          <>
            <Link href="/resumes" className={buttonClass({ variant: "ghost", size: "lg" })}>
              {w.toResumes}
            </Link>
            <Link href="/settings/experience" className={button}>
              {w.addExperience}
            </Link>
          </>
        ) : (
          !done && (
            <Link href="/resumes" className={buttonClass({ variant: "ghost", size: "lg" })}>
              {w.later}
            </Link>
          )
        )}
      </div>
    </div>
  );
}

// The resume being set: the top of a real white sheet (a print stays white in dark mode), its lines inking in one
// after another. Before the API answers it shows the user's own entries; after, what the AI wrote, faster.
function Page({ sheet, final, leaving, id }: { sheet: Sheet | null; final: boolean; leaving: boolean; id: string }) {
  let n = 0;
  // each line's turn to ink in: slow while writing, quick for the finished version
  const at = () => ({ "--d": `${(final ? 0.05 : 0.32) * n++ + 0.1}s` }) as CSSProperties;
  const p = sheet?.profile;
  const contact = p ? [p.email, p.phone, p.address].filter(Boolean).join("  |  ") : "";
  const groups = sheet ? kinds.filter((k) => sheet.entries.some((e) => e.type === k)) : [];

  return (
    <div className={`relative mt-8 ${leaving ? "ob-file" : ""}`} data-theme="light" style={final && id ? { viewTransitionName: `resume-${id}`, viewTransitionClass: "resume" } as CSSProperties : undefined}>
      <div
        aria-hidden
        className={`overflow-hidden rounded-xl bg-white shadow-float transition-shadow duration-500 ${final ? "shadow-[0_0_0_2px_var(--color-accent-deep),0_20px_48px_-20px_rgb(22_27_34/0.3)]" : ""}`}
      >
        {/* keyed by draft or final: the finished resume sets again from the top; the page runs on past the fade */}
        <div key={final ? "final" : "draft"} className="h-[15.5rem] px-6 pt-6 font-serif text-[9.5px] leading-[1.45] text-ink [mask-image:linear-gradient(to_bottom,black_70%,transparent)] lg:h-[17rem]">
          {p ? (
            <>
              <p className="ob-ink text-center text-[17px] font-bold tracking-[0.04em] uppercase" style={at()}>
                {p.name}
              </p>
              {contact && (
                <p className="ob-ink mt-0.5 truncate text-center text-[8.5px] text-ink/75" style={at()}>
                  {contact}
                </p>
              )}
              {groups.map((k) => (
                <section key={k} className="mt-3">
                  <p className="ob-ink border-b border-ink pb-px text-[10.5px] font-bold" style={at()}>
                    {titleOf(k, sheet!.lang)}
                  </p>
                  {sheet!.entries
                    .filter((e) => e.type === k)
                    .slice(0, 3)
                    .map((e, i) => (
                      <div key={i} className="mt-1.5">
                        <p className="ob-ink flex justify-between gap-3" style={at()}>
                          <span className="truncate font-bold">{e.organization ?? e.title}</span>
                          {e.start && <span className="shrink-0 text-ink/80">{dates(e.start, e.end, sheet!.lang)}</span>}
                        </p>
                        {e.organization && (
                          <p className="ob-ink truncate italic" style={at()}>
                            {e.title}
                          </p>
                        )}
                        {e.bullets.slice(0, 2).map((b, j) => (
                          <p key={j} className="ob-ink line-clamp-2 pl-3 -indent-2" style={at()}>
                            {"• "}
                            {/* bullets carry only <b>, <i> and <u> (the API's rule): drop those three; React escapes the rest as text */}
                            {b.replace(/<\/?[biu]>/g, "")}
                          </p>
                        ))}
                      </div>
                    ))}
                </section>
              ))}
            </>
          ) : (
            // waiting for /me: the sheet's shape, breathing, until the user's own lines arrive
            <div className="grid gap-2">
              {[40, 64, 100, 88, 72, 100, 80].map((w, i) => (
                <span key={i} className={`ob-breathe mx-auto block h-2 rounded-full bg-ink/10 ${i < 2 ? "" : "mx-0"}`} style={{ width: `${w}%`, "--d": `${i * 0.1}s` } as CSSProperties} />
              ))}
            </div>
          )}
        </div>
      </div>
      {final && (
        <span className="ob-pop absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-accent-deep text-white ring-4 ring-white" style={{ animationDelay: "0.35s" }}>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        </span>
      )}
    </div>
  );
}
