"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { CheckCircle, Plus, Rows, Sparkle, SquaresFour, X, WarningCircle } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { usePath } from "@/lib/path";
import type { Posting } from "../app/data";
import { master, type Saved } from "../resumes/data";
import { say } from "@/lib/api";
import { deleteJob, loadJob, prefetchResume, saveJob, updateJob, useJobs, useJobsError, useResumes } from "../resumes/store";
import { Logo, More, PageHeader, day, item, localDay, menuPanel, primary, secondary, useMenu, useTailor } from "../resumes/shared";
import { RowsSkeleton } from "../skeletons";
import { FieldError } from "../(auth)/form";
import { sheetSizes } from "../precache";
import { templates } from "../templates/data";
import { Activity } from "./charts";
import { JobDialog, safeUrl, type JobFields } from "./dialog";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    lanes: { todo: "To tailor", ready: "Ready to send", applied: "Applied" },
    layouts: { board: "Board", list: "List" },
    empty: { todo: "Saved jobs without a resume wait here.", ready: "Jobs with a tailored resume wait here to be sent.", applied: "Mark a job as applied and it moves here." },
    removeAsk: (what: string) => `Remove "${what}"? Resumes tailored to it stay.`,
    saveJob: "Save a job",
    appliedOn: "Applied ",
    savedOn: "Saved ",
    asksFor: "Asks for",
    fit: (n: number) => `${n}% fit`,
    fitTitle: "How you fit",
    fitNote: "From your Master Resume against this posting.",
    fitChecks: { stack: ["You've used most of its tools", "Some of its tools are new to you"], level: ["Your experience matches its level", "It asks for more experience"], education: ["You meet its education ask", "It asks for different education"] },
    markApplied: "Mark as applied",
    more: (what: string) => `More for ${what}`,
    openPosting: "Open posting",
    changeDetails: "Change details",
    moveBack: "Move back to saved",
    edit: "Edit",
    remove: "Remove",
    title: "Jobs",
    search: "Search jobs",
    none: "Save the jobs you're going for, tailor a resume to each, and keep track of which one went where.",
    noMatch: "No jobs match",
    tailorFor: (company: string) => `Tailor a resume for ${company}`,
    markCompany: (company: string) => `Mark ${company} as applied`,
    applied: "Applied",
    noMatchHere: "No matches here",
    dismiss: "Dismiss",
    marked: "Marked as applied",
    undo: "Undo",
    sent: "Sent",
    tailored: "Tailored",
    deleted: "Resume deleted",
    notRecorded: "No resume recorded",
    tailor: "Tailor a resume",
    upToToday: "Pick a day up to today.",
    fromSaved: (when: string) => `Pick a day from ${when}, when you saved it.`,
    when: "When did you apply",
    which: "Which resume did you send",
    noneOfThese: "None of these",
    saveDetails: "Save details",
    saved: "Saved",
    close: "Close",
    resumeSent: "Resume sent",
    tailoredResume: "Tailored resume",
    openIn: (title: string) => `Open ${title} in the editor`,
    sentDeleted: "The resume you sent was deleted",
    noResume: "No resume for this job yet",
    requirements: "Requirements",
    description: "Description",
    loading: "Loading…",
    notes: "Your notes",
    saving: "Saving…",
    savedNote: "Saved",
    retry: "Couldn't save. Keep typing to retry.",
    notesPlaceholder: "Who you talked to, the interview day, what to follow up on",
    view: "View",
    emptyTitle: "Every job you want, and where it stands",
  },
  "pt-BR": {
    lanes: { todo: "Para adaptar", ready: "Pronto para enviar", applied: "Candidatura enviada" },
    layouts: { board: "Quadro", list: "Lista" },
    empty: { todo: "As vagas salvas sem currículo esperam aqui.", ready: "As vagas com um currículo adaptado esperam aqui para serem enviadas.", applied: "Registre a candidatura de uma vaga e ela vem para cá." },
    removeAsk: (what: string) => `Remover "${what}"? Os currículos adaptados a ela continuam.`,
    saveJob: "Salvar uma vaga",
    appliedOn: "Candidatura em ",
    savedOn: "Salva em ",
    asksFor: "Pede",
    fit: (n: number) => `${n}% de match`,
    fitTitle: "Seu match",
    fitNote: "Do seu Currículo Mestre comparado a esta vaga.",
    fitChecks: { stack: ["Você já usou a maioria das ferramentas", "Algumas ferramentas são novas para você"], level: ["Sua experiência bate com o nível", "A vaga pede mais experiência"], education: ["Você atende à formação pedida", "A vaga pede outra formação"] },
    markApplied: "Registrar candidatura",
    more: (what: string) => `Mais opções para ${what}`,
    openPosting: "Abrir a vaga",
    changeDetails: "Mudar detalhes",
    moveBack: "Voltar para salvas",
    edit: "Editar",
    remove: "Remover",
    title: "Vagas",
    search: "Buscar vagas",
    none: "Salve as vagas que você quer, adapte um currículo para cada uma e acompanhe qual foi para onde.",
    noMatch: "Nenhuma vaga encontrada para",
    tailorFor: (company: string) => `Adaptar um currículo: ${company}`,
    markCompany: (company: string) => `Registrar candidatura: ${company}`,
    applied: "Candidatura enviada",
    noMatchHere: "Nada encontrado aqui",
    dismiss: "Fechar",
    marked: "Candidatura registrada",
    undo: "Desfazer",
    sent: "Enviado",
    tailored: "Adaptado",
    deleted: "Currículo apagado",
    notRecorded: "Nenhum currículo registrado",
    tailor: "Adaptar um currículo",
    upToToday: "Escolha um dia até hoje.",
    fromSaved: (when: string) => `Escolha um dia a partir de ${when}, quando você salvou a vaga.`,
    when: "Quando você se candidatou",
    which: "Qual currículo você enviou",
    noneOfThese: "Nenhum destes",
    saveDetails: "Salvar detalhes",
    saved: "Salva em",
    close: "Fechar",
    resumeSent: "Currículo enviado",
    tailoredResume: "Currículo adaptado",
    openIn: (title: string) => `Abrir ${title} no editor`,
    sentDeleted: "O currículo que você enviou foi apagado",
    noResume: "Nenhum currículo para esta vaga ainda",
    requirements: "Requisitos",
    description: "Descrição",
    loading: "Carregando…",
    notes: "Suas anotações",
    saving: "Salvando…",
    savedNote: "Salvo",
    retry: "Não deu para salvar. Continue digitando para tentar de novo.",
    notesPlaceholder: "Com quem você falou, o dia da entrevista, o que acompanhar",
    view: "Visualização",
    emptyTitle: "Cada vaga que você quer, e em que pé está",
  },
});

// a day as YYYY-MM-DD in the person's own time zone, n days from today
const fromToday = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};
// the hunt's three stages, left to right: a job moves along as you tailor a resume to it and then send it
const lanes = ["todo", "ready", "applied"] as const;
type Lane = (typeof lanes)[number];
// each stage's pill: words always, the colour only backs them up (ink to start, accent while ready, success once sent)
const stage: Record<Lane, string> = {
  todo: "bg-ink/[0.06] text-ink/80",
  ready: "bg-accent/10 text-accent-text",
  applied: "bg-success/[0.12] text-success-text",
};
// the lane's dot, beside its name (the name says it; the dot only backs it up)
const dot: Record<Lane, string> = { todo: "bg-ink/35", ready: "bg-accent-deep", applied: "bg-success" };
const layouts = ["board", "list"] as const;
type Layout = (typeof layouts)[number];
const templateName = (slug: string) => templates.find((t) => t.file === slug)?.name ?? slug;
// most recently edited first, the master last: a tailored resume is the likelier one to have been sent
const byEdited = (a: Saved, b: Saved) => Number(a.id === master.id) - Number(b.id === master.id) || b.updated.localeCompare(a.updated);

// The candidate's own list of jobs: the ones they saved, the ones they applied to, the resume attached to each
// and when. It never lists a job they didn't put here, opens a link, scores a resume or applies for them.
// The last three months on top (charts.tsx), then the jobs in three lanes by where they are in the hunt: to
// tailor (saved, no resume), ready to send (a tailored resume), applied. Each card carries its lane's next
// step. Lanes sit side by side from lg; on a phone they stack in the same order. A job's title opens it in a
// dialog to read (?job=<id>, so it can be linked and Back closes it); its hit area covers the card, under the
// card's own controls.
// A resume is attached to a job when it was tailored to it (Saved.job); an applied job shows the one that was
// sent, recorded when it was marked, which may since have been deleted.
// Every change goes to /job-postings; saving a job waits for Rayume to read its requirements (AI keywords).
export function Jobs() {
  const loaded = useJobs();
  const failed = useJobsError();
  const t = text[useLang()];
  const jobs = loaded ?? [];
  // the resumes a job can be sent with: the master isn't one the API keeps
  const all = useResumes() ?? [];
  const list = all;
  const sendable = all.filter((r) => r.id !== master.id);
  const [note, setNote] = useState("");
  const oops = (e: unknown) => setNote(say(e));
  const tailor = useTailor();
  const router = useRouter();
  const path = usePath();
  const params = useSearchParams();
  const jobId = params.get("job");
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useMenu();
  // the save dialog: open, and the job it edits (none for a new one); n remounts it with fresh fields
  // ?save=1 (the command menu's and the home's "Save a job") starts with it open
  const [dialog, setDialog] = useState<{ open: boolean; job?: Posting; n: number }>(() => ({ open: params.get("save") === "1", n: 0 }));
  const back = useRef<HTMLElement | null>(null);
  const [undo, setUndo] = useState<Posting | null>(null);
  // board or list, remembered on this device only (a convenience: storage may be off)
  // read at once: this list only renders in the browser (it reads the URL, so the server leaves it to the client)
  const [layout, setLayoutState] = useState<Layout>(() => {
    try {
      return localStorage.getItem("rayume:jobs-layout") === "list" ? "list" : "board";
    } catch {
      return "board";
    }
  });
  const setLayout = (v: Layout) => {
    setLayoutState(v);
    try {
      localStorage.setItem("rayume:jobs-layout", v);
    } catch {}
  };

  // the undo line goes after a few seconds
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  // the URL with a job open over it, or without
  const href = (job?: string) => (job ? `${path}?${new URLSearchParams({ job })}` : path);
  // a job that isn't here (removed, or a bad link) opens nothing and leaves the URL; one that is gets its
  // description, which the list leaves out
  useEffect(() => {
    if (!jobId || !loaded) return;
    const j = loaded.find((x) => x.id === jobId);
    if (!j) router.replace(path, { scroll: false });
    else if (!j.description) loadJob(jobId).catch(oops);
  }, [jobId, loaded, path, router]);
  const detail = jobId ? jobs.find((j) => j.id === jobId) : undefined;
  // the job stays in the dialog while it closes
  const [last, setLast] = useState(detail);
  if (detail && detail !== last) setLast(detail);
  // opened here: closing goes Back, so the history has no extra entry; opened from a link: closing drops ?job
  const pushed = useRef(false);
  const view = (j: Posting) => {
    pushed.current = true;
    router.push(href(j.id), { scroll: false });
  };
  const unview = () => {
    if (pushed.current) router.back();
    else router.replace(href(), { scroll: false });
    pushed.current = false;
  };

  const q = query.trim().toLowerCase();
  const laneOf = (j: Posting): Lane => (j.applied ? "applied" : tailored(list, j).length ? "ready" : "todo");
  const shown = jobs
    .filter((j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q))
    // newest first: applied by the day sent, the others by the day saved
    .sort((a, b) => (b.applied ?? "").localeCompare(a.applied ?? "") || b.saved.localeCompare(a.saved));

  const open = (job: Posting | undefined, from: Element | null) => {
    // focus goes back to what opened it: the ••• button of a row's menu, Save a job, or the job's title
    back.current = (from?.closest("[data-menu]")?.querySelector("button") ?? from) as HTMLElement | null;
    setMenu(null);
    setDialog((d) => ({ open: true, job, n: d.n + 1 }));
  };
  // the dialog read ?save=1 when it started; drop it from the URL so a reload doesn't open it again
  const saveAsked = params.get("save") === "1";
  useEffect(() => {
    if (saveAsked) router.replace(path, { scroll: false });
  }, [saveAsked, path, router]);
  // the dialog stays open until the API has it (a new job waits for its keywords); a failure says so in it
  const store = async (v: JobFields) => {
    const job = dialog.job;
    if (job) await updateJob(job.id, { ...v, ...(v.description === job.description ? { description: undefined } : {}) });
    else await saveJob(v);
    setDialog((d) => ({ ...d, open: false }));
  };
  // the day applied and the resume sent ("" for none); undo puts back what the job said before
  const applied = (day: string | null, sent?: string) => ({ applied_on: day, ...(day ? { sent_resume: sent ? { public_id: sent } : null } : {}) });
  const apply = (j: Posting, day: string, sent: string) => {
    setMenu(null);
    updateJob(j.id, applied(day, sent))
      .then(() => !j.applied && setUndo(j))
      .catch(oops);
  };
  // Mark as applied is one click: today, with the resume tailored to it (the likeliest one sent), or none.
  // Undo covers a slip; Change details on an applied job corrects the day or the resume.
  const send = (j: Posting) => apply(j, fromToday(), tailored(list, j)[0]?.id ?? "");
  const unapply = (j: Posting) => {
    setMenu(null);
    updateJob(j.id, { applied_on: null }).catch(oops);
  };
  // Dragging a card to another lane does that lane's step: Applied marks it applied, Ready to send starts
  // tailoring a resume (the editor opens), and out of Applied moves it back to saved. A tailored job can't go
  // back to To tailor (its resume stays). The buttons and menus do the same, for keyboards and touch.
  const [drag, setDrag] = useState<{ j: Posting; from: Lane } | null>(null);
  const [over, setOver] = useState<Lane | null>(null);
  const accepts = (to: Lane) => !!drag && drag.from !== to && !(drag.from === "ready" && to === "todo") && !(drag.from === "applied" && to === "ready" && !tailored(list, drag.j).length);
  const drop = (to: Lane) => {
    if (!drag || !accepts(to)) return;
    if (to === "applied") send(drag.j);
    else if (drag.from === "applied") unapply(drag.j);
    else tailor(drag.j);
  };

  const remove = (j: Posting) => {
    setMenu(null);
    if (!confirm(t.removeAsk(`${j.company}, ${j.title}`))) return;
    deleteJob(j.id).catch(oops);
  };
  const saveButton = (label: string) => (
    <button type="button" onClick={(e) => open(undefined, e.currentTarget)} className={primary}>
      <Plus aria-hidden weight="bold" className="size-4" />
      <span className={label === "bar" ? "max-sm:sr-only" : ""}>{t.saveJob}</span>
    </button>
  );

  // A job's card: who and what, when, what it asks for, and the lane's next step at its foot (tailor a resume,
  // mark it as applied with the resume to send, or the resume that went), with its menu beside it.
  const card = (j: Posting, lane: Lane) => {
    const mine = tailored(list, j);
    const sent = list.find((r) => r.id === j.sent);
    const url = safeUrl(j.url);
    return (
      <li
        key={j.id}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", j.id);
          setMenu(null);
          setDrag({ j, from: lane });
        }}
        onDragEnd={() => (setDrag(null), setOver(null))}
        // a card with its menu or popover open sits over the cards below it
        className={`relative min-w-0 cursor-grab rounded-xl bg-surface p-4 shadow-card duration-300 ease-out hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_12%,transparent),0_8px_20px_-10px_rgb(22_27_34/0.25)] active:cursor-grabbing motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0 [transition-property:box-shadow,opacity,translate,scale] ${drag?.j.id === j.id ? "scale-[0.98] opacity-40" : ""} ${menu?.split(":").pop() === j.id ? "z-20" : ""}`}
      >
        <div className="flex min-w-0 items-start gap-3">
          <Logo p={j} className="size-9" />
          <div className="min-w-0 flex-1">
            {/* the card's link to the job: its ::after covers the card, under the card's controls */}
            <button
              id={`job-${j.id}`}
              type="button"
              onClick={() => view(j)}
              title={j.title}
              className="block max-w-full truncate text-left text-[15px] font-medium after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
            >
              {j.title}
            </button>
            <p className="truncate text-[13px] text-ink/65" title={j.company}>
              {j.company}
            </p>
          </div>
          <p className="shrink-0 pt-0.5 text-[12px] tabular-nums text-ink/70">
            {j.applied ? (
              <>
                <span className="sr-only">{t.appliedOn}</span>
                <time dateTime={j.applied}>{day(j.applied)}</time>
              </>
            ) : (
              <>
                <span className="sr-only">{t.savedOn}</span>
                <time dateTime={j.saved}>{day(j.saved)}</time>
              </>
            )}
          </p>
        </div>

        {j.fit && <p className="mt-3 text-[12px] font-medium tabular-nums text-accent-text">{t.fit(j.fit.score)}</p>}
        {j.keywords.length > 0 && (
          <ul aria-label={t.asksFor} className="mt-3 flex flex-wrap gap-1.5">
            {j.keywords.slice(0, 3).map((k) => (
              <li key={k} className="rounded-md bg-ink/[0.05] px-2 py-0.5 text-[12px] text-ink/80">
                {k}
              </li>
            ))}
          </ul>
        )}

        <div className="relative z-10 mt-3 flex items-center gap-2 border-t border-ink/10 pt-3">
          <div className="min-w-0 flex-1">
            <ResumeNote j={j} list={list} onTailor={() => tailor(j)} />
          </div>
          {lane === "ready" && (
            <button type="button" onClick={() => send(j)} className="h-8 shrink-0 whitespace-nowrap rounded-full bg-ink px-3.5 text-[13px] font-medium text-on-ink transition duration-200 hover:bg-ink/85 active:scale-[0.98] pointer-coarse:h-11">
              {t.markApplied}
            </button>
          )}
          <div data-menu className="relative">
            <More label={t.more(`${j.company}, ${j.title}`)} open={menu === j.id} onClick={() => setMenu(menu === j.id ? null : j.id)} />
            {menu === j.id && (
              <div className={menuPanel}>
                {url && (
                  <a href={url} target="_blank" rel="noreferrer noopener" onClick={() => setMenu(null)} className={item}>
                    {t.openPosting}
                  </a>
                )}
                {j.applied ? (
                  <>
                    <button type="button" onClick={() => setMenu(`details:${j.id}`)} className={item}>
                      {t.changeDetails}
                    </button>
                    <button type="button" onClick={() => unapply(j)} className={item}>
                      {t.moveBack}
                    </button>
                  </>
                ) : (
                  <>
                    {/* applied without tailoring here first: still possible, from the menu */}
                    {lane === "todo" && (
                      <button type="button" onClick={() => send(j)} className={item}>
                        {t.markApplied}
                      </button>
                    )}
                    <button type="button" onClick={(e) => open(j, e.currentTarget)} className={item}>
                      {t.edit}
                    </button>
                  </>
                )}
                <button type="button" onClick={() => remove(j)} className={`${item} text-error-text hover:text-error-text`}>
                  {t.remove}
                </button>
              </div>
            )}
            {menu === `details:${j.id}` && <Apply j={j} list={sendable} preset={sent?.id ?? (mine[0] ?? sendable[0])?.id ?? ""} onDone={(d, r) => apply(j, d, r)} />}
          </div>
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader title={t.title} label={t.search} query={query} onQuery={setQuery}>
        {saveButton("bar")}
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8">
        {jobs.length > 0 && <Activity jobs={jobs} list={list} />}

        {!loaded ? (
          failed ? (
            <p role="alert" className="flex items-start gap-2 text-[14px] text-error-text">
              <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
              {say(failed)}
            </p>
          ) : (
            <RowsSkeleton />
          )
        ) : jobs.length === 0 ? (
          <EmptyJobs>{saveButton("empty")}</EmptyJobs>
        ) : q && !shown.length ? (
          <p className="mt-8 text-[14px] text-ink/70">
            {t.noMatch} <q>{query.trim()}</q>
          </p>
        ) : layout === "list" ? (
          <>
            <LayoutToggle layout={layout} onChange={setLayout} />
            <ul className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl bg-surface shadow-card">
              {[...shown]
                .sort((a, b) => lanes.indexOf(laneOf(a)) - lanes.indexOf(laneOf(b)) || b.saved.localeCompare(a.saved))
                .map((j, i) => {
                  const lane = laneOf(j);
                  return (
                    <li
                      key={j.id}
                      style={{ transitionDelay: `${Math.min(i, 10) * 30}ms` }}
                      className="relative flex items-center gap-3 px-4 py-3 transition duration-300 ease-out hover:bg-ink/[0.02] motion-reduce:transition-none starting:translate-y-1 starting:opacity-0"
                    >
                      <Logo p={j} className="size-9" />
                      <div className="min-w-0 flex-1">
                        <button
                          id={`job-${j.id}`}
                          type="button"
                          onClick={() => view(j)}
                          className="block max-w-full truncate text-left text-[15px] font-medium after:absolute after:inset-0 after:content-['']"
                        >
                          {j.title}
                        </button>
                        <p className="truncate text-[13px] text-ink/65">
                          {j.company}
                          <span className="sm:hidden"> · {t.lanes[lane]}</span>
                        </p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium max-sm:hidden ${stage[lane]}`}>
                        <span aria-hidden className={`size-1.5 rounded-full ${dot[lane]}`} />
                        {t.lanes[lane]}
                      </span>
                      <time dateTime={j.applied ?? j.saved} className="w-14 shrink-0 text-right text-[12px] tabular-nums text-ink/70 max-md:hidden">
                        {day(j.applied ?? j.saved)}
                      </time>
                      <div className="relative z-10 shrink-0">
                        {lane === "todo" ? (
                          <button type="button" onClick={() => tailor(j)} aria-label={t.tailorFor(j.company)} className="grid size-9 place-items-center rounded-full text-accent-text transition hover:bg-accent/10 pointer-coarse:size-11">
                            <Sparkle aria-hidden weight="fill" className="size-4" />
                          </button>
                        ) : lane === "ready" ? (
                          <button type="button" onClick={() => send(j)} aria-label={t.markCompany(j.company)} className="grid size-9 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 pointer-coarse:size-11">
                            <CheckCircle aria-hidden className="size-5" />
                          </button>
                        ) : (
                          <CheckCircle aria-label={t.applied} weight="fill" className="m-2 size-5 text-success" />
                        )}
                      </div>
                    </li>
                  );
                })}
            </ul>
          </>
        ) : (
          <>
          <LayoutToggle layout={layout} onChange={setLayout} />
          {/* empty lanes shrink to their note from lg, so the full ones take the width and their cards wrap */}
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-4">
            {lanes.map((lane) => {
              const here = shown.filter((j) => laneOf(j) === lane);
              return (
                <section
                  key={lane}
                  aria-labelledby={`lane-${lane}`}
                  onDragOver={(e) => {
                    if (!accepts(lane)) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setOver(lane);
                  }}
                  onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver((o) => (o === lane ? null : o))}
                  onDrop={(e) => {
                    e.preventDefault();
                    drop(lane);
                    setOver(null);
                  }}
                  // while a card is held, the lanes it can go to light up, the one under it most
                  className={`min-w-0 rounded-2xl p-2 transition duration-200 ease-out ${here.length ? "lg:flex-1" : "lg:w-56 lg:shrink-0"} ${over === lane ? "bg-accent/[0.08] ring-2 ring-accent/40" : drag && accepts(lane) ? "bg-accent/[0.04] ring-2 ring-dashed ring-accent/20" : "bg-ink/[0.035]"}`}
                >
                  {/* the lane's name with its dot and count; the dot backs up the name, never replaces it */}
                  <h2 id={`lane-${lane}`} className="flex items-center gap-2 px-2 pb-2.5 pt-1.5 text-[14px] font-medium">
                    <span aria-hidden className={`size-2 rounded-full ${dot[lane]}`} />
                    {t.lanes[lane]}
                    <span className="text-[13px] font-normal tabular-nums text-ink/70">{here.length}</span>
                  </h2>
                  {here.length ? (
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-2">
                      {here.map((j) => card(j, lane))}
                    </ul>
                  ) : (
                    <p className="rounded-xl border border-dashed border-ink/15 px-4 py-5 text-[13px] leading-snug text-ink/70">{q ? t.noMatchHere : t.empty[lane]}</p>
                  )}
                </section>
              );
            })}
          </div>
          </>
        )}
      </div>

      {last && (
        <JobView
          open={!!detail}
          j={last}
          list={list}
          sendable={sendable}
          onClose={unview}
          onTailor={() => tailor(last)}
          onApply={(d, r) => apply(last, d, r)}
          onUnapply={() => unapply(last)}
          onEdit={() => {
            unview();
            open(last, document.getElementById(`job-${last.id}`));
          }}
        />
      )}

      <JobDialog key={dialog.n} open={dialog.open} job={dialog.job} back={back} onClose={() => setDialog((d) => ({ ...d, open: false }))} onSave={store} />

      {/* mounted all along, so a screen reader hears it when the text arrives */}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {note && (
          <p className="pointer-events-auto flex items-center gap-3 rounded-full bg-surface py-1.5 pl-4 pr-1.5 text-[14px] text-error-text shadow-float transition duration-300 ease-out starting:translate-y-2 starting:opacity-0">
            <WarningCircle aria-hidden className="size-4 shrink-0 text-error" />
            {note}
            <button type="button" onClick={() => setNote("")} className="rounded-full px-3 py-1 font-medium text-ink/70 transition hover:bg-ink/5 pointer-coarse:py-2.5">
              {t.dismiss}
            </button>
          </p>
        )}
        {undo && (
          <p className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-1.5 pl-4 pr-1.5 text-[14px] text-on-ink shadow-float transition duration-300 ease-out starting:translate-y-2 starting:scale-95 starting:opacity-0">
            <CheckCircle aria-hidden className="size-4 shrink-0 text-[color-mix(in_oklab,var(--color-success)_45%,white)]" />
            {t.marked}
            <button
              type="button"
              onClick={() => {
                updateJob(undo.id, applied(undo.applied ?? null, undo.sent)).catch(oops);
                setUndo(null);
              }}
              className="rounded-full px-3 py-1 font-medium text-on-ink transition hover:bg-white/15 pointer-coarse:py-2.5"
            >
              {t.undo}
            </button>
          </p>
        )}
      </div>
    </>
  );
}

// resumes tailored to a job, the one most likely sent first
const tailored = (list: Saved[], j: Posting) => list.filter((r) => r.job === j.id).sort(byEdited);

// The row's word on its resume: the one sent or tailored, by name, opening the editor (above the row's link);
// a sent one since deleted says so; an applied job sent with none of these says no resume was recorded; a saved job with none
// gets a way to tailor one.
function ResumeNote({ j, list, onTailor }: { j: Posting; list: Saved[]; onTailor: () => void }) {
  const t = text[useLang()];
  const r = j.applied ? list.find((x) => x.id === j.sent) : tailored(list, j)[0];
  if (r)
    return (
      <Link href={`/resumes/${r.id}`} onPointerEnter={() => prefetchResume(r.id)} onFocus={() => prefetchResume(r.id)} title={r.title} className="relative z-10 min-w-0 text-[13px] leading-snug text-ink/65 transition hover:text-ink">
        {j.applied ? t.sent : t.tailored}
        <span className="block truncate text-ink/80 hover:underline">{r.title}</span>
      </Link>
    );
  if (j.applied) return <span className="text-[13px] text-ink/65">{j.sent ? t.deleted : t.notRecorded}</span>;
  return (
    <button type="button" onClick={onTailor} className="relative z-10 -mx-1 rounded-full px-1 py-1 text-[13px] font-medium text-accent-text transition hover:underline pointer-coarse:py-3">
      {t.tailor}
    </button>
  );
}

// Marking a job as applied, or correcting it: the day (today unless said otherwise, never in the future or
// before it was saved) and the resume that was sent. A popover on the row; Escape or a click outside closes it.
function Apply({ j, list, preset, onDone, inline }: { j: Posting; list: Saved[]; preset: string; onDone: (day: string, resume: string) => void; inline?: boolean }) {
  const t = text[useLang()];
  const max = fromToday();
  const min = localDay(j.saved) < max ? localDay(j.saved) : max;
  const [when, setWhen] = useState(j.applied ?? max);
  const [resume, setResume] = useState(preset);
  const [error, setError] = useState("");
  const id = useId();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!when || when > max) setError(t.upToToday);
        else if (when < min) setError(t.fromSaved(day(min)));
        else onDone(when, resume);
      }}
      className={`grid gap-3 rounded-2xl bg-surface p-4 text-left ${inline ? "shadow-card sm:grid-cols-2 sm:items-start" : "absolute right-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-3rem))] origin-top-right shadow-float transition duration-150 ease-out starting:scale-95 starting:opacity-0"}`}
    >
      <label className="block text-sm font-medium">
        {t.when}
        <input
          type="date"
          autoFocus
          value={when}
          min={min}
          max={max}
          onChange={(e) => {
            setWhen(e.target.value);
            setError("");
          }}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1.5 block h-10 w-full rounded-xl bg-surface px-3.5 text-base font-normal shadow-card outline-none focus:ring-2 focus:ring-accent-text aria-invalid:ring-2 aria-invalid:ring-error sm:text-[14px] pointer-coarse:h-11"
        />
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </label>
      <label className="block text-sm font-medium">
        {t.which}
        <select value={resume} onChange={(e) => setResume(e.target.value)} className="mt-1.5 block h-10 w-full rounded-xl bg-surface px-3 text-base font-normal shadow-card outline-none focus:ring-2 focus:ring-accent-text sm:text-[14px] pointer-coarse:h-11">
          <option value="">{t.noneOfThese}</option>
          {[...list].sort(byEdited).map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className={`${primary} ${inline ? "sm:col-span-2 sm:justify-self-start" : ""}`}>
        {j.applied ? t.saveDetails : t.markApplied}
      </button>
    </form>
  );
}


// A job to read, beside its resume. On the left what the job asks: the requirements Rayume took from it (none
// for a job saved by hand: they come from the API's AI) and the description as plain text. On the right the
// resume as a page (the one sent, or the latest tailored), which opens the editor, or a blank sheet. Each side
// scrolls on its own; below lg it's one column, the page first. The same actions as the row; marking as
// applied opens the popover's fields here, and the dialog stays on the job.
// shortcut: the page is the template's sample picture (public/resumes/), as on /resumes' cards, not the resume's
// own page: there are no preview renders yet.
function JobView({ open, j, list, sendable, onClose, onTailor, onApply, onUnapply, onEdit }: { open: boolean; j: Posting; list: Saved[]; sendable: Saved[]; onClose: () => void; onTailor: () => void; onApply: (day: string, resume: string) => void; onUnapply: () => void; onEdit: () => void }) {
  const [applying, setApplying] = useState(false);
  const t = text[useLang()];
  const url = safeUrl(j.url);
  const r = j.applied ? list.find((x) => x.id === j.sent) : tailored(list, j)[0];
  const preset = list.find((x) => x.id === j.sent)?.id ?? (tailored(list, j)[0] ?? sendable[0])?.id ?? "";
  const button = secondary;
  // the sheet: as wide as the column, up to the page's own 816px; on a phone short enough to see what's below
  const sheet = "relative mx-auto block aspect-[8.5/11] w-[min(100%,calc(60dvh*8.5/11))] lg:w-full lg:max-w-[816px]";
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && (setApplying(false), onClose())}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          finalFocus={() => document.getElementById(`job-${j.id}`)}
          className="fixed z-50 flex flex-col overflow-hidden bg-surface shadow-float outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-3 max-lg:rounded-t-[24px] max-lg:data-[ending-style]:translate-y-8 max-lg:data-[starting-style]:translate-y-8 lg:left-1/2 lg:top-1/2 lg:h-[88dvh] lg:w-[calc(100%-4rem)] lg:max-w-6xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[20px] lg:data-[ending-style]:scale-[0.98] lg:data-[starting-style]:scale-[0.98]"
        >
          <div className="flex items-start gap-3.5 border-b border-ink/10 p-5 lg:px-8 lg:pt-7">
            <Logo p={j} className="mt-1 size-10" />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-heading max-w-[28ch] break-words text-[26px] leading-tight tracking-[-0.015em] sm:text-[30px]">{j.title}</Dialog.Title>
              <p className="mt-0.5 break-words text-[15px] text-ink/70">{j.company}</p>
              <p className="mt-2 text-[13px] text-ink/70">
                {t.saved} <time dateTime={j.saved}>{day(j.saved)}</time>
                {j.applied && (
                  <>
                    <span className="sr-only">,</span>
                    <span className="ml-4">
                      {t.appliedOn}
                      <time dateTime={j.applied}>{day(j.applied)}</time>
                    </span>
                  </>
                )}
              </p>
            </div>
            <Dialog.Close aria-label={t.close} className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink max-lg:hidden">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:overflow-hidden">
            <div className="order-2 px-5 py-6 lg:order-1 lg:overflow-y-auto lg:overscroll-contain lg:px-8">
              <JobDetails j={j} />
            </div>

            <div className="order-1 bg-paper px-5 py-6 lg:order-2 lg:overflow-y-auto lg:overscroll-contain lg:px-8">
              {r ? (
                <>
                  <p className="mx-auto mb-3 max-w-[816px] text-[13px] text-ink/65">
                    {j.applied ? t.resumeSent : t.tailoredResume}
                    <span className="block truncate text-[15px] font-medium text-ink" title={r.title}>
                      {r.title}
                    </span>
                    {templateName(r.template)}
                  </p>
                  <Link
                    href={`/resumes/${r.id}`}
                    onPointerEnter={() => prefetchResume(r.id)}
                    onFocus={() => prefetchResume(r.id)}
                    aria-label={t.openIn(r.title)}
                    className={`${sheet} overflow-hidden rounded-md bg-white shadow-card transition duration-300 ease-out hover:-translate-y-1 hover:shadow-float motion-reduce:hover:translate-y-0`}
                  >
                    <Image src={`/resumes/${r.template}.png`} alt="" fill sizes={sheetSizes.job} className="object-cover object-top" />
                  </Link>
                </>
              ) : (
                <div className={`${sheet} grid place-content-center justify-items-center gap-2 rounded-md border border-dashed border-ink/20 bg-surface/60 p-6 text-center`}>
                  <p className="text-sm text-ink/65">{j.applied ? t.sentDeleted : t.noResume}</p>
                  {!j.applied && (
                    <button type="button" onClick={onTailor} className="rounded-full px-2 py-1 text-sm font-medium text-accent-text transition hover:underline pointer-coarse:py-3">
                      {t.tailor}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-ink/10 p-4 lg:px-8">
            {applying && (
              <div className="mb-3">
                <Apply
                  inline
                  j={j}
                  list={sendable}
                  preset={preset}
                  onDone={(d, x) => {
                    onApply(d, x);
                    setApplying(false);
                  }}
                />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {j.applied ? (
                <>
                  <button type="button" aria-expanded={applying} onClick={() => setApplying((a) => !a)} className={button}>
                    {t.changeDetails}
                  </button>
                  <button type="button" onClick={onUnapply} className={button}>
                    {t.moveBack}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => onApply(fromToday(), tailored(list, j)[0]?.id ?? "")} className={primary}>
                    {t.markApplied}
                  </button>
                  <button type="button" onClick={onEdit} className={button}>
                    {t.edit}
                  </button>
                </>
              )}
              {url && (
                <a href={url} target="_blank" rel="noreferrer noopener" className={button}>
                  {t.openPosting}
                </a>
              )}
              {/* on a phone the sheet closes from down here, where the thumb is */}
              <Dialog.Close className={`${button} ml-auto lg:hidden`}>{t.close}</Dialog.Close>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// What a job asks: the requirements Rayume took from it (none for a job saved by hand: they come from the API's
// AI) and the description as plain text.
function JobDetails({ j }: { j: Posting }) {
  const t = text[useLang()];
  const heading = "text-[14px] font-medium";
  return (
    <>
      {j.fit && (
        <section className="mb-6">
          <h3 className={heading}>
            {t.fitTitle}: <span className="tabular-nums text-accent-text">{j.fit.score}%</span>
          </h3>
          <p className="mt-1 text-[13px] text-ink/65">{t.fitNote}</p>
          <ul className="mt-2 space-y-1 text-[14px]">
            {(["stack", "level", "education"] as const).map((k) => (
              <li key={k} className={j.fit![k] ? "text-success-text" : "text-warning-text"}>
                {j.fit![k] ? "✓ " : "– "}
                {t.fitChecks[k][j.fit![k] ? 0 : 1]}
              </li>
            ))}
          </ul>
        </section>
      )}
      {j.keywords.length > 0 && (
        <section className="mb-6">
          <h3 className={heading}>{t.requirements}</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {j.keywords.map((k) => (
              <li key={k} className="rounded-md bg-ink/[0.05] px-2 py-0.5 text-[13px] text-ink/80">
                {k}
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* the notes come with the full job: once its description is here, they are too */}
      {j.description ? <Notes key={j.id} j={j} /> : null}
      <section>
        <h3 className={heading}>{t.description}</h3>
        <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{j.description || <span className="text-ink/65">{t.loading}</span>}</p>
      </section>
    </>
  );
}

// Your notes on a job (who you talked to, the interview day), saved as you type: a moment after you stop, and when
// you leave the field. Never sent to the AI.
function Notes({ j }: { j: Posting }) {
  const t = text[useLang()];
  const [v, setV] = useState(j.notes ?? "");
  const [state, setState] = useState<"" | "saving" | "saved" | "failed">("");
  const saved = useRef(j.notes ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = (text: string) => {
    clearTimeout(timer.current);
    if (text === saved.current) return;
    setState("saving");
    updateJob(j.id, { notes: text.trim() ? text : null }).then(
      () => ((saved.current = text), setState("saved")),
      () => setState("failed"),
    );
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <section className="mb-6">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`notes-${j.id}`} className="text-[14px] font-medium">
          {t.notes}
        </label>
        <span role="status" className={`text-xs transition-opacity duration-300 ${state === "failed" ? "text-error-text" : "text-ink/65"} ${state ? "opacity-100" : "opacity-0"}`}>
          {state === "saving" ? t.saving : state === "saved" ? t.savedNote : state === "failed" ? t.retry : ""}
        </span>
      </div>
      <textarea
        id={`notes-${j.id}`}
        value={v}
        maxLength={5000}
        rows={3}
        placeholder={t.notesPlaceholder}
        onChange={(e) => {
          setV(e.target.value);
          setState("");
          clearTimeout(timer.current);
          const text = e.target.value;
          timer.current = setTimeout(() => save(text), 800);
        }}
        onBlur={() => save(v)}
        className="mt-2 w-full resize-y rounded-xl bg-surface px-4 py-3 text-base leading-relaxed shadow-card transition placeholder:text-ink/50 focus:outline-none focus:ring-2 focus:ring-accent-text sm:text-[15px]"
      />
    </section>
  );
}

// Board (lanes you can drag between) or List (one dense row per job, by stage), like a tracker's views
function LayoutToggle({ layout, onChange }: { layout: Layout; onChange: (l: Layout) => void }) {
  const t = text[useLang()];
  return (
    <div role="group" aria-label={t.view} className="mt-10 flex w-fit rounded-full bg-ink/[0.05] p-1">
      {layouts.map((k) => {
        const Icon = k === "board" ? SquaresFour : Rows;
        return (
          <button
            key={k}
            type="button"
            aria-pressed={layout === k}
            onClick={() => onChange(k)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] transition duration-200 pointer-coarse:py-2.5 ${layout === k ? "bg-surface font-medium text-ink shadow-card" : "text-ink/70 hover:text-ink"}`}
          >
            <Icon aria-hidden weight={layout === k ? "fill" : "regular"} className="size-4" />
            {t.layouts[k]}
          </button>
        );
      })}
    </div>
  );
}

// No jobs yet: what the notebook does, beside a small board drawn with one job in each lane, the same three a
// real board has. The picture is the product, not decoration.
function EmptyJobs({ children }: { children: React.ReactNode }) {
  const lang = useLang();
  const t = text[lang];
  const sample: { lane: Lane; title: string; company: string; logo: string }[] = [
    { lane: "todo", title: "Backend Developer", company: "iFood", logo: "ifood" },
    { lane: "ready", title: "Backend Engineer", company: "Nubank", logo: "nubank" },
    { lane: "applied", title: "Software Engineer", company: "Stripe", logo: "stripe" },
  ];
  return (
    <div className="grid grid-cols-1 items-center gap-10 rounded-2xl bg-ink/[0.035] p-6 sm:p-10 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-5">
        <h2 className="font-heading max-w-[18ch] text-[26px] leading-tight tracking-[-0.015em] sm:text-[30px]">{t.emptyTitle}</h2>
        <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-ink/70">{t.none}</p>
        <div className="mt-6">{children}</div>
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:col-span-7">
        {sample.map((s, i) => (
          <div key={s.lane} className={`rounded-xl bg-surface/60 p-2 ${i > 0 ? "max-sm:hidden" : ""}`}>
            <p className="flex items-center gap-1.5 px-1.5 pb-2 pt-1 text-[12px] font-medium">
              <span className={`size-1.5 rounded-full ${dot[s.lane]}`} />
              {t.lanes[s.lane]}
            </p>
            <div className="rounded-lg bg-surface p-3 shadow-card">
              <div className="flex items-center gap-2">
                <Image src={`/logos/${s.logo}.svg`} alt="" width={20} height={20} unoptimized className="size-5 shrink-0 rounded" />
                <p className="min-w-0 truncate text-[13px] font-medium">{s.title}</p>
              </div>
              <p className="mt-0.5 pl-7 text-[12px] text-ink/70">{s.company}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
