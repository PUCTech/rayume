"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { templates } from "../templates/data";
import { renderPdf, say } from "@/lib/api";
import { ArrowRight, ClockCounterClockwise, MagnifyingGlass, PaperPlaneTilt, Plus, PushPin, Rows, Sparkle, SquaresFour, WarningCircle } from "@/components/icons";
import type { Posting } from "../app/data";
import { deleteResume, duplicateResume, listVersions, prefetchResume, restoreVersion, useExperiences, useJobs, useMe, useResumes, useResumesError, type VersionSummary } from "./store";
import { master, type Saved } from "./data";
import { Logo, More, day, item, localDay, menuPanel, primary, serif, tabButton, tabTrack, useMenu, useTailor } from "./shared";
import { ResumeSheet } from "./sheet";
import { CardsSkeleton, RowsSkeleton } from "../skeletons";
import { dismiss, toast } from "../toast";
import { ApiError, resendVerification } from "@/lib/auth";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    tabs: { all: "All", tailored: "Tailored", general: "General" },
    sorts: { edited: "Last edited", name: "Name" },
    ago: (days: number) => (days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`),
    greetings: ["Working late", "Good morning", "Good afternoon", "Good evening"],
    deleteAsk: (title: string) => `Delete "${title}" and every version of it?`,
    deleted: (title: string) => `Deleted "${title}"`,
    made: (title: string) => `Made "${title}"`,
    open: "Open",
    gettingPdf: "Getting the PDF ready…",
    downloaded: "Downloaded",
    more: (title: string) => `More for ${title}`,
    editExperience: "Edit experience",
    editProfile: "Edit personal information",
    readJob: "Read the job",
    downloadPdf: "Download PDF",
    duplicate: "Duplicate",
    history: "Version history",
    delete: "Delete",
    builtFrom: (n: number) => `Built from ${n === 1 ? "1 experience" : `${n} experiences`}`,
    addExperience: "Add your experience",
    everything: "Everything you've done",
    edited: (when: string) => `Edited ${when}`,
    newResume: "New resume",
    fromMaster: "From your master resume",
    fromMasterHint: "Everything you've done, to trim to the job",
    tailorSaved: "Tailor to a saved job",
    today: "Today",
    needYou: (n: number) => (n === 1 ? "1 job needs you" : `${n} jobs need you`),
    allJobs: "All jobs",
    send: (company: string) => `Send your ${company} resume`,
    tailorFor: (company: string) => `Tailor a resume for ${company}`,
    saved: (ago: string) => `saved ${ago}`,
    tailor: "Tailor",
    markSent: (company: string) => `Mark your ${company} resume as sent`,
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
    master: "Master",
    masterTitle: "Master resume",
    sent: (when: string) => `, sent ${when}`,
    fresh: "New",
    jobAt: (title: string, company: string) => `${title} at ${company}`,
    forJob: (company: string, title: string) => `For ${company} · ${title}`,
    nextExperience: "Every resume is written from your jobs, projects and school. Add them once.",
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
  },
  "pt-BR": {
    tabs: { all: "Todos", tailored: "Adaptados", general: "Gerais" },
    sorts: { edited: "Editados por último", name: "Nome" },
    ago: (days: number) => (days <= 0 ? "hoje" : days === 1 ? "ontem" : `há ${days} dias`),
    greetings: ["Trabalhando até tarde", "Bom dia", "Boa tarde", "Boa noite"],
    deleteAsk: (title: string) => `Apagar "${title}" e todas as versões dele?`,
    deleted: (title: string) => `"${title}" apagado`,
    made: (title: string) => `"${title}" criado`,
    open: "Abrir",
    gettingPdf: "Preparando o PDF…",
    downloaded: "Baixado",
    more: (title: string) => `Mais opções para ${title}`,
    editExperience: "Editar experiência",
    editProfile: "Editar dados pessoais",
    readJob: "Ler a vaga",
    downloadPdf: "Baixar PDF",
    duplicate: "Duplicar",
    history: "Histórico de versões",
    delete: "Apagar",
    builtFrom: (n: number) => `Feito a partir de ${n === 1 ? "1 experiência" : `${n} experiências`}`,
    addExperience: "Adicione sua experiência",
    everything: "Tudo o que você já fez",
    edited: (when: string) => `Editado em ${when}`,
    newResume: "Novo currículo",
    fromMaster: "A partir do seu currículo mestre",
    fromMasterHint: "Tudo o que você já fez, para enxugar para a vaga",
    tailorSaved: "Adaptar a uma vaga salva",
    today: "Hoje",
    needYou: (n: number) => (n === 1 ? "1 vaga precisa de você" : `${n} vagas precisam de você`),
    allJobs: "Todas as vagas",
    send: (company: string) => `Envie seu currículo: ${company}`,
    tailorFor: (company: string) => `Adapte um currículo: ${company}`,
    saved: (ago: string) => `salva ${ago}`,
    tailor: "Adaptar",
    markSent: (company: string) => `Marcar como enviado o currículo para ${company}`,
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
    master: "Mestre",
    masterTitle: "Currículo mestre",
    sent: (when: string) => `, enviado em ${when}`,
    fresh: "Novo",
    jobAt: (title: string, company: string) => `${title}, ${company}`,
    forJob: (company: string, title: string) => `Para ${company} · ${title}`,
    nextExperience: "Todo currículo é escrito a partir dos seus empregos, projetos e estudos. Adicione uma vez só.",
    nextJob: "Salve uma vaga que você quer e o Rayume reescreve seu currículo mestre para ela.",
    addExperienceButton: "Adicionar experiência",
    saveJob: "Salvar uma vaga",
    restored: (n: number) => `A versão ${n} voltou a ser a atual`,
    close: "Fechar",
    version: (n: number) => `Versão ${n}`,
    current: "Atual",
    restoring: "Restaurando…",
    restore: "Restaurar",
    threeEmails: "Já foram três emails nesta hora. Tente de novo daqui a pouco.",
    confirm: "Confirme seu email.",
    sentLink: ["Enviamos um link para ", "."],
    sentCheck: "Enviado. Olhe sua caixa de entrada.",
    sending: "Enviando…",
    sendAgain: "Enviar de novo",
  },
});

const templateName = (slug: string) => templates.find((t) => t.file === slug)?.name ?? slug;
type Tab = "all" | "tailored" | "general";
type Sort = "edited" | "name";
type Layout = "grid" | "list";
// "today", "yesterday", "4 days ago"
const ago = (iso: string, lang: Lang) =>
  text[lang].ago(Math.round((Date.parse(localDay(new Date().toISOString())) - Date.parse(localDay(iso))) / 86_400_000));
const greeting = (lang: Lang) => {
  const h = new Date().getHours();
  return text[lang].greetings[h < 5 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3];
};
const at = (lang: Lang) => new Intl.DateTimeFormat(intl[lang], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const longDate = (lang: Lang) => new Intl.DateTimeFormat(intl[lang], { weekday: "long", month: "long", day: "numeric" });

// The signed-in home. A greeting, then Today (what each saved job needs next), then every resume: a grid of small
// pages drawn from each resume's own content (sheet.tsx), or a list. The Master Resume comes first: it's your
// profile and experience, and every new resume starts from it. A resume's menu opens, downloads, shows its history
// (every version, any one restorable) or deletes it.
export function Home() {
  const all = useResumes();
  const loading = !all;
  const list = all ?? [];
  const failed = useResumesError();
  const postings = useJobs() ?? [];
  const experiences = useExperiences();
  const me = useMe();
  const tailor = useTailor();
  const router = useRouter();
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
      return localStorage.getItem("rayume:resumes-layout") === "list" ? "list" : "grid";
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
  const shown = list
    // the master shows on every tab: everything else comes from it
    .filter((r) => (tab === "all" || r.id === master.id || (tab === "tailored") === !!r.job) && title(r).toLowerCase().includes(q))
    .sort((a, b) => Number(b.id === master.id) - Number(a.id === master.id) || (sort === "name" ? title(a).localeCompare(title(b), intl[lang]) : b.updated.localeCompare(a.updated)));
  const waiting = postings.filter((p) => !list.some((r) => r.job === p.id));
  // Today: what each job needs next. A tailored resume not sent yet comes before one still to write, oldest first.
  const today: { p: Posting; step: "send" | "tailor" }[] = [
    ...postings.filter((p) => !p.applied && list.some((r) => r.job === p.id)).map((p) => ({ p, step: "send" as const })),
    ...waiting.filter((p) => !p.applied).map((p) => ({ p, step: "tailor" as const })),
  ].sort((a, b) => Number(a.step === "tailor") - Number(b.step === "tailor") || a.p.saved.localeCompare(b.p.saved));
  // the next step, while the master is all there is: experience first (tailoring needs it), then a job
  const next = loading || q || list.length > 1 ? null : experiences?.length === 0 ? "experience" : experiences && !waiting.length ? "job" : null;

  const create: typeof tailor = (job) => {
    setMenu(null);
    tailor(job);
  };
  const remove = (r: Saved) => {
    setMenu(null);
    if (!confirm(t.deleteAsk(r.title))) return;
    deleteResume(r.id).then(
      () => toast(t.deleted(r.title)),
      (e) => toast(say(e), { tone: "error" }),
    );
  };
  // a copy of its current version, as a new resume (no AI call), with a way to open it
  const duplicate = (r: Saved) => {
    setMenu(null);
    duplicateResume(r.id).then(
      (c) => toast(t.made(c.title), { action: { label: t.open, run: () => router.push(`/resumes/${c.public_id}`) } }),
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
    <div data-menu className="relative shrink-0">
      <More label={t.more(title(r))} open={menu === r.id} onClick={() => setMenu(menu === r.id ? null : r.id)} />
      {menu === r.id && (
        <div className={`${menuPanel} w-48`}>
          <Link href={`/resumes/${r.id}`} className={item}>
            {t.open}
          </Link>
          {r.id === master.id ? (
            <>
              <Link href="/settings/experience" className={item}>
                {t.editExperience}
              </Link>
              <Link href="/settings/profile" className={item}>
                {t.editProfile}
              </Link>
            </>
          ) : (
            <>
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
              <button type="button" onClick={() => (setMenu(null), setShowing(r))} className={item}>
                {t.history}
              </button>
              <button type="button" onClick={() => remove(r)} className={`${item} text-error-text hover:text-error-text`}>
                {t.delete}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
  const meta = (r: Saved) =>
    r.id === master.id ? (
      <>
        {experiences ? (
          <Link href="/settings/experience" className={experiences.length ? "transition hover:text-ink" : "font-medium text-accent-text"}>
            {experiences.length ? t.builtFrom(experiences.length) : t.addExperience}
          </Link>
        ) : (
          t.everything
        )}{" "}
        · {templateName(r.template)}
      </>
    ) : (
      <>
        {t.edited(day(r.updated))} · {templateName(r.template)}
      </>
    );

  return (
    <>
      <header className="mx-auto flex max-w-7xl flex-wrap items-end gap-x-4 gap-y-3 px-4 pt-8 sm:px-6 lg:pt-10">
        <div className="mr-auto min-w-0">
          <p className="text-sm text-ink/65">{longDate(lang).format(new Date())}</p>
          <h1 className={`${serif} mt-1 text-[2rem] leading-tight tracking-[-0.02em] sm:text-[2.4rem]`}>
            {greeting(lang)}
            {me ? `, ${me.name.split(" ")[0]}` : ""}
          </h1>
        </div>
        <div data-menu className="relative shrink-0">
          <button type="button" aria-expanded={menu === "new"} onClick={() => setMenu(menu === "new" ? null : "new")} className={`${primary} pointer-coarse:py-3`}>
            <Plus aria-hidden weight="bold" className="size-4" />
            {t.newResume}
          </button>
          {menu === "new" && (
            <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl bg-surface p-1.5 shadow-[0_16px_40px_-14px_rgb(22_27_34/0.4)] ring-1 ring-ink/10 transition duration-200 ease-out starting:-translate-y-1 starting:opacity-0">
              <button type="button" onClick={() => create()} className={item}>
                <span className="block font-medium text-ink">{t.fromMaster}</span>
                <span className="block text-xs text-ink/65">{t.fromMasterHint}</span>
              </button>
              {postings.length > 0 && <p className="px-3 pb-1 pt-3 text-xs font-medium text-ink/65">{t.tailorSaved}</p>}
              {postings.map((p) => (
                <button key={p.id} type="button" onClick={() => create(p)} className={`${item} flex items-center gap-2.5`}>
                  <Logo p={p} className="size-5" />
                  <span className="min-w-0 truncate">
                    {p.company} · {p.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {me && !me.email_verified && <Unverified email={me.email} />}

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6">
        {today.length > 0 && (
          <section aria-labelledby="today-h" className="mb-12">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="today-h" className="text-sm font-medium">
                {t.today} <span className="font-normal text-ink/65">· {t.needYou(today.length)}</span>
              </h2>
              <Link href="/jobs" className="group inline-flex shrink-0 items-center gap-1 text-sm text-ink/65 transition hover:text-ink">
                {t.allJobs}
                <ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            </div>
            {/* the four that have waited longest (two on a phone); the rest are on /jobs */}
            <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
              {today.slice(0, 4).map(({ p, step }, i) => (
                <li
                  key={p.id}
                  style={{ transitionDelay: `${i * 50}ms` }}
                  className={`flex items-center gap-3 rounded-2xl bg-paper/60 p-3 pr-3.5 ring-1 ring-ink/[0.08] transition duration-300 ease-out hover:bg-paper hover:ring-ink/15 motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${i >= 2 ? "max-sm:hidden" : ""}`}
                >
                  <Logo p={p} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{step === "send" ? t.send(p.company) : t.tailorFor(p.company)}</p>
                    <p className="truncate text-[13px] text-ink/65">
                      <Link href={`/jobs?job=${p.id}`} className="transition hover:text-ink">
                        {p.title}
                      </Link>{" "}
                      · {t.saved(ago(p.saved, lang))}
                    </p>
                  </div>
                  {step === "tailor" ? (
                    <button type="button" onClick={() => create(p)} aria-label={t.tailorFor(p.company)} className={`${primary} shrink-0 max-sm:size-11 max-sm:justify-center max-sm:px-0`}>
                      <Sparkle aria-hidden weight="fill" className="size-4" />
                      <span className="max-sm:hidden">{t.tailor}</span>
                    </button>
                  ) : (
                    <Link
                      href={`/jobs?job=${p.id}`}
                      aria-label={t.markSent(p.company)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-accent-text ring-1 ring-accent/30 transition hover:bg-accent/5 active:scale-[0.97] max-sm:size-11 max-sm:justify-center max-sm:px-0"
                    >
                      <PaperPlaneTilt aria-hidden className="size-4" />
                      <span className="max-sm:hidden">{t.markAsSent}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="resumes-h">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="resumes-h" className="mr-auto text-sm font-medium">
              {t.resumes} {!loading && <span className="font-normal text-ink/65">· {list.length}</span>}
            </h2>
            <div role="search" className="flex h-9 items-center gap-2 rounded-full bg-surface px-3 ring-1 ring-ink/10 focus-within:ring-2 focus-within:ring-accent-text max-sm:order-last max-sm:w-full pointer-coarse:h-11">
              <MagnifyingGlass aria-hidden className="size-4 shrink-0 text-ink/65" />
              <label htmlFor="resume-search" className="sr-only">
                {t.search}
              </label>
              <input
                id="resume-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                className="w-40 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/45 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
              />
            </div>
            <div role="group" aria-label={t.show} className={tabTrack}>
              {Object.entries(t.tabs).map(([k, v]) => (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k as Tab)} className={tabButton(tab === k)}>
                  {v}
                </button>
              ))}
            </div>
            <label htmlFor="resume-sort" className="sr-only">
              {t.sortBy}
            </label>
            <select
              id="resume-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-9 rounded-full bg-surface pl-3 pr-2 text-sm text-ink/75 ring-1 ring-ink/10 outline-none focus-visible:ring-2 focus-visible:ring-accent-text pointer-coarse:h-11"
            >
              {Object.entries(t.sorts).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <div role="group" aria-label={t.view} className={tabTrack}>
              {(["grid", "list"] as Layout[]).map((k) => {
                const Icon = k === "grid" ? SquaresFour : Rows;
                return (
                  <button key={k} type="button" aria-pressed={layout === k} aria-label={k === "grid" ? t.grid : t.list} title={k === "grid" ? t.grid : t.list} onClick={() => setLayout(k)} className={`${tabButton(layout === k)} px-2.5!`}>
                    <Icon aria-hidden weight={layout === k ? "fill" : "regular"} className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            failed ? (
              <p role="alert" className="mt-8 text-sm text-ink/65">
                {say(failed)}
              </p>
            ) : layout === "grid" ? (
              <CardsSkeleton />
            ) : (
              <div className="mt-6">
                <RowsSkeleton />
              </div>
            )
          ) : !shown.length ? (
            <div className="mt-8 rounded-[28px] bg-mist/60 px-6 py-20 text-center">
              <p className="font-medium">{q ? t.noMatch : t.noneYet}</p>
              <button type="button" onClick={() => create()} className="mt-3 text-sm font-medium text-accent-text">
                {t.start}
              </button>
            </div>
          ) : layout === "list" ? (
            <ul className="mt-6 divide-y divide-ink/[0.08] rounded-[22px] ring-1 ring-ink/[0.08]">
              {shown.map((r, i) => {
                const p = r.job ? postings.find((x) => x.id === r.job) : undefined;
                return (
                  <li
                    key={r.id}
                    style={{ transitionDelay: `${Math.min(i, 10) * 30}ms` }}
                    className={`group relative flex items-center gap-4 px-3 py-2.5 transition duration-300 ease-out first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-paper/60 motion-reduce:transition-none starting:opacity-0 ${menu === r.id ? "z-20" : ""}`}
                  >
                    <Link href={`/resumes/${r.id}`} onPointerEnter={() => prefetchResume(r.id)} aria-label={t.openTitle(title(r))} className="relative aspect-[8.5/11] w-11 shrink-0 overflow-hidden rounded-md ring-1 ring-ink/10">
                      <ResumeSheet r={r} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2">
                        <Link href={`/resumes/${r.id}`} className="truncate text-[15px] font-medium transition hover:text-accent-text">
                          {title(r)}
                        </Link>
                        {r.id === master.id && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-on-ink">
                            <PushPin aria-hidden weight="fill" className="size-3" />
                            {t.master}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[13px] text-ink/65">{meta(r)}</p>
                    </div>
                    {p && (
                      <Link href={`/jobs?job=${p.id}`} className="flex min-w-0 max-w-[16rem] items-center gap-2 text-[13px] text-ink/65 transition hover:text-ink max-md:hidden">
                        <Logo p={p} className="size-5" />
                        <span className="truncate">
                          {p.company}
                          {p.sent === r.id && p.applied ? t.sent(day(p.applied)) : ""}
                        </span>
                      </Link>
                    )}
                    {resumeMenu(r, p)}
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
              {shown.map((r, i) => {
                const p = r.job ? postings.find((x) => x.id === r.job) : undefined;
                return (
                  <li
                    key={r.id}
                    style={{ transitionDelay: `${Math.min(i, 8) * 40}ms` }}
                    className={`group relative transition duration-500 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0 ${menu === r.id ? "z-20" : ""}`}
                  >
                    {/* the preview is a picture of the resume; the link lies over it, empty, so its name is only "Open <title>"
                        and the sheet's tiny text never mixes into it (axe label-content-name-mismatch) */}
                    <div className="relative">
                      <div
                        aria-hidden
                        data-resume-card={r.id}
                        style={{ viewTransitionName: `resume-${r.id}`, viewTransitionClass: "resume" } as CSSProperties}
                        className={`relative aspect-[8.5/11] overflow-hidden rounded-xl bg-white transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_2px_4px_rgb(22_27_34/0.08),0_24px_48px_-20px_rgb(22_27_34/0.4)] motion-reduce:group-hover:translate-y-0 ${fresh === r.id ? "shadow-[0_18px_40px_-16px_color-mix(in_srgb,var(--color-accent)_60%,transparent)] ring-2 ring-accent-deep" : "shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10"}`}
                      >
                        <ResumeSheet r={r} />
                        {r.id === master.id && (
                          <span data-theme="light" className="absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-on-ink">
                            <PushPin aria-hidden weight="fill" className="size-3" />
                            {t.master}
                          </span>
                        )}
                        {fresh === r.id && (
                          <span className="absolute right-2 top-2 z-10 rounded-full bg-accent-deep px-2 py-0.5 text-[11px] font-medium text-white transition duration-300 motion-reduce:transition-none starting:scale-50 starting:opacity-0">
                            {t.fresh}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/resumes/${r.id}`}
                        onPointerEnter={() => prefetchResume(r.id)}
                        onFocus={() => prefetchResume(r.id)}
                        className="absolute inset-0 z-20 rounded-xl"
                        aria-label={t.openTitle(title(r))}
                      />
                    </div>
                    <div className="mt-3 flex items-start gap-2.5 px-0.5">
                      {p && <Logo p={p} className="mt-0.5 size-6" />}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[15px] font-medium" title={title(r)}>
                          {title(r)}
                        </h3>
                        <p className="mt-0.5 truncate text-[13px] text-ink/65">{meta(r)}</p>
                        {p && (
                          <Link href={`/jobs?job=${p.id}`} className="block truncate text-[13px] text-ink/65 transition hover:text-ink pointer-coarse:py-2.5" title={t.jobAt(p.title, p.company)}>
                            {t.forJob(p.company, p.title)}
                            {p.sent === r.id && p.applied && t.sent(day(p.applied))}
                          </Link>
                        )}
                      </div>
                      {resumeMenu(r, p)}
                    </div>
                  </li>
                );
              })}
              {next && (
                <li className="flex aspect-[8.5/11] flex-col justify-end rounded-xl bg-[color-mix(in_oklab,var(--color-accent)_8%,var(--color-surface))] p-4 ring-1 ring-accent/15">
                  <p className="text-[13px] leading-snug text-ink/70">
                    {next === "experience" ? t.nextExperience : t.nextJob}
                  </p>
                  <Link href={next === "experience" ? "/settings/experience" : "/jobs?save=1"} className={`${primary} mt-3 self-start pointer-coarse:py-3`}>
                    {next === "experience" ? t.addExperienceButton : t.saveJob}
                  </Link>
                </li>
              )}
            </ul>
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
        <Dialog.Popup className="fixed inset-y-2 right-2 z-[70] flex w-[min(24rem,calc(100vw-1rem))] flex-col rounded-[22px] bg-surface shadow-[0_32px_80px_-24px_rgb(22_27_34/0.5)] ring-1 ring-ink/10 outline-none transition duration-200 ease-out data-[ending-style]:translate-x-6 data-[ending-style]:opacity-0 data-[starting-style]:translate-x-6 data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <div className="flex items-start gap-3 border-b border-ink/10 p-5">
            <ClockCounterClockwise aria-hidden className="mt-1.5 size-5 text-ink/65" />
            <div className="min-w-0 flex-1">
              <Dialog.Title className={`${serif} text-2xl leading-tight`}>{t.history}</Dialog.Title>
              <p className="truncate text-sm text-ink/65">{last?.title}</p>
            </div>
            <Dialog.Close className="rounded-full px-3 py-1.5 text-sm text-ink/65 transition hover:bg-ink/5 hover:text-ink pointer-coarse:min-h-11">{t.close}</Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {failed ? (
              <p role="alert" className="flex items-start gap-1.5 p-3 text-sm text-error-text">
                <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />
                {failed}
              </p>
            ) : !versions ? (
              <RowsSkeleton count={4} />
            ) : (
              <ol>
                {versions.map((v, i) => (
                  <li
                    key={v.version}
                    style={{ transitionDelay: `${Math.min(i, 10) * 30}ms` }}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition duration-300 ease-out hover:bg-paper/60 motion-reduce:transition-none starting:opacity-0"
                  >
                    <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${i === 0 ? "bg-accent-deep" : "bg-ink/25"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium">
                        {t.version(v.version)}
                        {i === 0 && <span className="ml-2 rounded-full bg-accent/[0.12] px-2 py-0.5 text-[11px] font-medium text-accent-text">{t.current}</span>}
                      </p>
                      <p className="text-[13px] text-ink/65">
                        {at(lang).format(new Date(v.created_at))} · {templateName(v.template)}
                      </p>
                    </div>
                    {i > 0 && (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => restore(v.version)}
                        className="shrink-0 rounded-full px-3 py-1.5 text-sm font-medium text-accent-text ring-1 ring-accent/30 transition hover:bg-accent/5 active:scale-[0.97] disabled:opacity-50 pointer-coarse:min-h-11"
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
        toast(e instanceof ApiError && e.status === 429 ? t.threeEmails : say(e), { tone: "error" });
      },
    );
  };
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-accent/8 px-4 py-3 ring-1 ring-accent/20 transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0">
        <p className="mr-auto min-w-0 text-sm text-ink/80">
          <span className="font-medium text-ink">{t.confirm}</span> {t.sentLink[0]}
          <span className="break-all">{email}</span>
          {t.sentLink[1]}
        </p>
        {state === "sent" ? (
          <span className="text-sm text-success-text">{t.sentCheck}</span>
        ) : (
          <button type="button" disabled={state === "busy"} onClick={resend} className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-accent-text ring-1 ring-accent/30 transition hover:bg-accent/10 active:scale-[0.97] disabled:opacity-60 pointer-coarse:min-h-11">
            {state === "busy" ? t.sending : t.sendAgain}
          </button>
        )}
      </div>
    </div>
  );
}
