"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { CaretLeft, CaretRight, Check, CircleNotch, FileText } from "@/components/icons";
import { buttonClass, useStill } from "@/components/site";
import { ApiError, say, type Resume } from "@/lib/api";
import type { Posting } from "../../app/data";
import { PlanLeft } from "../../plan-left";
import { createResume, justTailored, saveJob, useExperiences, useJobs, useMasterFailed, useMe, usePast } from "../store";
import { Logo } from "../shared";
import { SheetBones } from "../[id]/skeleton";
import { NewSkeleton } from "./skeleton";
import { copy } from "@/lib/i18n";
import { templateName, templateOf } from "../../templates/data";
import { useLang } from "../../lang";

const text = copy({
  en: {
    steps: ["Reading your experience", "Picking what fits best", "Rewriting your bullets", "Laying it out"],
    tailorSteps: ["Reading the posting", "Picking your most relevant experience", "Rewriting bullets around what they ask for", "Laying it out"],
    gone: "That job isn't saved anymore.",
    untitled: "Untitled resume",
    emptyTitle: "First, tell Rayume what you've done",
    noExperience: "Every resume is written from your experience, and there's none here yet. Bring your CV, or tell Rayume in a few taps.",
    back: "Back",
    newResume: "New resume",
    newIn: (name: string) => `New resume in ${name}`,
    failed: "Couldn't write this one",
    nothingSaved: "Nothing was saved.",
    addExperience: "Add your experience",
    retry: "Try again",
    plans: "See the plans",
    toResumes: "Back to your resumes",
    tailoring: (company: string) => `Tailoring your resume to ${company}`,
    writing: "Writing your resume",
    done: ", done",
    chooseTitle: "What is this resume for?",
    chooseLead: "Rayume writes it from your experience. Give it a job and it leads with what the posting asks for.",
    fromMaster: "Everything I've done",
    fromMasterHint: "Your master resume, written onto one page",
    savedJobs: "A job I saved",
    noJobs: "No saved jobs yet. Paste one below.",
    paste: "A posting I paste",
    company: "Company",
    jobTitle: "Job title",
    description: "Posting",
    descriptionHint: "Paste the whole description: what they ask for is what the resume leads with.",
    tailor: "Tailor my resume",
    savingJob: "Saving the job",
  },
  "pt-BR": {
    steps: ["Lendo sua experiência", "Escolhendo o que combina melhor", "Reescrevendo seus tópicos", "Diagramando"],
    tailorSteps: ["Lendo a vaga", "Escolhendo sua experiência mais relevante", "Reescrevendo os tópicos em torno do que a vaga pede", "Diagramando"],
    gone: "Essa vaga não está mais salva.",
    untitled: "Currículo sem título",
    emptyTitle: "Primeiro, conte o que você já fez",
    noExperience: "Todo currículo é escrito a partir da sua experiência, e ainda não tem nenhuma aqui. Traga seu CV ou conte em poucos toques.",
    back: "Voltar",
    newResume: "Novo currículo",
    newIn: (name: string) => `Novo currículo em ${name}`,
    failed: "Não deu para escrever este",
    nothingSaved: "Nada foi salvo.",
    addExperience: "Adicionar sua experiência",
    retry: "Tentar de novo",
    plans: "Ver os planos",
    toResumes: "Voltar para seus currículos",
    tailoring: (company: string) => `Adaptando seu currículo: ${company}`,
    writing: "Escrevendo seu currículo",
    done: ", feito",
    chooseTitle: "Para que é este currículo?",
    chooseLead: "O Rayume escreve a partir da sua experiência. Dê uma vaga e ele começa pelo que ela pede.",
    fromMaster: "Tudo o que já fiz",
    fromMasterHint: "Seu currículo mestre, numa página só",
    savedJobs: "Uma vaga que salvei",
    noJobs: "Nenhuma vaga salva ainda. Cole uma abaixo.",
    paste: "Uma vaga que eu colar",
    company: "Empresa",
    jobTitle: "Cargo",
    description: "Descrição da vaga",
    descriptionHint: "Cole a descrição inteira: o que a vaga pede é por onde o currículo começa.",
    tailor: "Adaptar meu currículo",
    savingJob: "Salvando a vaga",
  },
});
type Text = (typeof text)["en"];
const STEP_MS = 1800;
const ease = [0.22, 1, 0.36, 1] as const;
const field = "w-full rounded-xl bg-surface px-3.5 text-base text-ink shadow-card outline-none transition-shadow duration-200 placeholder:text-ink/50 focus:shadow-[0_0_0_1px_var(--color-accent-text),0_0_0_4px_color-mix(in_oklab,var(--color-accent)_12%,transparent)] sm:text-[15px]";

// One POST per new resume: React runs an effect twice in development, and a second call would write (and
// spend) a second resume. Keyed by what was asked for and the attempt.
const asked = new Map<string, Promise<Resume>>();

// The bar on top of /resumes/new, as the editor's: the way back and what's being written
function Bar({ back, children }: { back: string; children?: ReactNode }) {
  const t = text[useLang()];
  return (
    <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-ink/10 bg-paper px-2.5 sm:gap-3 sm:px-4">
      <Link href={back} aria-label={t.back} title={t.back} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-95 pointer-coarse:size-11">
        <CaretLeft aria-hidden className="size-[18px]" />
      </Link>
      {children}
    </header>
  );
}

// A new resume. /resumes/new writes one from your experience, ?job=<id> tailors it to a saved job: Rayume writes
// it with POST /resumes, which takes a few seconds, while the steps tick by; then the editor opens on it. The
// steps are paced, not reported: the last one waits for the API. A failure saves nothing and says why.
// ?choose asks first what it's for: everything you've done, a saved job, or a posting pasted here (saved as a
// job, then tailored to). ?template=<slug> writes it in that one (Use this template) instead of your usual.
// shortcut: the API returns the finished resume, so there's no review of each change before it's written
// (todo/missing-endpoint-tailoring-proposals.md); the editor's undo and the version history stand in for it.
export function New() {
  const params = useSearchParams();
  const asked = params.get("template");
  const template = asked && templateOf(asked) ? asked : undefined;
  const experiences = useExperiences();
  const failed = useMasterFailed();
  if (!experiences && !failed) return <NewSkeleton />;
  if (experiences?.length === 0) return <Empty />;
  return params.has("choose") ? <Choose template={template} /> : <Write jobId={params.get("job")} template={template} />;
}

// no experience yet: said before a job is picked or pasted, with onboarding as the way to add it
function Empty() {
  const t = text[useLang()];
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Bar back="/resumes">
        <p className="truncate text-[14px] font-medium">{t.newResume}</p>
      </Bar>
      <Stopped title={t.emptyTitle} body={t.noExperience}>
        <Link href="/onboarding" className={buttonClass({})}>
          {t.addExperience}
        </Link>
      </Stopped>
    </div>
  );
}

// why there's no resume, what to do about it, and the way back
function Stopped({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  const t = text[useLang()];
  return (
    <main className="grid flex-1 place-items-center px-5">
      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none">
        <h1 className="font-heading max-w-[18ch] text-[30px] leading-tight tracking-[-0.01em]">{title}</h1>
        <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-ink/70">{body}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {children}
          <Link href="/resumes" className={buttonClass({ variant: "secondary" })}>
            {t.toResumes}
          </Link>
        </div>
      </div>
    </main>
  );
}

function Choose({ template }: { template?: string }) {
  const router = useRouter();
  const t = text[useLang()];
  const still = useStill();
  const past = usePast();
  const jobs = useJobs()?.filter((j) => !j.applied && !past.job(j));
  const [posting, setPosting] = useState({ company: "", title: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const ready = !!posting.company.trim() && !!posting.title.trim() && posting.description.trim().length > 20;
  const go = (job?: Posting) => router.replace(`/resumes/new?${new URLSearchParams({ ...(job && { job: job.id }), ...(template && { template }) })}`);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setError("");
    saveJob({ company: posting.company.trim(), title: posting.title.trim(), description: posting.description.trim() }).then(go, (e) => {
      setError(say(e));
      setSaving(false);
    });
  };
  const rise = (i: number) => ({ initial: { opacity: 0, y: still ? 0 : 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: still ? 0 : 0.7, delay: still ? 0 : 0.08 * i, ease } });
  const head = "text-[15px] font-medium";
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Bar back="/resumes">
        <p className="truncate text-[14px] font-medium">{template ? t.newIn(templateName(template)) : t.newResume}</p>
      </Bar>
      <main className="mx-auto w-full max-w-2xl px-5 pb-24 pt-12 sm:px-8 sm:pt-20">
        <motion.h1 {...rise(0)} className="font-heading max-w-[18ch] text-[30px] leading-tight tracking-[-0.01em] sm:text-[34px]">
          {t.chooseTitle}
        </motion.h1>
        <motion.p {...rise(1)} className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink/70">
          {t.chooseLead}
        </motion.p>
        <PlanLeft className="mt-4" />

        <motion.button {...rise(2)} type="button" onClick={() => go()} className="group mt-10 flex w-full items-center gap-4 rounded-2xl bg-surface p-4 text-left shadow-card transition-[translate,box-shadow,scale] duration-200 hover:-translate-y-px hover:shadow-float active:scale-[0.99] sm:p-5">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-mist">
            <FileText className="size-5 text-ink/70" />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block ${head}`}>{t.fromMaster}</span>
            <span className="mt-0.5 block text-[13px] text-ink/70">{t.fromMasterHint}</span>
          </span>
          <CaretRight aria-hidden className="size-4 shrink-0 text-ink/40 transition-transform duration-200 group-hover:translate-x-0.5" />
        </motion.button>

        <motion.section {...rise(3)} aria-labelledby="saved-jobs" className="mt-10">
          <h2 id="saved-jobs" className={head}>
            {t.savedJobs}
          </h2>
          <div className="mt-3 overflow-hidden rounded-2xl bg-surface shadow-card">
            {!jobs ? (
              <div aria-hidden className="divide-y divide-ink/10">
                {[0, 1].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-4">
                    <div className="size-8 animate-pulse rounded-md bg-mist motion-reduce:animate-none" />
                    <div className="h-3 w-40 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  </div>
                ))}
              </div>
            ) : jobs.length ? (
              <ul className="divide-y divide-ink/10">
                {jobs.map((j) => (
                  <li key={j.id}>
                    <button type="button" onClick={() => go(j)} className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-ink/[0.025] active:bg-ink/[0.04]">
                      <Logo p={j} className="size-8" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{j.title}</span>
                        <span className="block truncate text-[13px] text-ink/70">{j.company}</span>
                      </span>
                      <CaretRight aria-hidden className="size-4 shrink-0 text-ink/40 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-[14px] text-ink/70">{t.noJobs}</p>
            )}
          </div>
        </motion.section>

        <motion.form {...rise(4)} onSubmit={submit} aria-labelledby="paste-job" className="mt-10">
          <h2 id="paste-job" className={head}>
            {t.paste}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-[13px] text-ink/70">
              {t.company}
              <input value={posting.company} onChange={(e) => setPosting({ ...posting, company: e.target.value })} maxLength={200} autoComplete="organization" className={`${field} h-11`} />
            </label>
            <label className="grid gap-1.5 text-[13px] text-ink/70">
              {t.jobTitle}
              <input value={posting.title} onChange={(e) => setPosting({ ...posting, title: e.target.value })} maxLength={200} className={`${field} h-11`} />
            </label>
            <label className="grid gap-1.5 text-[13px] text-ink/70 sm:col-span-2">
              {t.description}
              <textarea
                value={posting.description}
                onChange={(e) => setPosting({ ...posting, description: e.target.value })}
                rows={6}
                maxLength={20000}
                aria-describedby="paste-hint"
                className={`${field} resize-y py-3 leading-relaxed`}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="submit" disabled={!ready || saving} className={buttonClass({})}>
              {saving && <CircleNotch aria-hidden className="animate-spin motion-reduce:animate-none" />}
              {saving ? t.savingJob : t.tailor}
            </button>
            <p id="paste-hint" className="max-w-[44ch] text-[13px] leading-snug text-ink/70">
              {t.descriptionHint}
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-[14px] text-error-text">
              {error}
            </p>
          )}
        </motion.form>
      </main>
    </div>
  );
}

function Write({ jobId, template }: { jobId: string | null; template?: string }) {
  const router = useRouter();
  const jobs = useJobs();
  const me = useMe();
  const t = text[useLang()];
  const job = jobId ? jobs?.find((j) => j.id === jobId) : undefined;
  const [attempt, setAttempt] = useState(0);
  const [failure, setError] = useState<{ text: string; empty?: boolean; month?: boolean } | null>(null);
  const error = failure ?? (jobId && jobs && !job ? { text: t.gone } : null);
  const [step, setStep] = useState(0);
  const list = jobId ? t.tailorSteps : t.steps;

  useEffect(() => {
    if ((jobId && !job) || !me) return;
    const key = `${jobId ?? ""}:${template ?? ""}:${attempt}`;
    if (!asked.has(key)) asked.set(key, createResume({ title: job ? `${job.company}, ${job.title}`.slice(0, 200) : t.untitled, template: template ?? me.preferences?.template ?? "classic", ...(job ? { job_posting_id: job.id } : {}) }));
    let gone = false;
    asked
      .get(key)!
      .then((r) => {
        if (gone) return;
        justTailored.add(r.public_id);
        router.replace(`/resumes/${r.public_id}`);
      })
      .catch((e) => {
        asked.delete(key); // coming back later asks again, instead of repeating this failure
        if (!gone) setError(e instanceof ApiError && e.detail === "no_experiences" ? { text: t.noExperience, empty: true } : { text: say(e), month: e instanceof ApiError && e.detail === "plan_limit" });
      });
    return () => {
      gone = true;
    };
  }, [jobId, job, me, template, attempt, router, t]);

  useEffect(() => {
    if (error || step >= list.length - 1) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, error, list.length]);

  // the last entry was deleted since this tab read them
  if (failure?.empty) return <Empty />;
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Bar back={jobId ? "/jobs" : "/resumes"}>
        {job && <Logo p={job} className="size-7" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium">{job ? job.company : t.newResume}</p>
          {job && <p className="truncate text-[13px] text-ink/70">{job.title}</p>}
        </div>
      </Bar>
      {error ? (
        <Stopped title={t.failed} body={`${error.text} ${t.nothingSaved}`}>
          {error.month ? (
            <Link href="/pricing" className={buttonClass({})}>
              {t.plans}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(0);
                setAttempt((a) => a + 1);
              }}
              className={buttonClass({})}
            >
              {t.retry}
            </button>
          )}
        </Stopped>
      ) : (
        <Steps title={job ? t.tailoring(job.company) : t.writing} list={list} step={step} logo={job} t={t} />
      )}
    </div>
  );
}

// the steps Rayume works through, ticked off in turn (the current one waits for the API), beside the page being
// written: its bones uncover from the top as the steps go by
function Steps({ title, list, step, logo, t }: { title: string; list: string[]; step: number; logo?: Posting; t: Text }) {
  const still = useStill();
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-20">
      <div>
        {logo && <Logo p={logo} className="mb-6 size-12" />}
        <motion.h1
          initial={{ opacity: 0, y: still ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: still ? 0 : 0.7, ease }}
          className="font-heading max-w-[18ch] text-[30px] leading-tight tracking-[-0.01em] sm:text-[34px]"
        >
          {title}
        </motion.h1>
        <ol className="mt-9 grid gap-4">
          {list.map((s, i) => (
            <motion.li
              key={s}
              initial={{ opacity: 0, y: still ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: still ? 0 : 0.5, delay: still ? 0 : 0.2 + i * 0.07, ease }}
              className={`flex items-center gap-3.5 text-[15px] transition-colors duration-300 motion-reduce:transition-none ${i <= step ? "text-ink" : "text-ink/65"}`}
            >
              <span
                aria-hidden
                className={`grid size-6 shrink-0 place-items-center rounded-full transition duration-300 motion-reduce:transition-none ${i < step ? "bg-accent-deep text-white" : i === step ? "ring-[1.5px] ring-accent-deep ring-inset" : "ring-1 ring-ink/15 ring-inset"}`}
              >
                {i < step ? <Check className="size-3.5 animate-in zoom-in-50 duration-200" weight="bold" /> : i === step ? <CircleNotch className="size-3.5 animate-spin text-accent motion-reduce:animate-none" /> : null}
              </span>
              {s}
              {i < step && <span className="sr-only">{t.done}</span>}
            </motion.li>
          ))}
        </ol>
        <p role="status" className="sr-only">
          {list[step]}…
        </p>
      </div>
      <motion.div
        aria-hidden
        initial={{ opacity: 0, y: still ? 0 : 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: still ? 0 : 0.9, ease }}
        className="relative max-lg:hidden"
      >
        <div className="aspect-[8.5/11] w-full rounded-[3px] bg-surface shadow-float" />
        <motion.div
          className="absolute inset-0"
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: `inset(0 0 ${Math.max(0, 100 - ((step + 1) / list.length) * 100)}% 0)` }}
          transition={{ duration: still ? 0 : 1.4, ease }}
        >
          <SheetBones className="shadow-none" />
        </motion.div>
      </motion.div>
    </main>
  );
}
