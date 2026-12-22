"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import { CaretRight, Check, CheckCircle, Plus, Rows, Sparkle, SquaresFour, X, WarningCircle } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { usePath } from "@/lib/path";
import type { Posting } from "../app/data";
import { master, type Saved } from "../resumes/data";
import { say, type JobStage } from "@/lib/api";
import { applied, deleteJob, loadJob, prefetchResume, saveJob, setPast, updateJob, useJobs, useJobsError, useMe, useMet, usePast, useResumes } from "../resumes/store";
import { Logo, More, PageHeader, ViewToggle, day, item, localDay, primary, secondary, tabButton, tabTrack, useTailor } from "../resumes/shared";
import { LanesSkeleton } from "../skeletons";
import { FieldError } from "../(auth)/form";
import { ask } from "../confirm";
import { toast } from "../toast";
import { downloadPdf } from "../resumes/download";
import { ResumeSheet } from "../resumes/sheet";
import { templateName } from "../templates/data";
import { Activity } from "./charts";
import { JobDialog, safeUrl, type JobFields } from "./dialog";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    lanes: { todo: "To tailor", ready: "Ready to send", applied: "Applied", interviewing: "Interviewing", offer: "Offer", rejected: "Rejected", withdrawn: "Withdrawn" },
    layouts: { board: "Board", list: "List" },
    empty: { todo: "Saved jobs without a resume wait here.", ready: "Jobs with a tailored resume wait here to be sent.", applied: "Mark a job as applied and it moves here.", interviewing: "Got an interview? Move the job here.", offer: "Offers go here." },
    removeTitle: (what: string) => `Remove "${what}"?`,
    removeBody: "The resumes tailored to it stay.",
    saveJob: "Save a job",
    appliedOn: "Applied ",
    savedOn: "Saved ",
    fit: (n: number) => `${n}% fit`,
    fitTitle: "How you fit",
    fitNote: "From your Master Resume against this posting.",
    fitChecks: { stack: ["You've used most of its tools", "Some of its tools are new to you"], level: ["Your experience matches its level", "It asks for more experience"], education: ["You meet its education ask", "It asks for different education"] },
    markApplied: "Mark as applied",
    more: (what: string) => `More for ${what}`,
    openPosting: "Open posting",
    changeDetails: "Change details",
    moveBack: "Move back to saved",
    moveTo: "Move to",
    stage: "Where it stands",
    since: "Since ",
    movedTo: (lane: string) => `Moved to ${lane}`,
    movedBack: "Moved back to saved",
    closed: "Closed",
    edit: "Edit",
    remove: "Remove",
    title: "Jobs",
    search: "Search jobs",
    none: "Save the jobs you're going for, tailor a resume to each, and keep track of which one went where.",
    noMatch: "No jobs match",
    noMatchHere: "No matches here",
    marked: "Marked as applied",
    undo: "Undo",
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
    version: (n: number) => `Version ${n}`,
    sentVersion: (title: string, n: number) => `${title} (version ${n}, as sent)`,
    downloadPdf: "Download PDF",
    openLatest: "Open the latest version",
    tailoredResume: "Tailored resume",
    openIn: (title: string) => `Open ${title} in the editor`,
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
    openResume: "Open resume",
    showMore: (n: number) => `Show ${n} more`,
    met: (n: number, of: number) => `You meet ${n} of ${of}`,
    metOne: "(you have it)",
    checking: "Checking them against your experience",
    thisSearch: "This search",
    past: "Past jobs",
    whichJobs: "Which jobs",
    pastLead: "From your earlier job search.",
    bringBack: "Bring them back",
    fresh: "Starting a new job search?",
    freshLead: (n: number) => `${n === 1 ? "This job moves" : `These ${n} jobs move`} to Past jobs, with the resumes tailored to ${n === 1 ? "it" : "them"}. Nothing is deleted.`,
    idle: "Still on this job search?",
    idleLead: (when: string, n: number) => `You were last active here on ${when}. Start fresh and ${n === 1 ? "this job moves" : `these ${n} jobs move`} to Past jobs, with the resumes tailored to ${n === 1 ? "it" : "them"}. Nothing is deleted.`,
    startFresh: "Start fresh",
    keepGoing: "Keep going",
    moved: (n: number) => (n === 1 ? "1 job moved to Past jobs" : `${n} jobs moved to Past jobs`),
    broughtBack: "Your past jobs are back",
  },
  "pt-BR": {
    lanes: { todo: "Para adaptar", ready: "Pronto para enviar", applied: "Candidatura enviada", interviewing: "Em entrevista", offer: "Proposta", rejected: "Não aprovada", withdrawn: "Desisti" },
    layouts: { board: "Quadro", list: "Lista" },
    empty: { todo: "As vagas salvas sem currículo esperam aqui.", ready: "As vagas com um currículo adaptado esperam aqui para serem enviadas.", applied: "Registre a candidatura de uma vaga e ela vem para cá.", interviewing: "Conseguiu uma entrevista? Mova a vaga para cá.", offer: "As propostas ficam aqui." },
    removeTitle: (what: string) => `Remover "${what}"?`,
    removeBody: "Os currículos adaptados a ela continuam.",
    saveJob: "Salvar uma vaga",
    appliedOn: "Candidatura em ",
    savedOn: "Salva em ",
    fit: (n: number) => `${n}% de match`,
    fitTitle: "Seu match",
    fitNote: "Do seu Currículo Mestre comparado a esta vaga.",
    fitChecks: { stack: ["Você já usou a maioria das ferramentas", "Algumas ferramentas são novas para você"], level: ["Sua experiência bate com o nível", "A vaga pede mais experiência"], education: ["Você atende à formação pedida", "A vaga pede outra formação"] },
    markApplied: "Registrar candidatura",
    more: (what: string) => `Mais opções para ${what}`,
    openPosting: "Abrir a vaga",
    changeDetails: "Mudar detalhes",
    moveBack: "Voltar para salvas",
    moveTo: "Mover para",
    stage: "Em que pé está",
    since: "Desde ",
    movedTo: (lane: string) => `Vaga movida para ${lane}`,
    movedBack: "A vaga voltou para as salvas",
    closed: "Encerradas",
    edit: "Editar",
    remove: "Remover",
    title: "Vagas",
    search: "Buscar vagas",
    none: "Salve as vagas que você quer, adapte um currículo para cada uma e acompanhe qual foi para onde.",
    noMatch: "Nenhuma vaga encontrada para",
    noMatchHere: "Nada encontrado aqui",
    marked: "Candidatura registrada",
    undo: "Desfazer",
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
    version: (n: number) => `Versão ${n}`,
    sentVersion: (title: string, n: number) => `${title} (versão ${n}, como foi enviado)`,
    downloadPdf: "Baixar PDF",
    openLatest: "Abrir a versão mais recente",
    tailoredResume: "Currículo adaptado",
    openIn: (title: string) => `Abrir ${title} no editor`,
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
    openResume: "Abrir o currículo",
    showMore: (n: number) => `Mostrar mais ${n}`,
    met: (n: number, of: number) => `Você atende a ${n} de ${of}`,
    metOne: "(você tem)",
    checking: "Comparando com a sua experiência",
    thisSearch: "Busca atual",
    past: "Vagas anteriores",
    whichJobs: "Quais vagas",
    pastLead: "Da sua busca anterior.",
    bringBack: "Trazer de volta",
    fresh: "Começando uma nova busca de emprego?",
    freshLead: (n: number) => `${n === 1 ? "Esta vaga vai" : `Estas ${n} vagas vão`} para Vagas anteriores, com os currículos adaptados a ${n === 1 ? "ela" : "elas"}. Nada é apagado.`,
    idle: "Ainda nesta busca de emprego?",
    idleLead: (when: string, n: number) => `Sua última atividade aqui foi em ${when}. Comece do zero e ${n === 1 ? "esta vaga vai" : `estas ${n} vagas vão`} para Vagas anteriores, com os currículos adaptados a ${n === 1 ? "ela" : "elas"}. Nada é apagado.`,
    startFresh: "Começar do zero",
    keepGoing: "Continuar",
    moved: (n: number) => (n === 1 ? "1 vaga foi para Vagas anteriores" : `${n} vagas foram para Vagas anteriores`),
    broughtBack: "Suas vagas anteriores voltaram",
  },
});

// a day as YYYY-MM-DD in the person's own time zone, n days from today
const fromToday = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};
// the hunt's stages, in order: a job moves along as you tailor a resume to it, send it and hear back
const lanes = ["todo", "ready", "applied", "interviewing", "offer", "rejected", "withdrawn"] as const;
type Lane = (typeof lanes)[number];
type Open = Exclude<Lane, "rejected" | "withdrawn">;
// the board's columns from xl: interviews and offers are few, so they share one
const columns: Open[][] = [["todo"], ["ready"], ["applied"], ["interviewing", "offer"]];
// where a job can be once applied to (the API's stages)
const sentStages = ["applied", "interviewing", "offer", "rejected", "withdrawn"] as const satisfies JobStage[];
const isClosed = (j: Posting) => j.stage === "rejected" || j.stage === "withdrawn";
// each stage's pill: words always, the colour only backs them up (ink to start and once closed, accent while ready,
// success once sent, its dot deeper the further it gets)
const stage: Record<Lane, string> = {
  todo: "bg-ink/[0.06] text-ink/80",
  ready: "bg-accent/10 text-accent-text",
  applied: "bg-success/[0.12] text-success-text",
  interviewing: "bg-success/[0.12] text-success-text",
  offer: "bg-success/[0.12] text-success-text",
  rejected: "bg-ink/[0.06] text-ink/80",
  withdrawn: "bg-ink/[0.06] text-ink/80",
};
// the lane's dot, beside its name (the name says it; the dot only backs it up)
const dot: Record<Lane, string> = { todo: "bg-ink/35", ready: "bg-accent-deep", applied: "bg-success/40", interviewing: "bg-success/70", offer: "bg-success", rejected: "bg-ink/35", withdrawn: "bg-ink/35" };
type Layout = "board" | "list";
// a lane's cards before "Show more" (its class below says nth-[n+5]: Tailwind needs it written out)
const FEW = 4;
// most recently edited first, the master last: a tailored resume is the likelier one to have been sent
const byEdited = (a: Saved, b: Saved) => Number(a.id === master.id) - Number(b.id === master.id) || b.updated.localeCompare(a.updated);

// The candidate's own list of jobs: the ones they saved, the ones they applied to, the resume attached to each
// and when. It never lists a job they didn't put here, opens a link, scores a resume or applies for them.
// The jobs in lanes by where they are in the hunt: to tailor (saved, no resume), ready to send (a tailored resume),
// applied, interviewing, offer; the closed ones fold away under them. The first two lanes' cards carry the next step. Lanes sit side by side from xl, as tall as the window and scrolling on their own; narrower, they stack in
// the same order, each with its first few cards. A new search moves the jobs to a list of past ones. A job's title opens it in a
// dialog to read (?job=<id>, so it can be linked and Back closes it); its hit area covers the card, under the
// card's own controls.
// A resume is attached to a job when it was tailored to it (Saved.job); an applied job shows the one that was
// sent, recorded when it was marked: that version, even if the resume was edited or deleted since.
// Every change goes to /job-postings; saving a job waits for Rayume to read its requirements (AI keywords).
export function Jobs() {
  const loaded = useJobs();
  const failed = useJobsError();
  const t = text[useLang()];
  const every = loaded ?? [];
  // the jobs of this search, or the ones a new search left behind (usePast)
  const past = usePast();
  const me = useMe();
  const [showPast, setShowPast] = useState(false);
  const old = every.filter(past.job);
  const inPast = showPast && old.length > 0;
  const jobs = inPast ? old : every.filter((j) => !past.job(j));
  // lanes past their first few cards, unfolded (below xl, where a lane is as long as its cards)
  const [unfolded, setUnfolded] = useState<Lane[]>([]);
  // the resumes a job can be sent with: the master isn't one the API keeps
  const all = useResumes() ?? [];
  const list = all;
  const sendable = all.filter((r) => r.id !== master.id);
  const oops = (e: unknown) => void toast(say(e), { tone: "error" });
  const tailor = useTailor();
  const router = useRouter();
  const path = usePath();
  const params = useSearchParams();
  const jobId = params.get("job");
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  // the save dialog: open, and the job it edits (none for a new one); n remounts it with fresh fields
  // ?save=1 (the command menu's and the home's "Save a job") starts with it open
  const [dialog, setDialog] = useState<{ open: boolean; job?: Posting; n: number }>(() => ({ open: params.get("save") === "1", n: 0 }));
  const back = useRef<HTMLElement | null>(null);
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
  const detail = jobId ? every.find((j) => j.id === jobId) : undefined;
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
  const laneOf = (j: Posting): Lane => (j.stage && j.stage !== "saved" ? j.stage : tailored(list, j).length ? "ready" : "todo");
  const shown = jobs
    .filter((j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q))
    // newest first: by the day it got to its stage, a saved one by the day saved
    .sort((a, b) => (b.stageOn ?? "").localeCompare(a.stageOn ?? "") || b.saved.localeCompare(a.saved));

  const open = (job: Posting | undefined, from: Element | null) => {
    // focus goes back to what opened it: Save a job, or the job's title
    back.current = from as HTMLElement | null;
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
  const apply = (j: Posting, day: string, sent?: Sent) => {
    setMenu(null);
    updateJob(j.id, applied(day, sent))
      .then(() => !j.applied && toast(t.marked, { action: { label: t.undo, run: () => updateJob(j.id, applied(null)).catch(oops) } }))
      .catch(oops);
  };
  // Mark as applied is one click: today, with the resume tailored to it (the likeliest one sent), or none.
  // Undo covers a slip; Change details on an applied job corrects the day or the resume.
  const send = (j: Posting) => apply(j, fromToday(), latest(tailored(list, j)[0]));
  const unapply = (j: Posting) => {
    setMenu(null);
    updateJob(j.id, applied(null))
      .then(() => toast(t.movedBack, { action: { label: t.undo, run: () => updateJob(j.id, { ...applied(j.applied!, j.sent), ...at(j) }).catch(oops) } }))
      .catch(oops);
  };
  // the stage a job is at now, to put it back there
  const at = (j: Posting) => ({ stage: j.stage, ...(j.stageOn ? { stage_on: j.stageOn } : {}) });
  // On to another stage, today. A job that skipped Applied is marked applied on the way
  const move = (j: Posting, to: JobStage) => {
    setMenu(null);
    updateJob(j.id, { ...(j.applied ? {} : applied(fromToday(), latest(tailored(list, j)[0]))), stage: to, stage_on: fromToday() })
      .then(() => toast(t.movedTo(t.lanes[to as Lane]), { action: { label: t.undo, run: () => updateJob(j.id, j.applied ? at(j) : applied(null)).catch(oops) } }))
      .catch(oops);
  };
  // Dragging a card to another lane does that lane's step: Applied and the ones after it set the stage, Ready to send
  // starts tailoring a resume (the editor opens), and back from those moves it to saved. A tailored job can't go
  // back to To tailor (its resume stays). The buttons and menus do the same, for keyboards and touch.
  const [drag, setDrag] = useState<{ j: Posting; from: Lane } | null>(null);
  const [over, setOver] = useState<Lane | null>(null);
  const accepts = (to: Lane) => !!drag && drag.from !== to && !(drag.from === "ready" && to === "todo") && !(drag.j.applied && to === "ready" && !tailored(list, drag.j).length);
  const drop = (to: Lane) => {
    if (!drag || !accepts(to)) return;
    if (to === "applied" && !drag.j.applied) send(drag.j);
    else if (to !== "todo" && to !== "ready") move(drag.j, to);
    else if (drag.j.applied) unapply(drag.j);
    else tailor(drag.j);
  };

  // A new search: what's here moves to Past jobs. It ends at the newest job's own time, not this device's clock,
  // which could run ahead and catch the next job saved.
  const startFresh = () => {
    const n = jobs.length;
    const before = past.until;
    setPast(jobs.reduce((a, j) => (Date.parse(j.saved) > Date.parse(a) ? j.saved : a), jobs[0].saved)).then(
      () => toast(t.moved(n), { action: { label: t.undo, run: () => setPast(before).catch(oops) } }),
      oops,
    );
  };
  const bringBack = () => {
    const before = past.until;
    setPast(null).then(() => (setShowPast(false), toast(t.broughtBack, { action: { label: t.undo, run: () => setPast(before).catch(oops) } })), oops);
  };
  const freshStart = !inPast && jobs.length > 0 && !q && <FreshStart jobs={jobs} list={list} onStart={startFresh} />;
  const remove = async (j: Posting) => {
    setMenu(null);
    if (!(await ask({ title: t.removeTitle(`${j.company}, ${j.title}`), body: t.removeBody, action: t.remove }))) return;
    deleteJob(j.id).catch(oops);
  };
  const saveButton = (label: string) => (
    <button type="button" onClick={(e) => open(undefined, e.currentTarget)} className={primary}>
      <Plus aria-hidden weight="bold" className="size-4" />
      <span className={label === "bar" ? "max-sm:sr-only" : ""}>{t.saveJob}</span>
    </button>
  );

  // a job's menu, the same on its card and its row: the posting, its details, and removing it
  const jobMenu = (j: Posting, lane: Lane) => {
    const url = safeUrl(j.url);
    const resume = resumeOf(list, j);
    return (
      <Popover.Root open={menu === j.id || menu === `details:${j.id}`} onOpenChange={(o) => setMenu(o ? j.id : null)}>
        <Popover.Trigger render={<More label={t.more(`${j.company}, ${j.title}`)} open={menu === j.id} />} />
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="z-40 outline-none">
            <Popover.Popup className="origin-(--transform-origin) rounded-xl bg-surface shadow-float outline-none transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
              {menu === `details:${j.id}` ? (
                <Apply j={j} list={sendable} onDone={(d, r) => apply(j, d, r)} />
              ) : (
                <div className="w-52 p-1">
                  {resume && (
                    <Link href={`/resumes/${resume.id}`} onPointerEnter={() => prefetchResume(resume.id)} onFocus={() => prefetchResume(resume.id)} className={item}>
                      {j.applied ? t.openLatest : t.openResume}
                    </Link>
                  )}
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
                      <div role="group" aria-label={t.moveTo} className="my-1 border-y border-ink/10 py-1">
                        <p aria-hidden className="px-3 pb-1 pt-1.5 text-[12px] text-ink/70">
                          {t.moveTo}
                        </p>
                        {sentStages
                          .filter((s) => s !== lane)
                          .map((s) => (
                            <button key={s} type="button" onClick={() => move(j, s)} className={item}>
                              {t.lanes[s]}
                            </button>
                          ))}
                      </div>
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
                      <button type="button" onClick={() => open(j, document.getElementById(`job-${j.id}`))} className={item}>
                        {t.edit}
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => remove(j)} className={`${item} text-error-text! hover:bg-error/10!`}>
                    {t.remove}
                  </button>
                </div>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    );
  };
  const when = (j: Posting) => (
    <>
      {!j.stageOn ? t.savedOn : j.stage === "applied" ? t.appliedOn : j.stage === "interviewing" ? t.since : ""}
      <time dateTime={j.stageOn ?? j.saved}>{day(j.stageOn ?? j.saved)}</time>
    </>
  );

  // A job's card, kept short so a lane shows many: who and what, when, how well it fits, and the lane's one next
  // step (tailor a resume, or mark it as applied with the resume to send). What it asks for and its resume are a
  // click away, in its dialog.
  const card = (j: Posting, lane: Lane) => (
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
      className={`relative min-w-0 cursor-grab rounded-xl bg-surface p-3 shadow-card duration-300 ease-out hover:shadow-float active:cursor-grabbing motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0 [transition-property:box-shadow,opacity,translate,scale] ${drag?.j.id === j.id ? "scale-[0.98] opacity-40" : ""}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <Logo p={j} className="size-9" />
        <div className="min-w-0 flex-1">
          {/* the card's link to the job: its ::after covers the card, under the card's controls */}
          <button
            id={`job-${j.id}`}
            type="button"
            onClick={() => view(j)}
            className="line-clamp-2 max-w-full text-left text-[14px] font-medium leading-snug after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
          >
            {j.title}
          </button>
          <p className="mt-0.5 flex gap-1 whitespace-nowrap text-[13px] text-ink/70">
            <span className="truncate" title={j.company}>
              {j.company}
            </span>
            <span aria-hidden>·</span>
            <span>{when(j)}</span>
          </p>
        </div>
        <div className="relative z-10 -mt-1">{jobMenu(j, lane)}</div>
      </div>
      {(j.fit || !j.applied) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          {j.fit ? <Fit score={j.fit.score} /> : <span />}
          {!j.applied && <Step ready={lane === "ready"} onTailor={() => tailor(j)} onSend={() => send(j)} />}
        </div>
      )}
    </li>
  );

  // a job's row, in the list and among the closed ones
  const row = (j: Posting, i: number) => {
    const lane = laneOf(j);
    return (
      <li
        key={j.id}
        style={{ transitionDelay: `${Math.min(i, 10) * 30}ms` }}
        className={`relative flex items-center gap-3 px-4 py-3 transition duration-300 ease-out first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.02] motion-reduce:transition-none starting:translate-y-1 starting:opacity-0`}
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
          <p className="truncate text-[13px] text-ink/70">
            {j.company}
            <span className="sm:hidden"> · {t.lanes[lane]}</span>
          </p>
        </div>
        <span className="w-20 shrink-0 text-[12px] max-lg:hidden">{j.fit && <Fit score={j.fit.score} />}</span>
        <p className="w-32 shrink-0 truncate text-[13px] text-ink/70 max-md:hidden">{when(j)}</p>
        <span className="w-36 shrink-0 max-sm:hidden">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${stage[lane]}`}>
            <span aria-hidden className={`size-1.5 rounded-full ${dot[lane]}`} />
            {t.lanes[lane]}
          </span>
        </span>
        <span className="flex w-44 shrink-0 justify-end max-xl:w-auto max-sm:hidden">
          {!j.applied && <Step ready={lane === "ready"} onTailor={() => tailor(j)} onSend={() => send(j)} />}
        </span>
        <div className="relative z-10 shrink-0">{jobMenu(j, lane)}</div>
      </li>
    );
  };
  // the folded jobs under the board; a search opens them
  const [showClosed, setShowClosed] = useState(false);
  const closed = shown.filter(isClosed);

  return (
    <>
      <PageHeader title={t.title} label={t.search} query={query} onQuery={setQuery}>
        {jobs.length > 0 && !inPast && (
          <ViewToggle
            label={t.view}
            value={layout}
            onChange={setLayout}
            options={[
              { value: "board", label: t.layouts.board, Icon: SquaresFour },
              { value: "list", label: t.layouts.list, Icon: Rows },
            ]}
          />
        )}
        {saveButton("bar")}
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8">
        {old.length > 0 && (
          <div className="mb-5 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
            <div role="group" aria-label={t.whichJobs} className={tabTrack}>
              {[false, true].map((p) => (
                <button key={String(p)} type="button" aria-pressed={inPast === p} onClick={() => setShowPast(p)} className={tabButton(inPast === p)}>
                  {p ? t.past : t.thisSearch} <span className="tabular-nums text-ink/70">{p ? old.length : every.length - old.length}</span>
                </button>
              ))}
            </div>
            {inPast && (
              <p className="flex flex-wrap items-center gap-x-3 text-[13px] text-ink/70 animate-in fade-in duration-200">
                {t.pastLead}
                <button type="button" onClick={bringBack} className="rounded-full font-medium text-accent-text hover:underline pointer-coarse:py-3">
                  {t.bringBack}
                </button>
              </p>
            )}
          </div>
        )}
        {/* a hunt gone quiet: asked on top; otherwise the same offer waits under the board */}
        {quiet(jobs, list) && freshStart}
        {!loaded || (!me && !failed) ? (
          failed ? (
            <p role="alert" className="flex items-start gap-2 text-[14px] text-error-text">
              <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
              {say(failed)}
            </p>
          ) : (
            <LanesSkeleton />
          )
        ) : jobs.length === 0 ? (
          <EmptyJobs>{saveButton("empty")}</EmptyJobs>
        ) : q && !shown.length ? (
          <p className="mt-8 text-[14px] text-ink/70">
            {t.noMatch} <q>{query.trim()}</q>
          </p>
        ) : layout === "list" || inPast ? (
          <ul className="divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
            {[...shown]
              .sort((a, b) => lanes.indexOf(laneOf(a)) - lanes.indexOf(laneOf(b)) || b.saved.localeCompare(a.saved))
              .map(row)}
          </ul>
        ) : (
          <>
            {/* empty columns shrink to their note from xl, so the full ones take the width and their cards wrap */}
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
              {columns.map((column) => (
                <div key={column[0]} className={`flex min-w-0 flex-col gap-4 xl:max-h-[max(26rem,calc(100dvh-12rem))] ${shown.some((j) => (column as Lane[]).includes(laneOf(j))) ? "xl:flex-1" : "xl:w-44 xl:shrink-0"}`}>
                  {column.map((lane) => {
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
                        className={`flex min-w-0 flex-col rounded-2xl p-2 transition duration-200 ease-out ${here.length ? "xl:min-h-32" : "xl:shrink-0"} ${over === lane ? "bg-accent/[0.08] ring-2 ring-accent/40" : drag && accepts(lane) ? "bg-accent/[0.04] ring-2 ring-dashed ring-accent/20" : "bg-ink/[0.035]"}`}
                      >
                        {/* the lane's name with its dot and count; the dot backs up the name, never replaces it */}
                        <h2 id={`lane-${lane}`} className="flex items-center gap-2 px-2 pb-2.5 pt-1.5 text-[14px] font-medium">
                          <span aria-hidden className={`size-2 rounded-full ${dot[lane]}`} />
                          {t.lanes[lane]}
                          <span className="text-[13px] font-normal tabular-nums text-ink/70">{here.length}</span>
                        </h2>
                        {here.length ? (
                          <>
                            {/* from xl the lane is as tall as the window and its cards scroll in it, under its name (the
                                padding keeps their shadows whole); below, it shows its first few and unfolds */}
                            <ul className={`-m-1 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-2 p-1 xl:min-h-0 xl:overflow-y-auto xl:[scrollbar-width:thin] ${unfolded.includes(lane) ? "" : "max-xl:*:nth-[n+5]:hidden"}`}>
                              {here.map((j) => card(j, lane))}
                            </ul>
                            {here.length > FEW && !unfolded.includes(lane) && (
                              <button type="button" onClick={() => setUnfolded((u) => [...u, lane])} className="mt-2 h-9 rounded-xl text-[13px] font-medium text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11 xl:hidden">
                                {t.showMore(here.length - FEW)}
                              </button>
                            )}
                          </>
                        ) : (
                          <p className="rounded-xl border border-dashed border-ink/15 px-4 py-5 text-[13px] leading-snug text-ink/70">{q ? t.noMatchHere : t.empty[lane]}</p>
                        )}
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
            {closed.length > 0 && (
              <section className="mt-4">
                <button type="button" aria-expanded={showClosed || !!q} onClick={() => setShowClosed((c) => !c)} className="flex h-9 items-center gap-2 rounded-full px-3 text-[14px] font-medium text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11">
                  <CaretRight aria-hidden className={`size-3.5 transition-transform duration-200 motion-reduce:transition-none ${showClosed || q ? "rotate-90" : ""}`} />
                  {t.closed} <span className="font-normal tabular-nums text-ink/70">{closed.length}</span>
                </button>
                {(showClosed || q) && <ul className="mt-2 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">{closed.map(row)}</ul>}
              </section>
            )}
          </>
        )}
        {/* the last three months, under the work to do: worth a look, never in its way */}
        {jobs.length > 0 && !inPast && !q && <Activity jobs={jobs} list={list} />}
        {!quiet(jobs, list) && freshStart}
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
          onMove={(s) => move(last, s)}
          onEdit={() => {
            unview();
            open(last, document.getElementById(`job-${last.id}`));
          }}
        />
      )}

      <JobDialog key={dialog.n} open={dialog.open} job={dialog.job} back={back} onClose={() => setDialog((d) => ({ ...d, open: false }))} onSave={store} />

    </>
  );
}

// what to record as sent: a version, or without one the resume as it is now
type Sent = { id: string; version?: number };
const latest = (r?: Saved): Sent | undefined => r && { id: r.id };

// resumes tailored to a job, the one most likely sent first
const tailored = (list: Saved[], j: Posting) => list.filter((r) => r.job === j.id).sort(byEdited);

// the resume that goes with a job, to open in the editor: the one sent, unless it was deleted, or the latest tailored to it
const resumeOf = (list: Saved[], j: Posting) => (j.applied ? list.find((r) => r.id === j.sent?.id) : tailored(list, j)[0]);

// how well the Master Resume fits the job, 0 to 100 (the job's own page says why)
function Fit({ score }: { score: number }) {
  const t = text[useLang()];
  return <span className="rounded-md bg-accent/10 px-2 py-0.5 font-medium tabular-nums text-accent-text">{t.fit(score)}</span>;
}

// the lane's one next step, over the card's link
function Step({ ready, onTailor, onSend }: { ready: boolean; onTailor: () => void; onSend: () => void }) {
  const t = text[useLang()];
  return (
    <button type="button" onClick={ready ? onSend : onTailor} className={`${secondary} relative z-10 px-3! text-[13px]! pointer-fine:h-8!`}>
      {ready ? <CheckCircle aria-hidden className="size-4" /> : <Sparkle aria-hidden weight="fill" className="size-4 text-accent-text" />}
      {ready ? t.markApplied : t.tailor}
    </button>
  );
}

// Marking a job as applied, or correcting it: the day (today unless said otherwise, never in the future or
// before it was saved) and the resume that was sent. In the job's menu, or in its dialog (inline).
function Apply({ j, list, onDone, inline }: { j: Posting; list: Saved[]; onDone: (day: string, resume?: Sent) => void; inline?: boolean }) {
  const t = text[useLang()];
  const max = fromToday();
  const min = localDay(j.saved) < max ? localDay(j.saved) : max;
  const [when, setWhen] = useState(j.applied ?? max);
  // the version already recorded is its own choice, so correcting the day never swaps it for a newer one
  const [resume, setResume] = useState(j.sent ? "sent" : ((tailored(list, j)[0] ?? list[0])?.id ?? ""));
  const [error, setError] = useState("");
  const id = useId();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!when || when > max) setError(t.upToToday);
        else if (when < min) setError(t.fromSaved(day(min)));
        else onDone(when, resume === "sent" ? j.sent : resume ? { id: resume } : undefined);
      }}
      className={`grid gap-3 rounded-2xl bg-surface p-4 text-left ${inline ? "shadow-card sm:grid-cols-2 sm:items-start" : "w-[min(20rem,calc(100vw-3rem))]"}`}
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
          {j.sent && <option value="sent">{t.sentVersion(j.sent.title, j.sent.version)}</option>}
          {[...list].filter((r) => r.id !== j.sent?.id || r.version !== j.sent.version).sort(byEdited).map((r) => (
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
function JobView({ open, j, list, sendable, onClose, onTailor, onApply, onUnapply, onMove, onEdit }: { open: boolean; j: Posting; list: Saved[]; sendable: Saved[]; onClose: () => void; onTailor: () => void; onApply: (day: string, resume?: Sent) => void; onUnapply: () => void; onMove: (to: JobStage) => void; onEdit: () => void }) {
  const [applying, setApplying] = useState(false);
  const t = text[useLang()];
  const url = safeUrl(j.url);
  const r = resumeOf(list, j);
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
              {j.applied && j.sent ? (
                <>
                  <p className="mx-auto mb-3 max-w-[816px] text-[13px] text-ink/65">
                    {t.resumeSent}
                    <span className="block truncate text-[15px] font-medium text-ink" title={j.sent.title}>
                      {j.sent.title}
                    </span>
                    {t.version(j.sent.version)}
                  </p>
                  <div className="mx-auto mb-4 flex max-w-[816px] flex-wrap items-center gap-2">
                    <button type="button" onClick={() => downloadPdf(j.sent!, j.sent!.version)} className={secondary}>
                      {t.downloadPdf}
                    </button>
                    {r && (
                      <Link href={`/resumes/${r.id}`} onPointerEnter={() => prefetchResume(r.id)} onFocus={() => prefetchResume(r.id)} className="rounded-full px-3 py-1 text-sm font-medium text-accent-text transition hover:underline pointer-coarse:py-3">
                        {t.openLatest}
                      </Link>
                    )}
                  </div>
                  <div className={`${sheet} overflow-hidden rounded-md bg-white shadow-card`}>
                    <ResumeSheet key={`${j.sent.id}:${j.sent.version}`} r={{ ...j.sent, template: "", updated: "" }} />
                  </div>
                </>
              ) : r ? (
                <>
                  <p className="mx-auto mb-3 max-w-[816px] text-[13px] text-ink/65">
                    {t.tailoredResume}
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
                    <ResumeSheet r={r} />
                  </Link>
                </>
              ) : (
                <div className={`${sheet} grid place-content-center justify-items-center gap-2 rounded-md border border-dashed border-ink/20 bg-surface/60 p-6 text-center`}>
                  <p className="text-sm text-ink/65">{j.applied ? t.notRecorded : t.noResume}</p>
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
                  <select aria-label={t.stage} value={j.stage} onChange={(e) => onMove(e.target.value as JobStage)} className={`${secondary} pr-2! text-base! sm:text-[14px]!`}>
                    {sentStages.map((s) => (
                      <option key={s} value={s}>
                        {t.lanes[s]}
                      </option>
                    ))}
                  </select>
                  <button type="button" aria-expanded={applying} onClick={() => setApplying((a) => !a)} className={button}>
                    {t.changeDetails}
                  </button>
                  <button type="button" onClick={onUnapply} className={button}>
                    {t.moveBack}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => onApply(fromToday(), latest(tailored(list, j)[0]))} className={primary}>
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
      {j.keywords.length > 0 && <Requirements j={j} />}
      {/* the notes come with the full job: once its description is here, they are too */}
      {j.description ? <Notes key={j.id} j={j} /> : null}
      <section>
        <h3 className={heading}>{t.description}</h3>
        <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{j.description || <span className="text-ink/65">{t.loading}</span>}</p>
      </section>
    </>
  );
}

// What the job asks for, the ones you meet lit and first (useMet)
function Requirements({ j }: { j: Posting }) {
  const t = text[useLang()];
  const { met, busy } = useMet(j);
  return (
    <section className="mb-6">
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 text-[14px] font-medium">
        {t.requirements}
        <span role="status" className={`text-[13px] font-normal text-ink/70 ${busy ? "animate-pulse motion-reduce:animate-none" : ""}`}>
          {busy ? t.checking : t.met(met.size, j.keywords.length)}
        </span>
      </h3>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {[...j.keywords]
          .sort((a, b) => Number(met.has(b)) - Number(met.has(a)))
          .map((k) => (
            <li key={k} className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[13px] transition-colors duration-300 ${met.has(k) ? "bg-success/[0.12] font-medium text-success-text" : "bg-ink/[0.05] text-ink/75"}`}>
              {met.has(k) && <Check aria-hidden weight="bold" className="size-3 shrink-0" />}
              {k}
              {met.has(k) && <span className="sr-only">{t.metOne}</span>}
            </li>
          ))}
      </ul>
    </section>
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

// The last thing done in this search: a job saved, tailored, applied to or moved on
const lastDay = (jobs: Posting[], list: Saved[]) => jobs.flatMap((j) => [localDay(j.saved), j.applied ?? "", j.stageOn ?? "", ...tailored(list, j).map((r) => localDay(r.updated))]).sort().at(-1) ?? "";
// nothing in two months, and "Keep going" not said since then
const QUIET_DAYS = 60;
const quiet = (jobs: Posting[], list: Saved[]) => {
  let kept = "";
  try {
    kept = localStorage.getItem("rayume:search-kept") ?? "";
  } catch {}
  return jobs.length > 0 && [lastDay(jobs, list), kept].every((d) => d < fromToday(-QUIET_DAYS));
};

// Starting a new job search: this one's jobs move to Past jobs. A quiet line under the board, or, when nothing has
// happened in two months, a question on top of it.
function FreshStart({ jobs, list, onStart }: { jobs: Posting[]; list: Saved[]; onStart: () => void }) {
  const t = text[useLang()];
  const [kept, setKept] = useState(false);
  const asks = quiet(jobs, list);
  if (kept) return null;
  return (
    <section className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${asks ? "mb-6 rounded-2xl bg-ink/[0.035] p-5 animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none" : "mt-10 border-t border-ink/10 pt-6"}`}>
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-[14px] font-medium">{asks ? t.idle : t.fresh}</h2>
        <p className="mt-1 max-w-[68ch] text-[13px] leading-relaxed text-ink/70">{asks ? t.idleLead(day(lastDay(jobs, list)), jobs.length) : t.freshLead(jobs.length)}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onStart} className={secondary}>
          {t.startFresh}
        </button>
        {asks && (
          <button
            type="button"
            onClick={() => {
              setKept(true);
              try {
                localStorage.setItem("rayume:search-kept", fromToday());
              } catch {}
            }}
            className="h-10 rounded-full px-4 text-[14px] font-medium text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11"
          >
            {t.keepGoing}
          </button>
        )}
      </div>
    </section>
  );
}

// No jobs yet: what the notebook does, beside a small board drawn with one job in each of the
// first three lanes. The picture is the product, not decoration.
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
