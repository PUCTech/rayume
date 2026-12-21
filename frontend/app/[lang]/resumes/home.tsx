"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { templates } from "../templates/data";
import { renderPdf, say } from "@/lib/api";
import { AnimatePresence, motion } from "motion/react";
import {
  CaretDown,
  CaretRight,
  ClockCounterClockwise,
  Plus,
  Rows,
  Sparkle,
  SquaresFour,
  WarningCircle,
  X,
  EnvelopeSimple,
  CheckCircle,
} from "@/components/icons";
import { ease, useStill } from "@/components/site";
import type { Posting } from "../app/data";
import {
  applied,
  deleteResume,
  duplicateResume,
  listVersions,
  prefetchResume,
  restoreVersion,
  updateJob,
  useExperiences,
  useJobs,
  useMe,
  usePast,
  useResumes,
  useResumesError,
  type VersionSummary,
} from "./store";
import { master, type Saved } from "./data";
import {
  Logo,
  More,
  PageHeader,
  day,
  item,
  localDay,
  menuPanel,
  primary,
  secondary,
  tabButton,
  tabTrack,
  ViewToggle,
  useMenu,
  useTailor,
} from "./shared";
import { ResumeSheet } from "./sheet";
import { CardsSkeleton, RowsSkeleton } from "../skeletons";
import { dismiss, toast } from "../toast";
import { ApiError, resendVerification } from "@/lib/auth";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";
import { ask } from "../confirm";

const text = copy({
  en: {
    deleteTitle: (title: string) => `Delete "${title}"?`,
    deleteBody: "Every version of it goes too. You can't undo this.",
    masterLead: "Every new resume starts here",
    sent: (when: string) => `Sent ${when}`,
    notSent: "Not sent yet",
    waits: (title: string, when: string) => `${title}, saved ${when}`,
    marked: (company: string) => `${company} marked as sent`,
    undo: "Undo",
    tabs: { all: "All", tailored: "Tailored", general: "General", past: "Past" },
    sorts: { edited: "Last edited", name: "Name" },
    ago: (days: number) =>
      days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`,
    greetings: [
      "Working late",
      "Good morning",
      "Good afternoon",
      "Good evening",
    ],
    deleted: (title: string) => `Deleted "${title}"`,
    made: (title: string) => `Made "${title}"`,
    open: "Open",
    gettingPdf: "Getting the PDF ready…",
    downloaded: "Downloaded",
    more: (title: string) => `More for ${title}`,
    editExperience: "Edit experience",
    readJob: "Read the job",
    downloadPdf: "Download PDF",
    duplicate: "Duplicate",
    history: "Version history",
    delete: "Delete",
    edited: (when: string) => `Edited ${when}`,
    newResume: "New resume",
    next: "Next up",
    allJobs: "All jobs",
    send: (company: string) => `Send your ${company} resume`,
    tailorFor: (company: string) => `Tailor a resume for ${company}`,
    tailor: "Tailor",
    markAsSent: "Mark as sent",
    resumes: "Resumes",
    search: "Search resumes",
    show: "Show",
    sortBy: "Sort by",
    view: "View",
    grid: "Grid",
    list: "List",
    noMatch: "No resumes match.",
    noneYet: "No resumes here yet.",
    start: "Start a new resume",
    openTitle: (title: string) => `Open ${title}`,
    masterTitle: "Master resume",
    fresh: "New",
    nextExperience:
      "Every resume is written from your jobs, projects and school. Add them once.",
    nextJob: "Save a job you want and Rayume rewrites your master for it.",
    addExperienceButton: "Add experience",
    saveJob: "Save a job",
    restored: (n: number) => `Version ${n} is the current one again`,
    close: "Close",
    version: (n: number) => `Version ${n}`,
    current: "Current",
    restoring: "Restoring…",
    restore: "Restore",
    threeEmails: "That's three emails this hour. Try again in a while.",
    confirm: "Confirm your email.",
    sentLink: ["We sent a link to ", "."],
    sentCheck: "Sent. Check your inbox.",
    sending: "Sending…",
    sendAgain: "Send it again",
    noMatchHint: "Try another word, or clear the search to see them all.",
    noneYetHint: "Start one from your master resume and tailor it to a job.",
    clear: "Clear search",
    nextExperienceTitle: "Add what you've done",
    nextJobTitle: "Save a job you want",
  },
  "pt-BR": {
    deleteTitle: (title: string) => `Apagar "${title}"?`,
    deleteBody: "Todas as versões dele vão junto. Não dá para desfazer.",
    masterLead: "Todo currículo novo começa aqui",
    sent: (when: string) => `Enviado em ${when}`,
    notSent: "Ainda não enviado",
    waits: (title: string, when: string) => `${title}, salva ${when}`,
    marked: (company: string) => `${company}: marcado como enviado`,
    undo: "Desfazer",
    tabs: { all: "Todos", tailored: "Adaptados", general: "Gerais", past: "Anteriores" },
    sorts: { edited: "Editados por último", name: "Nome" },
    ago: (days: number) =>
      days <= 0 ? "hoje" : days === 1 ? "ontem" : `há ${days} dias`,
    greetings: ["Trabalhando até tarde", "Bom dia", "Boa tarde", "Boa noite"],
    deleted: (title: string) => `"${title}" apagado`,
    made: (title: string) => `"${title}" criado`,
    open: "Abrir",
    gettingPdf: "Preparando o PDF…",
    downloaded: "Baixado",
    more: (title: string) => `Mais opções para ${title}`,
    editExperience: "Editar experiência",
    readJob: "Ler a vaga",
    downloadPdf: "Baixar PDF",
    duplicate: "Duplicar",
    history: "Histórico de versões",
    delete: "Apagar",
    edited: (when: string) => `Editado em ${when}`,
    newResume: "Novo currículo",
    next: "Próximos passos",
    allJobs: "Todas as vagas",
    send: (company: string) => `Envie seu currículo: ${company}`,
    tailorFor: (company: string) => `Adapte um currículo: ${company}`,
    tailor: "Adaptar",
    markAsSent: "Marcar como enviado",
    resumes: "Currículos",
    search: "Buscar currículos",
    show: "Mostrar",
    sortBy: "Ordenar por",
    view: "Visualização",
    grid: "Grade",
    list: "Lista",
    noMatch: "Nenhum currículo encontrado.",
    noneYet: "Nenhum currículo aqui ainda.",
    start: "Começar um novo currículo",
    openTitle: (title: string) => `Abrir ${title}`,
    masterTitle: "Currículo mestre",
    fresh: "Novo",
    nextExperience:
      "Todo currículo é escrito a partir dos seus empregos, projetos e estudos. Adicione uma vez só.",
    nextJob:
      "Salve uma vaga que você quer e o Rayume reescreve seu currículo mestre para ela.",
    addExperienceButton: "Adicionar experiência",
    saveJob: "Salvar uma vaga",
    restored: (n: number) => `A versão ${n} voltou a ser a atual`,
    close: "Fechar",
    version: (n: number) => `Versão ${n}`,
    current: "Atual",
    restoring: "Restaurando…",
    restore: "Restaurar",
    threeEmails:
      "Já foram três emails nesta hora. Tente de novo daqui a pouco.",
    confirm: "Confirme seu email.",
    sentLink: ["Enviamos um link para ", "."],
    sentCheck: "Enviado. Olhe sua caixa de entrada.",
    sending: "Enviando…",
    sendAgain: "Enviar de novo",
    noMatchHint: "Tente outra palavra ou limpe a busca para ver todos.",
    noneYetHint:
      "Comece um a partir do seu currículo mestre e adapte a uma vaga.",
    clear: "Limpar a busca",
    nextExperienceTitle: "Adicione o que você já fez",
    nextJobTitle: "Salve uma vaga que você quer",
  },
});

const templateName = (slug: string) =>
  templates.find((t) => t.file === slug)?.name ?? slug;
type Tab = "all" | "tailored" | "general" | "past";
type Sort = "edited" | "name";
type Layout = "grid" | "list";
// "today", "yesterday", "4 days ago"
const ago = (iso: string, lang: Lang) =>
  text[lang].ago(
    Math.round(
      (Date.parse(localDay(new Date().toISOString())) -
        Date.parse(localDay(iso))) /
        86_400_000,
    ),
  );
const greeting = (lang: Lang) => {
  const h = new Date().getHours();
  return text[lang].greetings[h < 5 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3];
};
const at = (lang: Lang) =>
  new Intl.DateTimeFormat(intl[lang], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// The signed-in home. A greeting with the search and New resume, then Next up (what each saved job needs next), the
// Master Resume on a row of its own (your profile and experience: every new resume starts from it), then the resumes
// made from it: a grid of small pages drawn from each one's own content (sheet.tsx), or a list. A resume's menu opens,
// downloads, copies, shows its history (every version, any one restorable) or deletes it.
export function Home() {
  const all = useResumes();
  const list = all ?? [];
  const failed = useResumesError();
  const past = usePast();
  const postings = useJobs() ?? [];
  // this search's jobs: a past one asks for nothing
  const current = postings.filter((p) => !past.job(p));
  const experiences = useExperiences();
  const me = useMe();
  // me says which jobs are past: without it, past resumes would show and then leave
  const loading = !all || (!me && !failed);
  const tailor = useTailor();
  const router = useRouter();
  const still = useStill();
  const lang = useLang();
  const t = text[lang];
  // the master's title is the app's own words, so it reads in the page's language
  const title = (r: Saved) => (r.id === master.id ? t.masterTitle : r.title);
  const [tab, setTab] = useState<Tab>("all");
  const [sort, setSort] = useState<Sort>("edited");
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useMenu();
  const [showing, setShowing] = useState<Saved | null>(null);
  // grid or list, remembered on this device (a convenience: storage may be off). Read at once: this page only
  // renders in the browser, behind the session gate.
  const [layout, setLayoutState] = useState<Layout>(() => {
    try {
      return localStorage.getItem("rayume:resumes-layout") === "list"
        ? "list"
        : "grid";
    } catch {
      return "grid";
    }
  });
  const setLayout = (v: Layout) => {
    setLayoutState(v);
    try {
      localStorage.setItem("rayume:resumes-layout", v);
    } catch {}
  };
  // ?new=<id>, from onboarding: once the sheet has landed as its card (a View Transition named resume-<id>), the card
  // says it's new for a few seconds. The URL is cleaned at once, so a reload doesn't say it again.
  const [fresh, setFresh] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("new");
    if (!id) return;
    window.history.replaceState(window.history.state, "", location.pathname);
    const on = setTimeout(() => setFresh(id), 650);
    const off = setTimeout(() => setFresh(""), 4000);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const top = list.find((r) => r.id === master.id && title(r).toLowerCase().includes(q));
  const made = list.filter((r) => r.id !== master.id);
  const shown = made
    .filter(
      (r) =>
        (tab === "past") === past.resume(r) &&
        (tab === "all" || tab === "past" || (tab === "tailored") === !!r.job) &&
        title(r).toLowerCase().includes(q),
    )
    .sort((a, b) =>
      sort === "name"
        ? title(a).localeCompare(title(b), intl[lang])
        : b.updated.localeCompare(a.updated),
    );
  const waiting = current.filter((p) => !list.some((r) => r.job === p.id));
  // Next up: what each job needs next. A tailored resume not sent yet comes before one still to write, oldest first.
  const upNext: { p: Posting; step: "send" | "tailor" }[] = [
    ...current
      .filter((p) => !p.applied && list.some((r) => r.job === p.id))
      .map((p) => ({ p, step: "send" as const })),
    ...waiting
      .filter((p) => !p.applied)
      .map((p) => ({ p, step: "tailor" as const })),
  ].sort(
    (a, b) =>
      Number(a.step === "tailor") - Number(b.step === "tailor") ||
      a.p.saved.localeCompare(b.p.saved),
  );
  // the next step, while the master is all there is: experience first (tailoring needs it), then a job
  const next =
    loading || q || list.length > 1
      ? null
      : experiences?.length === 0
        ? "experience"
        : experiences && !waiting.length
          ? "job"
          : null;

  // sent today, with the latest resume tailored to it; a slip is one Undo away
  const markSent = (p: Posting) => {
    const fail = (e: unknown) => void toast(say(e), { tone: "error" });
    const r = made
      .filter((x) => x.job === p.id)
      .sort((a, b) => b.updated.localeCompare(a.updated))[0];
    updateJob(p.id, applied(localDay(new Date().toISOString()), r?.id)).then(
      () =>
        toast(t.marked(p.company), {
          action: {
            label: t.undo,
            run: () => updateJob(p.id, applied(null)).catch(fail),
          },
        }),
      fail,
    );
  };
  const remove = async (r: Saved) => {
    setMenu(null);
    if (
      !(await ask({
        title: t.deleteTitle(r.title),
        body: t.deleteBody,
        action: t.delete,
      }))
    )
      return;
    deleteResume(r.id).then(
      () => toast(t.deleted(r.title)),
      (e) => toast(say(e), { tone: "error" }),
    );
  };
  // a copy of its current version, as a new resume (no AI call), with a way to open it
  const duplicate = (r: Saved) => {
    setMenu(null);
    duplicateResume(r.id).then(
      (c) =>
        toast(t.made(c.title), {
          action: {
            label: t.open,
            run: () => router.push(`/resumes/${c.public_id}`),
          },
        }),
      (e) => toast(say(e), { tone: "error" }),
    );
  };
  // the API's PDF of its current version: queued, typeset, then saved
  const download = async (r: Saved) => {
    setMenu(null);
    const note = toast(t.gettingPdf, { ms: 60_000 });
    try {
      const a = document.createElement("a");
      a.href = await renderPdf(r.id);
      a.download = `${r.title}.pdf`;
      a.click();
      toast(t.downloaded);
    } catch (e) {
      toast(say(e), { tone: "error" });
    } finally {
      dismiss(note);
    }
  };

  const resumeMenu = (r: Saved, p?: Posting) => (
    <div data-menu className="relative z-30 shrink-0">
      <More
        label={t.more(title(r))}
        open={menu === r.id}
        onClick={() => setMenu(menu === r.id ? null : r.id)}
      />
      {menu === r.id && (
        <div className={menuPanel}>
          <Link href={`/resumes/${r.id}`} className={item}>
            {t.open}
          </Link>
          {p && (
            <Link href={`/jobs?job=${p.id}`} className={item}>
              {t.readJob}
            </Link>
          )}
          <button type="button" onClick={() => download(r)} className={item}>
            {t.downloadPdf}
          </button>
          <button type="button" onClick={() => duplicate(r)} className={item}>
            {t.duplicate}
          </button>
          <button
            type="button"
            onClick={() => (setMenu(null), setShowing(r))}
            className={item}
          >
            {t.history}
          </button>
          <button
            type="button"
            onClick={() => remove(r)}
            className={`${item} text-error-text! hover:bg-error/10!`}
          >
            {t.delete}
          </button>
        </div>
      )}
    </div>
  );
  const jobOf = (r: Saved) =>
    r.job ? postings.find((x) => x.id === r.job) : undefined;
  // where a tailored resume stands: gone to its job, or still to go
  const wentOn = (r: Saved, p: Posting) =>
    p.applied && p.sent === r.id ? (
      <span className="text-success-text">{t.sent(day(p.applied))}</span>
    ) : (
      t.notSent
    );
  // the link over a whole card or row, under its menu; its name is only "Open <title>", so the sheet's tiny text
  // never mixes into it (axe label-content-name-mismatch)
  const cover = (r: Saved, round: string) => (
    <Link
      href={`/resumes/${r.id}`}
      onPointerEnter={() => prefetchResume(r.id)}
      onFocus={() => prefetchResume(r.id)}
      className={`absolute inset-0 z-20 ${round}`}
      aria-label={t.openTitle(title(r))}
    />
  );
  // items arrive with a short rise and leave by fading; the rest of the grid slides into place
  const motionItem = (i: number) => ({
    layout: !still,
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, scale: 0.97 },
    transition: still
      ? { duration: 0 }
      : { duration: 0.45, delay: Math.min(i, 8) * 0.04, ease },
  });
  const heading = "text-[15px] font-medium";

  return (
    <>
      <PageHeader
        title={`${greeting(lang)}${me ? `, ${me.name.split(" ")[0]}` : ""}`}
        label={t.search}
        query={query}
        onQuery={setQuery}
      >
        <Link href="/resumes/new?choose" className={primary}>
          <Plus aria-hidden weight="bold" className="size-4" />
          <span className="max-sm:sr-only">{t.newResume}</span>
        </Link>
      </PageHeader>

      {me && !me.email_verified && <Unverified email={me.email} />}

      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8">
        {upNext.length > 0 && !q && (
          <section aria-labelledby="next-h" className="mb-10">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="next-h" className={heading}>
                {t.next}
              </h2>
              <Link
                href="/jobs"
                className="shrink-0 rounded-full text-[14px] text-ink/70 transition hover:text-ink pointer-coarse:-my-3 pointer-coarse:py-3"
              >
                {t.allJobs}
              </Link>
            </div>
            {/* the three that have waited longest; the rest are on /jobs */}
            <ul className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-3 lg:gap-4">
              {upNext.slice(0, 3).map(({ p, step }, i) => (
                <motion.li
                  key={p.id}
                  {...motionItem(i)}
                  className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-card lg:flex-col lg:items-stretch lg:gap-4 lg:p-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Logo p={p} className="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[15px] font-medium leading-snug">
                        {step === "send"
                          ? t.send(p.company)
                          : t.tailorFor(p.company)}
                      </p>
                      <Link
                        href={`/jobs?job=${p.id}`}
                        className="mt-0.5 block truncate text-[13px] text-ink/70 transition hover:text-ink hover:underline"
                      >
                        {t.waits(p.title, ago(p.saved, lang))}
                      </Link>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => (step === "send" ? markSent(p) : tailor(p))}
                    aria-label={`${step === "send" ? t.markAsSent : t.tailor}: ${p.company}, ${p.title}`}
                    className={`${secondary} h-9 max-sm:w-11 max-sm:px-0 lg:self-start`}
                  >
                    {step === "send" ? (
                      <CheckCircle aria-hidden className="size-4" />
                    ) : (
                      <Sparkle
                        aria-hidden
                        weight="fill"
                        className="size-4 text-accent-text"
                      />
                    )}
                    <span className="max-sm:hidden">
                      {step === "send" ? t.markAsSent : t.tailor}
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="resumes-h">
          <div className="flex min-h-11 flex-wrap items-center gap-2.5">
            <h2 id="resumes-h" className={`mr-auto ${heading}`}>
              {t.resumes}
            </h2>
            {/* nothing to filter or sort until there are two */}
            {(made.length > 1 || made.some(past.resume)) && (
              <>
                <div role="group" aria-label={t.show} className={tabTrack}>
                  {Object.entries(t.tabs).filter(([k]) => k !== "past" || made.some(past.resume)).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={tab === k}
                      onClick={() => setTab(k as Tab)}
                      className={tabButton(tab === k)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <label htmlFor="resume-sort" className="sr-only">
                  {t.sortBy}
                </label>
                <div className="relative max-sm:hidden">
                  <select
                    id="resume-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                    className="h-9 appearance-none rounded-full bg-surface pl-3.5 pr-8 text-[14px] text-ink/80 shadow-card outline-none transition focus-visible:ring-2 focus-visible:ring-accent-text pointer-coarse:h-11"
                  >
                    {Object.entries(t.sorts).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <CaretDown
                    aria-hidden
                    className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-ink/65"
                  />
                </div>
                <ViewToggle
                  className="max-sm:hidden"
                  label={t.view}
                  value={layout}
                  onChange={setLayout}
                  options={[
                    { value: "grid", label: t.grid, Icon: SquaresFour },
                    { value: "list", label: t.list, Icon: Rows },
                  ]}
                />
              </>
            )}
          </div>

          {loading ? (
            failed ? (
              <p
                role="alert"
                className="mt-6 flex items-start gap-2 text-[14px] text-error-text"
              >
                <WarningCircle
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-error"
                />
                {say(failed)}
              </p>
            ) : (
              <CardsSkeleton list={layout === "list"} />
            )
          ) : (
            <>
              {top && (
                <motion.div
                  {...motionItem(0)}
                  className="group relative mt-3 flex items-center gap-4 rounded-2xl bg-surface p-3 pr-4 shadow-card transition-shadow duration-300 hover:shadow-float"
                >
                  <div
                    aria-hidden
                    data-resume-card={top.id}
                    className="relative aspect-[8.5/11] w-12 shrink-0 overflow-hidden rounded-md shadow-card"
                  >
                    <ResumeSheet r={top} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[15px] font-medium">
                      {title(top)}
                    </h3>
                    <p className="mt-0.5 text-[13px] text-ink/70">
                      {t.masterLead}
                    </p>
                  </div>
                  <Link
                    href="/settings/experience"
                    className={`${secondary} relative z-30 h-9 max-sm:hidden`}
                  >
                    {t.editExperience}
                  </Link>
                  <CaretRight
                    aria-hidden
                    className="size-4 shrink-0 text-ink/50 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                  {cover(top, "rounded-2xl")}
                </motion.div>
              )}

              {next && (
                <motion.div
                  {...motionItem(1)}
                  className="mt-4 flex flex-col items-start gap-5 rounded-2xl bg-ink/[0.035] p-6 sm:flex-row sm:items-center sm:p-8"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">
                      {next === "experience"
                        ? t.nextExperienceTitle
                        : t.nextJobTitle}
                    </p>
                    <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed text-ink/70">
                      {next === "experience" ? t.nextExperience : t.nextJob}
                    </p>
                  </div>
                  <Link
                    href={
                      next === "experience"
                        ? "/settings/experience"
                        : "/jobs?save=1"
                    }
                    className={secondary}
                  >
                    {next === "experience" ? t.addExperienceButton : t.saveJob}
                  </Link>
                </motion.div>
              )}

              {!shown.length ? (
                // the nudge above already says what to do on a new account
                !next &&
                !(q && top) && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={still ? { duration: 0 } : { duration: 0.4, ease }}
                    className="mt-4 rounded-2xl border border-dashed border-ink/20 px-6 py-12"
                  >
                    <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">
                      {q ? t.noMatch : t.noneYet}
                    </p>
                    <p className="mt-2 max-w-[44ch] text-[14px] text-ink/70">
                      {q ? t.noMatchHint : t.noneYetHint}
                    </p>
                    <button
                      type="button"
                      onClick={() => (q ? setQuery("") : tailor())}
                      className={`${secondary} mt-5`}
                    >
                      {q ? t.clear : t.start}
                    </button>
                  </motion.div>
                )
              ) : layout === "list" ? (
                <ul className="mt-4 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
                  <AnimatePresence initial={false}>
                    {shown.map((r, i) => {
                      const p = jobOf(r);
                      return (
                        <motion.li
                          key={r.id}
                          {...motionItem(i)}
                          className={`relative flex items-center gap-4 px-3 py-2.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.02] ${menu === r.id ? "z-40" : ""}`}
                        >
                          <div
                            aria-hidden
                            className="relative aspect-[8.5/11] w-10 shrink-0 overflow-hidden rounded-md shadow-card"
                          >
                            <ResumeSheet r={r} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-[15px] font-medium">
                              {title(r)}
                            </h3>
                            <p className="truncate text-[13px] text-ink/70">
                              {t.edited(day(r.updated))} ·{" "}
                              {templateName(r.template)}
                            </p>
                          </div>
                          {p && (
                            <p className="flex w-64 min-w-0 items-center gap-2 text-[13px] text-ink/70 max-md:hidden">
                              <Logo p={p} className="size-5" />
                              <span className="truncate">
                                {p.company} · {wentOn(r, p)}
                              </span>
                            </p>
                          )}
                          {cover(r, "rounded-xl")}
                          {resumeMenu(r, p)}
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              ) : (
                <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                  <AnimatePresence initial={false} mode="popLayout">
                    {shown.map((r, i) => {
                      const p = jobOf(r);
                      return (
                        <motion.li
                          key={r.id}
                          {...motionItem(i)}
                          className={`group relative flex min-w-0 flex-col rounded-2xl bg-surface transition-shadow duration-300 hover:shadow-float ${fresh === r.id ? "ring-2 ring-accent-deep" : "shadow-card"} ${menu === r.id ? "z-40" : ""}`}
                        >
                          {/* the top of the page, coming out of the card's tray: that's where a resume differs */}
                          <div className="overflow-hidden rounded-t-2xl bg-ink/[0.045] px-3.5 pt-3.5 sm:px-5 sm:pt-5">
                            <div
                              aria-hidden
                              data-resume-card={r.id}
                              style={
                                {
                                  viewTransitionName: `resume-${r.id}`,
                                  viewTransitionClass: "resume",
                                } as CSSProperties
                              }
                              className="relative aspect-[8.5/6.6] overflow-hidden rounded-t-md bg-white shadow-card transition-transform duration-300 ease-out group-hover:-translate-y-1 motion-reduce:transform-none"
                            >
                              <ResumeSheet r={r} />
                            </div>
                          </div>
                          {fresh === r.id && (
                            <span className="absolute right-3 top-3 z-10 rounded-full bg-accent-deep px-2 py-0.5 text-[12px] font-medium text-white transition duration-300 motion-reduce:transition-none starting:scale-50 starting:opacity-0">
                              {t.fresh}
                            </span>
                          )}
                          <div className="flex items-start gap-1 border-t border-ink/10 py-3 pl-3.5 pr-2.5 sm:pl-4">
                            <div className="min-w-0 flex-1">
                              <h3
                                className="truncate text-[15px] font-medium"
                                title={title(r)}
                              >
                                {title(r)}
                              </h3>
                              <p className="mt-0.5 truncate text-[13px] text-ink/70">
                                {p ? wentOn(r, p) : t.edited(day(r.updated))}
                              </p>
                            </div>
                            {resumeMenu(r, p)}
                          </div>
                          {cover(r, "rounded-2xl")}
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </>
          )}
        </section>
      </div>
      <History r={showing} onClose={() => setShowing(null)} />
    </>
  );
}

// A resume's versions, newest first, in a panel from the right. Restore puts an old one back on top as a new
// version, so nothing is lost.
function History({ r, onClose }: { r: Saved | null; onClose: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const [versions, setVersions] = useState<VersionSummary[] | null>(null);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(0);
  const [last, setLast] = useState<Saved | null>(r);
  // a new resume opened: start from its skeleton (React's "adjust state on a prop change")
  if (r && r !== last) {
    setLast(r);
    setVersions(null);
    setFailed("");
  }
  useEffect(() => {
    if (!r) return;
    let live = true;
    listVersions(r.id).then(
      (v) => live && setVersions(v),
      (e) => live && setFailed(say(e)),
    );
    return () => {
      live = false;
    };
  }, [r]);
  const restore = (n: number) => {
    if (!r) return;
    setBusy(n);
    restoreVersion(r.id, n)
      .then(
        () => (toast(t.restored(n)), onClose()),
        (e) => toast(say(e), { tone: "error" }),
      )
      .finally(() => setBusy(0));
  };
  return (
    <Dialog.Root open={!!r} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed inset-y-2 right-2 z-[70] flex w-[min(26rem,calc(100vw-1rem))] flex-col rounded-[20px] bg-surface shadow-float outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[ending-style]:translate-x-8 data-[ending-style]:opacity-0 data-[starting-style]:translate-x-8 data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <div className="flex items-start gap-3 border-b border-ink/10 px-6 pb-5 pt-6">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13px] text-ink/70">
                <ClockCounterClockwise aria-hidden className="size-4" />
                <span className="truncate">{last?.title}</span>
              </p>
              <Dialog.Title className="font-heading mt-1.5 text-[22px] leading-tight tracking-[-0.01em]">
                {t.history}
              </Dialog.Title>
            </div>
            <Dialog.Close
              aria-label={t.close}
              className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.06] hover:text-ink active:scale-95 pointer-coarse:size-11"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
            {failed ? (
              <p
                role="alert"
                className="flex items-start gap-1.5 p-3 text-sm text-error-text"
              >
                <WarningCircle
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-error"
                />
                {failed}
              </p>
            ) : !versions ? (
              <RowsSkeleton count={4} />
            ) : (
              <ol className="relative">
                {/* the timeline's rule, behind the dots */}
                <span
                  aria-hidden
                  className="absolute bottom-5 left-[1.4rem] top-5 w-px bg-ink/10"
                />
                {versions.map((v, i) => (
                  <li
                    key={v.version}
                    style={{ transitionDelay: `${Math.min(i, 10) * 35}ms` }}
                    className="relative flex items-center gap-3.5 rounded-xl px-3 py-3 transition duration-300 ease-out hover:bg-ink/[0.03] motion-reduce:transition-none starting:translate-y-1 starting:opacity-0"
                  >
                    <span
                      aria-hidden
                      className={`relative ml-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-surface ${i === 0 ? "bg-accent-deep" : "bg-ink/25"}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium">
                        {t.version(v.version)}
                        {i === 0 && (
                          <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-[12px] font-medium text-accent-text">
                            {t.current}
                          </span>
                        )}
                      </p>
                      <p className="text-[13px] text-ink/70">
                        {at(lang).format(new Date(v.created_at))} ·{" "}
                        {templateName(v.template)}
                      </p>
                    </div>
                    {i > 0 && (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => restore(v.version)}
                        className={`${secondary} h-9`}
                      >
                        {busy === v.version ? t.restoring : t.restore}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// An email sign-up until its link is used (POST /auth/email/verify). Nothing is blocked; it only asks.
function Unverified({ email }: { email: string }) {
  const t = text[useLang()];
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const resend = () => {
    setState("busy");
    resendVerification().then(
      () => setState("sent"),
      (e) => {
        setState("");
        toast(
          e instanceof ApiError && e.status === 429 ? t.threeEmails : say(e),
          { tone: "error" },
        );
      },
    );
  };
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-surface px-4 py-3 shadow-card transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0"
      >
        <EnvelopeSimple
          aria-hidden
          className="size-5 shrink-0 text-accent-text"
        />
        <p className="mr-auto min-w-[min(100%,15rem)] flex-1 text-[14px] text-ink/80 max-sm:basis-[calc(100%-2.5rem)]">
          <span className="font-medium text-ink">{t.confirm}</span>{" "}
          {t.sentLink[0]}
          <span className="[overflow-wrap:anywhere]">{email}</span>
          {t.sentLink[1]}
        </p>
        {state === "sent" ? (
          <span className="inline-flex items-center gap-1.5 text-[14px] text-success-text">
            <CheckCircle aria-hidden className="size-4 text-success" />
            {t.sentCheck}
          </span>
        ) : (
          <button
            type="button"
            disabled={state === "busy"}
            onClick={resend}
            className={`${secondary} h-9 max-sm:ml-9`}
          >
            {state === "busy" ? t.sending : t.sendAgain}
          </button>
        )}
      </div>
    </div>
  );
}
