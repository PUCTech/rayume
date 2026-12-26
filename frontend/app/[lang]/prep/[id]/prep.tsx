"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, say, type InterviewPrep, type PrepLine } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { ArrowClockwise, ChatsCircle } from "@/components/icons";
import type { Posting } from "../../app/data";
import { EventLink, kindName } from "../../calendar/parts";
import { dayOf } from "../../calendar/days";
import { JobDetails, JobResume } from "../../jobs/jobs";
import { fromToday } from "../../jobs/sent";
import { useLang } from "../../lang";
import { PageHeader, primary, secondary, useTailor } from "../../resumes/shared";
import { loadJob, prepareJob, useCalendar, useJobs, useJobsError, useResumes } from "../../resumes/store";
import { PrepBones, PrepSkeleton } from "../../skeletons";
import { toast } from "../../toast";

const text = copy({
  en: {
    title: (company: string) => `Interview at ${company}`,
    start: "Know what they'll ask, and what you'll say",
    startBody: "Rayume reads the job and the resume you sent, then lists the likely questions with the lines of yours that answer each one, and what to say about the requirements you don't have.",
    make: "Prepare me",
    making: "Reading the job and your experience. It can take a minute.",
    again: "Write it again",
    made: "Written again",
    questions: "They may ask",
    nothing: "Nothing on your resume answers this yet. If you haven't done it, say so plainly.",
    unsent: "Not on the resume you sent",
    gaps: "What you don't have yet",
    gap: "Say so plainly, and how you'd learn it.",
    near: "Say so plainly, then bring up the closest thing you've done:",
    ask: "Ask them",
    job: "The job",
    changed: "You recorded a different resume since this was written. Write it again to match.",
    noExperience: "Your answers come from what you've done, and there's nothing here yet. Bring your CV, or tell Rayume in a few taps.",
    addExperience: "Add your experience",
    missing: "This job isn't here.",
    back: "Back to your jobs",
  },
  "pt-BR": {
    title: (company: string) => `Entrevista: ${company}`,
    start: "Saiba o que vão perguntar e o que responder",
    startBody: "O Rayume lê a vaga e o currículo que você enviou e lista as perguntas prováveis, com as suas linhas que respondem cada uma e o que dizer sobre os requisitos que você não tem.",
    make: "Me prepare",
    making: "Lendo a vaga e a sua experiência. Pode levar um minuto.",
    again: "Escrever de novo",
    made: "Escrito de novo",
    questions: "Podem perguntar",
    nothing: "Nada no seu currículo responde isso ainda. Se você nunca fez, diga com clareza.",
    unsent: "Fora do currículo que você enviou",
    gaps: "O que você ainda não tem",
    gap: "Diga isso com clareza, e como você aprenderia.",
    near: "Diga isso com clareza e conte o mais próximo que você já fez:",
    ask: "Pergunte a eles",
    job: "A vaga",
    changed: "Você registrou outro currículo depois que isto foi escrito. Escreva de novo para combinar.",
    noExperience: "Suas respostas saem do que você já fez, e ainda não tem nada aqui. Traga seu CV ou conte em poucos toques.",
    addExperience: "Adicionar sua experiência",
    missing: "Esta vaga não está aqui.",
    back: "Voltar para suas vagas",
  },
});

const heading = "font-heading text-[24px] leading-tight tracking-[-0.01em]";
const enter = "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both motion-reduce:animate-none";

export function Prep() {
  const { id } = useParams<{ id: string }>();
  const t = text[useLang()];
  const jobs = useJobs();
  const failed = useJobsError();
  const j = jobs?.find((x) => x.id === id);
  // the list leaves the sheet out: it's here once the description is
  const whole = !!j?.description;
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    if (j && !whole) loadJob(id).catch(setError);
  }, [id, j, whole]);
  const wrong = failed ?? error;
  if (wrong || (jobs && !j))
    return (
      <div className="mx-auto max-w-6xl px-5 pt-12 sm:px-8">
        <h1 className="font-heading text-[30px] leading-tight tracking-[-0.015em]">{wrong ? say(wrong) : t.missing}</h1>
        <Link href="/jobs" className={`${secondary} mt-6`}>
          {t.back}
        </Link>
      </div>
    );
  return j && whole ? <Page j={j} /> : <PrepSkeleton />;
}

function Page({ j }: { j: Posting }) {
  const lang = useLang();
  const t = text[lang];
  const list = useResumes() ?? [];
  const tailor = useTailor();
  const next = (useCalendar().data?.events ?? []).find((e) => e.job_posting_id === j.id && e.kind === "interview" && dayOf(e) >= fromToday());
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);
  const make = async () => {
    const again = !!j.prep;
    setBusy(true);
    try {
      await prepareJob(j.id);
      if (again) toast(t.made);
    } catch (e) {
      if (e instanceof ApiError && e.detail === "no_experiences") setEmpty(true);
      else toast(say(e), { tone: "error" });
    }
    setBusy(false);
  };
  const p = j.prep;
  const other = p && (p.resume?.public_id !== j.sent?.id || p.resume?.version !== j.sent?.version);
  return (
    <>
      <PageHeader title={t.title(j.company)}>
        {p && (
          <button type="button" onClick={make} disabled={busy} className={secondary}>
            <ArrowClockwise aria-hidden className={`size-4 ${busy ? "animate-spin motion-reduce:animate-none" : ""}`} />
            {t.again}
          </button>
        )}
      </PageHeader>
      <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <p className="mt-1 break-words text-[15px] text-ink/70">{j.title}</p>
        {next && (
          <div className="-mx-2 mt-3 max-w-md">
            <EventLink e={next} label={kindName(next.kind, lang)} />
          </div>
        )}
        <div className="mt-8 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <p role="status" className={busy ? "mb-6 text-[15px] text-ink/70" : "sr-only"}>
              {busy ? t.making : ""}
            </p>
            {busy ? (
              <PrepBones />
            ) : p ? (
              <>
                {other && <p className="mb-8 rounded-2xl bg-tint px-4 py-3 text-[14px]">{t.changed}</p>}
                <Sheet p={p} />
              </>
            ) : (
              <section className={`rounded-2xl bg-paper p-6 sm:p-8 ${enter}`}>
                <ChatsCircle aria-hidden className="size-7 text-accent-text" />
                <h2 className={`${heading} mt-4 max-w-[24ch]`}>{t.start}</h2>
                <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-ink/70">{empty ? t.noExperience : t.startBody}</p>
                {empty ? (
                  <Link href="/onboarding" className={`${primary} mt-6`}>
                    {t.addExperience}
                  </Link>
                ) : (
                  <button type="button" onClick={make} className={`${primary} mt-6`}>
                    {t.make}
                  </button>
                )}
              </section>
            )}
          </div>
          <aside className="min-w-0 lg:row-span-2">
            <div className="rounded-2xl bg-paper p-5 lg:sticky lg:top-6">
              <JobResume j={j} list={list} onTailor={() => tailor(j)} />
            </div>
          </aside>
          <section className="min-w-0 border-t border-ink/10 pt-8">
            <h2 className={`${heading} mb-5`}>{t.job}</h2>
            <JobDetails j={j} notesFirst />
          </section>
        </div>
      </div>
    </>
  );
}

function Sheet({ p }: { p: InterviewPrep }) {
  const t = text[useLang()];
  return (
    // it's written in the interview's language, which may not be the page's
    <div className="grid gap-12">
      <section className={enter}>
        <h2 className={heading}>{t.questions}</h2>
        <ol className="mt-2 divide-y divide-ink/10">
          {p.questions.map((q, i) => (
            <li key={i} className="py-6">
              <h3 lang={p.language} className="max-w-[52ch] text-[17px] font-medium leading-snug">
                {q.question}
              </h3>
              {q.lines.length > 0 ? (
                <ul lang={p.language} className="mt-3 grid gap-3">
                  {q.lines.map((l, k) => (
                    <li key={k}>
                      <Quote l={l} unsent={!!p.resume && !l.sent} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[14px] text-warning-text">{t.nothing}</p>
              )}
              {q.tip && (
                <p lang={p.language} className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-ink/75">
                  {q.tip}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
      {p.gaps.length > 0 && (
        <section className={`${enter} delay-100`}>
          <h2 className={heading}>{t.gaps}</h2>
          <dl className="mt-4 grid gap-5">
            {p.gaps.map((g) => (
              <div key={g.requirement}>
                <dt lang={p.language} className="break-words text-[15px] font-medium">
                  {g.requirement}
                </dt>
                <dd className="mt-1 max-w-[60ch] text-[15px] leading-relaxed text-ink/75">{g.line ? t.near : t.gap}</dd>
                {g.line && (
                  <dd lang={p.language} className="mt-2">
                    <Quote l={g.line} unsent={!!p.resume && !g.line.sent} />
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </section>
      )}
      {p.ask.length > 0 && (
        <section className={`${enter} delay-200`}>
          <h2 className={heading}>{t.ask}</h2>
          <ul lang={p.language} className="mt-4 grid list-disc gap-2.5 pl-5 text-[15px] leading-relaxed marker:text-ink/40">
            {p.ask.map((a) => (
              <li key={a} className="max-w-[60ch]">
                {a}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// one of your own lines, word for word, and where it's from
function Quote({ l, unsent }: { l: PrepLine; unsent: boolean }) {
  const lang = useLang();
  return (
    <div className="rounded-xl bg-ink/[0.04] px-4 py-3">
      <p className="break-words text-[15px] leading-relaxed">{l.text}</p>
      <p className="mt-1 break-words text-[13px] text-ink/70">{[l.title, l.organization].filter(Boolean).join(", ")}</p>
      {unsent && (
        <p lang={lang} className="mt-0.5 text-[13px] text-warning-text">
          {text[lang].unsent}
        </p>
      )}
    </div>
  );
}
