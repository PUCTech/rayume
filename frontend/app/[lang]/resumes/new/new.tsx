"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "@/components/icons";
import { ApiError, say, type Resume } from "@/lib/api";
import type { Posting } from "../../app/data";
import { createResume, useJobs, useMe } from "../store";
import { Logo, primary, serif } from "../shared";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    steps: ["Reading your experience", "Picking what fits best", "Rewriting your bullets", "Laying it out"],
    tailorSteps: ["Reading the posting", "Picking your most relevant experience", "Rewriting bullets around what they ask for", "Laying it out"],
    gone: "That job isn't saved anymore.",
    untitled: "Untitled resume",
    noExperience: "Add your experience first: a resume is written from it.",
    back: "Back",
    newResume: "New resume",
    failed: "Couldn't write this one",
    nothingSaved: "Nothing was saved.",
    addExperience: "Add your experience",
    retry: "Try again",
    toResumes: "Back to your resumes",
    tailoring: (company: string) => `Tailoring your resume to ${company}`,
    writing: "Writing your resume",
    done: ", done",
  },
  "pt-BR": {
    steps: ["Lendo sua experiência", "Escolhendo o que combina melhor", "Reescrevendo seus tópicos", "Diagramando"],
    tailorSteps: ["Lendo a vaga", "Escolhendo sua experiência mais relevante", "Reescrevendo os tópicos em torno do que a vaga pede", "Diagramando"],
    gone: "Essa vaga não está mais salva.",
    untitled: "Currículo sem título",
    noExperience: "Adicione sua experiência primeiro: o currículo é escrito a partir dela.",
    back: "Voltar",
    newResume: "Novo currículo",
    failed: "Não deu para escrever este",
    nothingSaved: "Nada foi salvo.",
    addExperience: "Adicionar sua experiência",
    retry: "Tentar de novo",
    toResumes: "Voltar para seus currículos",
    tailoring: (company: string) => `Adaptando seu currículo: ${company}`,
    writing: "Escrevendo seu currículo",
    done: ", feito",
  },
});
const STEP_MS = 1800;
const secondary = "inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-ink/75 ring-1 ring-ink/10 transition hover:text-ink hover:ring-ink/25 pointer-coarse:py-3";

// One POST per new resume: React runs an effect twice in development, and a second call would write (and
// spend) a second resume. Keyed by what was asked for and the attempt.
const asked = new Map<string, Promise<Resume>>();

// A new resume (/resumes/new, or ?job=<id> to tailor it to a saved job): Rayume writes it from your
// experience with POST /resumes, which takes a few seconds, while the steps tick by; then the editor opens on it.
// The steps are paced, not reported: the last one waits for the API. A failure saves nothing and says why.
// shortcut: the API returns the finished resume, so there's no review of each change before it's written
// (todo/missing-endpoint-tailoring-proposals.md); the editor's undo and the version history stand in for it.
export function New() {
  const router = useRouter();
  const jobId = useSearchParams().get("job");
  const jobs = useJobs();
  const me = useMe();
  const t = text[useLang()];
  const job = jobId ? jobs?.find((j) => j.id === jobId) : undefined;
  const [attempt, setAttempt] = useState(0);
  const [failure, setError] = useState<{ text: string; empty?: boolean } | null>(null);
  const error = failure ?? (jobId && jobs && !job ? { text: t.gone } : null);
  const [step, setStep] = useState(0);
  const list = jobId ? t.tailorSteps : t.steps;

  useEffect(() => {
    if ((jobId && !job) || !me) return;
    const key = `${jobId ?? ""}:${attempt}`;
    if (!asked.has(key)) asked.set(key, createResume({ title: job ? `${job.company}, ${job.title}`.slice(0, 200) : t.untitled, template: me.preferences?.template ?? "classic", ...(job ? { job_posting_id: job.id } : {}) }));
    let gone = false;
    asked
      .get(key)!
      .then((r) => !gone && router.replace(`/resumes/${r.public_id}`))
      .catch((e) => !gone && setError(e instanceof ApiError && e.detail === "no_experiences" ? { text: t.noExperience, empty: true } : { text: say(e) }));
    return () => {
      gone = true;
    };
  }, [jobId, job, me, attempt, router, t]);

  useEffect(() => {
    if (error || step >= list.length - 1) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, error, list.length]);

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-ink/10 bg-paper px-3 sm:gap-3 sm:px-4">
        <Link href={jobId ? "/jobs" : "/resumes"} aria-label={t.back} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
          <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5 7 10l5 5" />
          </svg>
        </Link>
        {job && <Logo p={job} className="size-7" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{job ? job.company : t.newResume}</p>
          {job && <p className="truncate text-xs text-ink/65">{job.title}</p>}
        </div>
      </header>
      {error ? (
        <main className="grid flex-1 place-items-center px-4">
          <div className="w-full max-w-md">
            <h1 className={`${serif} text-[2rem] leading-tight tracking-[-0.02em]`}>{t.failed}</h1>
            <p className="mt-3 text-ink/65">
              {error.text} {t.nothingSaved}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {error.empty ? (
                <Link href="/settings/experience" className={`${primary} pointer-coarse:py-3`}>
                  {t.addExperience}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(0);
                    setAttempt((a) => a + 1);
                  }}
                  className={`${primary} pointer-coarse:py-3`}
                >
                  {t.retry}
                </button>
              )}
              <Link href="/resumes" className={secondary}>
                {t.toResumes}
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <Steps title={job ? t.tailoring(job.company) : t.writing} list={list} step={step} logo={job} done={t.done} />
      )}
    </div>
  );
}

// the steps Rayume works through, ticked off in turn; the current one waits for the API
function Steps({ title, list, step, logo, done }: { title: string; list: string[]; step: number; logo?: Posting; done: string }) {
  return (
    <main className="grid flex-1 place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        {logo && <Logo p={logo} className="mb-5 size-12" />}
        <h1 className={`${serif} text-[clamp(1.9rem,6vw,2.4rem)] leading-tight tracking-[-0.02em]`}>{title}</h1>
        <ol className="mt-7 grid gap-3.5">
          {list.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 motion-reduce:transition-none ${i <= step ? "text-ink" : "text-ink/65"}`}>
              <span
                aria-hidden
                className={`grid size-6 shrink-0 place-items-center rounded-full transition duration-300 motion-reduce:transition-none ${i < step ? "bg-accent-deep text-white" : i === step ? "ring-2 ring-accent-deep/60 ring-inset" : "ring-1 ring-ink/15 ring-inset"}`}
              >
                {i < step && <Check className="size-3.5" weight="bold" />}
              </span>
              {s}
              {i < step && <span className="sr-only">{done}</span>}
            </li>
          ))}
        </ol>
        <p role="status" className="sr-only">
          {list[step]}…
        </p>
      </div>
    </main>
  );
}
