"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { templates } from "../templates/data";
import { renderPdf, say } from "@/lib/api";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Briefcase,
  CaretDown,
  ClockCounterClockwise,
  FileText,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plus,
  PushPin,
  Rows,
  Sparkle,
  SquaresFour,
  Stack,
  WarningCircle,
  X,
  EnvelopeSimple,
  CheckCircle,
} from "@/components/icons";
import { ease, keepLast, useStill } from "@/components/site";
import type { Posting } from "../app/data";
import {
  deleteResume,
  duplicateResume,
  listVersions,
  prefetchResume,
  restoreVersion,
  useExperiences,
  useJobs,
  useMe,
  useResumes,
  useResumesError,
  type VersionSummary,
} from "./store";
import { master, type Saved } from "./data";
import {
  Logo,
  More,
  day,
  item,
  localDay,
  menuPanel,
  primary,
  secondary,
  tabButton,
  tabTrack,
  useMenu,
  useTailor,
} from "./shared";
import { ResumeSheet } from "./sheet";
import { CardsSkeleton, RowsSkeleton } from "../skeletons";
import { dismiss, toast } from "../toast";
import { ApiError, resendVerification } from "@/lib/auth";
import { copy, intl, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";
import { Pool } from "../(home)/backdrop";

const text = copy({
  en: {
    tabs: { all: "All", tailored: "Tailored", general: "General" },
    sorts: { edited: "Last edited", name: "Name" },
    ago: (days: number) =>
      days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`,
    greetings: [
      "Working late",
      "Good morning",
      "Good afternoon",
      "Good evening",
    ],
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
    builtFrom: (n: number) =>
      `Built from ${n === 1 ? "1 experience" : `${n} experiences`}`,
    addExperience: "Add your experience",
    everything: "Everything you've done",
    edited: (when: string) => `Edited ${when}`,
    newResume: "New resume",
    fromMaster: "From your master resume",
    fromMasterHint: "Everything you've done, to trim to the job",
    tailorSaved: "Tailor to a saved job",
    today: "Today",
    needYou: (n: number) =>
      n === 1 ? "1 job needs you" : `${n} jobs need you`,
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
    masterLead:
      "Everything you've done, in one place. Every new resume starts here.",
    noMatchHint: "Try another word, or clear the search to see them all.",
    noneYetHint: "Start one from your master resume and tailor it to a job.",
    clear: "Clear search",
    nextExperienceTitle: "Add what you've done",
    nextJobTitle: "Save a job you want",
  },
  "pt-BR": {
    tabs: { all: "Todos", tailored: "Adaptados", general: "Gerais" },
    sorts: { edited: "Editados por último", name: "Nome" },
    ago: (days: number) =>
      days <= 0 ? "hoje" : days === 1 ? "ontem" : `há ${days} dias`,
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
    builtFrom: (n: number) =>
      `Feito a partir de ${n === 1 ? "1 experiência" : `${n} experiências`}`,
    addExperience: "Adicione sua experiência",
    everything: "Tudo o que você já fez",
    edited: (when: string) => `Editado em ${when}`,
    newResume: "Novo currículo",
    fromMaster: "A partir do seu currículo mestre",
    fromMasterHint: "Tudo o que você já fez, para enxugar para a vaga",
    tailorSaved: "Adaptar a uma vaga salva",
    today: "Hoje",
    needYou: (n: number) =>
      n === 1 ? "1 vaga precisa de você" : `${n} vagas precisam de você`,
    allJobs: "Todas as vagas",
    send: (company: string) => `Envie seu currículo: ${company}`,
    tailorFor: (company: string) => `Adapte um currículo: ${company}`,
    saved: (ago: string) => `salva ${ago}`,
    tailor: "Adaptar",
    markSent: (company: string) =>
      `Marcar como enviado o currículo para ${company}`,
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
    masterLead:
      "Tudo o que você já fez, num lugar só. Todo currículo novo começa daqui.",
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
type Tab = "all" | "tailored" | "general";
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
const longDate = (lang: Lang) =>
  new Intl.DateTimeFormat(intl[lang], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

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
  const shown = list
    // the master shows on every tab: everything else comes from it
    .filter(
      (r) =>
        (tab === "all" ||
          r.id === master.id ||
          (tab === "tailored") === !!r.job) &&
        title(r).toLowerCase().includes(q),
    )
    .sort(
      (a, b) =>
        Number(b.id === master.id) - Number(a.id === master.id) ||
        (sort === "name"
          ? title(a).localeCompare(title(b), intl[lang])
          : b.updated.localeCompare(a.updated)),
    );
  const waiting = postings.filter((p) => !list.some((r) => r.job === p.id));
  // Today: what each job needs next. A tailored resume not sent yet comes before one still to write, oldest first.
  const today: { p: Posting; step: "send" | "tailor" }[] = [
    ...postings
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
    <div data-menu className="relative shrink-0">
      <More
        label={t.more(title(r))}
        open={menu === r.id}
        onClick={() => setMenu(menu === r.id ? null : r.id)}
      />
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
              <button
                type="button"
                onClick={() => download(r)}
                className={item}
              >
                {t.downloadPdf}
              </button>
              <button
                type="button"
                onClick={() => duplicate(r)}
                className={item}
              >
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
                className={`${item} text-error-text hover:text-error-text`}
              >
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
          <Link
            href="/settings/experience"
            className={
              experiences.length
                ? "transition hover:text-ink"
                : "font-medium text-accent-text"
            }
          >
            {experiences.length
              ? t.builtFrom(experiences.length)
              : t.addExperience}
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

  const sheetCard = (r: Saved, className = "") => (
    // the preview is a picture of the resume; the link lies over it, empty, so its name is only "Open <title>"
    // and the sheet's tiny text never mixes into it (axe label-content-name-mismatch)
    <div className={`relative ${className}`}>
      <div
        aria-hidden
        data-resume-card={r.id}
        style={
          {
            viewTransitionName: `resume-${r.id}`,
            viewTransitionClass: "resume",
          } as CSSProperties
        }
        className={`relative aspect-[8.5/11] overflow-hidden rounded-xl bg-white transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-float motion-reduce:group-hover:translate-y-0 ${fresh === r.id ? "ring-2 ring-accent-deep" : "shadow-card"}`}
      >
        <ResumeSheet r={r} />
        {fresh === r.id && (
          <span className="absolute right-2 top-2 z-10 rounded-full bg-accent-deep px-2 py-0.5 text-[12px] font-medium text-white transition duration-300 motion-reduce:transition-none starting:scale-50 starting:opacity-0">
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

  return (
    <>
      {/* the greeting over the landing's water, faint and without a frame: the pool shows through the top of the
          page and melts into the paper under the name */}
      <div className="relative isolate">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[300px] opacity-35 [mask-image:linear-gradient(to_bottom,black_30%,transparent)] [[data-theme=dark]_&]:opacity-60">
          <Pool />
        </div>
        <div className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 lg:pt-16">
          <header className="flex flex-wrap items-end gap-x-4 gap-y-5">
            <div className="mr-auto min-w-0">
              <p className="text-[13px] text-ink/70">
                {longDate(lang).format(new Date())}
              </p>
              <h1 className="font-heading mt-1.5 max-w-[22ch] text-[34px] leading-[1.05] tracking-[-0.02em] sm:text-[46px]">
                {greeting(lang)}
                {me ? `, ${me.name.split(" ")[0]}` : ""}
              </h1>
            </div>
            <div data-menu className="relative shrink-0">
              <button
                type="button"
                aria-expanded={menu === "new"}
                onClick={() => setMenu(menu === "new" ? null : "new")}
                className={primary}
              >
                <Plus aria-hidden weight="bold" className="size-4" />
                {t.newResume}
                <CaretDown
                  aria-hidden
                  className={`size-3.5 opacity-80 transition-transform duration-200 ${menu === "new" ? "rotate-180" : ""}`}
                />
              </button>
              {menu === "new" && (
                <div
                  className={`${menuPanel} z-40 w-[min(20rem,calc(100vw-2.5rem))] p-1.5`}
                >
                  <button
                    type="button"
                    onClick={() => create()}
                    className={`${item} items-start`}
                  >
                    <FileText
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-ink/65"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">
                        {t.fromMaster}
                      </span>
                      <span className="block text-[13px] text-ink/70">
                        {t.fromMasterHint}
                      </span>
                    </span>
                  </button>
                  {postings.length > 0 && (
                    <>
                      <div className="mx-2 my-1.5 h-px bg-ink/10" />
                      <p className="px-3 pb-1 pt-1 text-[13px] text-ink/70">
                        {t.tailorSaved}
                      </p>
                    </>
                  )}
                  <div className="max-h-64 overflow-y-auto">
                    {postings.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => create(p)}
                        className={item}
                      >
                        <Logo p={p} className="size-5" />
                        <span className="min-w-0 truncate">
                          {p.company} · {p.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </header>
        </div>
      </div>

      {me && !me.email_verified && <Unverified email={me.email} />}

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
        {today.length > 0 && (
          <section aria-labelledby="today-h" className="mb-14">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="today-h" className="text-[15px] font-medium">
                {t.today}{" "}
                <span className="font-normal text-ink/70">
                  · {t.needYou(today.length)}
                </span>
              </h2>
              <Link
                href="/jobs"
                className="group inline-flex shrink-0 items-center gap-1 rounded-full text-[14px] text-ink/70 transition hover:text-ink"
              >
                {t.allJobs}
                <ArrowRight
                  aria-hidden
                  className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </Link>
            </div>
            {/* the four that have waited longest (two on a phone); the rest are on /jobs */}
            <ul className="mt-4 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
              {today.slice(0, 4).map(({ p, step }, i) => (
                <motion.li
                  key={p.id}
                  {...motionItem(i)}
                  className={`flex items-center gap-3.5 px-4 py-3.5 ${i >= 2 ? "max-sm:hidden" : ""}`}
                >
                  <Logo p={p} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">
                      {step === "send"
                        ? t.send(p.company)
                        : t.tailorFor(p.company)}
                    </p>
                    <p className="truncate text-[13px] text-ink/70">
                      <Link
                        href={`/jobs?job=${p.id}`}
                        className="transition hover:text-ink hover:underline"
                      >
                        {p.title}
                      </Link>{" "}
                      · {t.saved(ago(p.saved, lang))}
                    </p>
                  </div>
                  {step === "tailor" ? (
                    <button
                      type="button"
                      onClick={() => create(p)}
                      aria-label={t.tailorFor(p.company)}
                      className={`${primary} max-sm:w-11 max-sm:px-0`}
                    >
                      <Sparkle aria-hidden weight="fill" className="size-4" />
                      <span className="max-sm:hidden">{t.tailor}</span>
                    </button>
                  ) : (
                    <Link
                      href={`/jobs?job=${p.id}`}
                      aria-label={t.markSent(p.company)}
                      className={`${secondary} max-sm:w-11 max-sm:px-0`}
                    >
                      <PaperPlaneTilt aria-hidden className="size-4" />
                      <span className="max-sm:hidden">{t.markAsSent}</span>
                    </Link>
                  )}
                </motion.li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="resumes-h">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="resumes-h" className="mr-auto text-[15px] font-medium">
              {t.resumes}{" "}
              {!loading && (
                <span className="font-normal tabular-nums text-ink/70">
                  · {list.length}
                </span>
              )}
            </h2>
            <div
              role="search"
              className="flex h-9 items-center gap-2 rounded-full bg-surface px-3 shadow-card transition focus-within:ring-2 focus-within:ring-accent-text max-sm:order-last max-sm:w-full pointer-coarse:h-11"
            >
              <MagnifyingGlass
                aria-hidden
                className="size-4 shrink-0 text-ink/65"
              />
              <label htmlFor="resume-search" className="sr-only">
                {t.search}
              </label>
              <input
                id="resume-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                className="w-40 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/50 sm:text-[14px] [&::-webkit-search-cancel-button]:hidden"
              />
            </div>
            <div role="group" aria-label={t.show} className={tabTrack}>
              {Object.entries(t.tabs).map(([k, v]) => (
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
            <div className="relative">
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
            <div role="group" aria-label={t.view} className={tabTrack}>
              {(["grid", "list"] as Layout[]).map((k) => {
                const Icon = k === "grid" ? SquaresFour : Rows;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={layout === k}
                    aria-label={k === "grid" ? t.grid : t.list}
                    title={k === "grid" ? t.grid : t.list}
                    onClick={() => setLayout(k)}
                    className={`${tabButton(layout === k)} px-2.5!`}
                  >
                    <Icon
                      aria-hidden
                      weight={layout === k ? "fill" : "regular"}
                      className="size-4"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            failed ? (
              <p
                role="alert"
                className="mt-8 flex items-start gap-2 text-[14px] text-error-text"
              >
                <WarningCircle
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-error"
                />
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={still ? { duration: 0 } : { duration: 0.4, ease }}
              className="mt-6 rounded-2xl border border-dashed border-ink/15 px-6 py-16"
            >
              <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">
                {q ? t.noMatch : t.noneYet}
              </p>
              <p className="mt-2 max-w-[44ch] text-[14px] text-ink/70">
                {q ? t.noMatchHint : t.noneYetHint}
              </p>
              <button
                type="button"
                onClick={() => (q ? setQuery("") : create())}
                className={`${secondary} mt-5`}
              >
                {q ? t.clear : t.start}
              </button>
            </motion.div>
          ) : layout === "list" ? (
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={still ? { duration: 0 } : { duration: 0.35 }}
              className="mt-6 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card"
            >
              <AnimatePresence initial={false}>
                {shown.map((r, i) => {
                  const p = r.job
                    ? postings.find((x) => x.id === r.job)
                    : undefined;
                  return (
                    <motion.li
                      key={r.id}
                      {...motionItem(i)}
                      className={`group relative flex items-center gap-4 px-3 py-2.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.02] ${menu === r.id ? "z-20" : ""}`}
                    >
                      <Link
                        href={`/resumes/${r.id}`}
                        onPointerEnter={() => prefetchResume(r.id)}
                        aria-label={t.openTitle(title(r))}
                        className="relative aspect-[8.5/11] w-11 shrink-0 overflow-hidden rounded-md shadow-card"
                      >
                        <ResumeSheet r={r} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2">
                          <Link
                            href={`/resumes/${r.id}`}
                            className="truncate text-[15px] font-medium transition hover:text-accent-text"
                          >
                            {title(r)}
                          </Link>
                          {r.id === master.id && <MasterTag label={t.master} />}
                        </p>
                        <p className="truncate text-[13px] text-ink/70">
                          {meta(r)}
                        </p>
                      </div>
                      {p && (
                        <Link
                          href={`/jobs?job=${p.id}`}
                          className="flex min-w-0 max-w-[16rem] items-center gap-2 text-[13px] text-ink/70 transition hover:text-ink max-md:hidden"
                        >
                          <Logo p={p} className="size-5" />
                          <span className="truncate">
                            {p.company}
                            {p.sent === r.id && p.applied
                              ? t.sent(day(p.applied))
                              : ""}
                          </span>
                        </Link>
                      )}
                      {resumeMenu(r, p)}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((r, i) => {
                  const p = r.job
                    ? postings.find((x) => x.id === r.job)
                    : undefined;
                  // the master leads: its page beside what it's built from, across two columns
                  if (r.id === master.id)
                    return (
                      <motion.li
                        key={r.id}
                        {...motionItem(i)}
                        className={`group relative col-span-2 grid grid-cols-2 gap-x-4 rounded-2xl bg-shallows p-3 sm:gap-x-6 sm:p-4 ${menu === r.id ? "z-20" : ""}`}
                      >
                        {sheetCard(r)}
                        <div className="flex min-w-0 flex-col py-1">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <MasterTag label={t.master} />
                              <h3 className="font-heading mt-3 text-[20px] leading-tight tracking-[-0.01em] sm:text-[26px]">
                                {keepLast(title(r))}
                              </h3>
                            </div>
                            {resumeMenu(r)}
                          </div>
                          <p className="mt-2 max-w-[30ch] text-[13px] leading-snug text-ink/70 max-sm:hidden sm:text-[14px]">
                            {t.masterLead}
                          </p>
                          <p className="mt-auto pt-4 text-[13px] text-ink/70">
                            {meta(r)}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Link
                              href={`/resumes/${r.id}`}
                              onPointerEnter={() => prefetchResume(r.id)}
                              className={`${secondary} relative z-30 max-sm:h-11 max-sm:px-3.5`}
                            >
                              {t.open}
                            </Link>
                          </div>
                        </div>
                      </motion.li>
                    );
                  return (
                    <motion.li
                      key={r.id}
                      {...motionItem(i)}
                      className={`group relative ${menu === r.id ? "z-20" : ""}`}
                    >
                      {sheetCard(r)}
                      <div className="mt-3 flex items-start gap-2.5 px-0.5">
                        {p && <Logo p={p} className="mt-0.5 size-6" />}
                        <div className="min-w-0 flex-1">
                          <h3
                            className="truncate text-[15px] font-medium"
                            title={title(r)}
                          >
                            {/* the sheet's link is the one keyboards and screen readers get; this one is for the pointer */}
                            <Link href={`/resumes/${r.id}`} tabIndex={-1} aria-hidden onPointerEnter={() => prefetchResume(r.id)} className="hover:underline underline-offset-2">
                              {title(r)}
                            </Link>
                          </h3>
                          <p className="mt-0.5 truncate text-[13px] text-ink/70">
                            {meta(r)}
                          </p>
                          {p && (
                            <Link
                              href={`/jobs?job=${p.id}`}
                              className="block truncate text-[13px] text-ink/70 transition hover:text-ink pointer-coarse:py-2.5"
                              title={t.jobAt(p.title, p.company)}
                            >
                              {t.forJob(p.company, p.title)}
                              {p.sent === r.id &&
                                p.applied &&
                                t.sent(day(p.applied))}
                            </Link>
                          )}
                        </div>
                        {resumeMenu(r, p)}
                      </div>
                    </motion.li>
                  );
                })}
                {next && (
                  <motion.li
                    key="next"
                    {...motionItem(shown.length)}
                    className="flex aspect-[8.5/11] flex-col rounded-xl border border-dashed border-ink/20 p-4 max-sm:col-span-2 max-sm:aspect-auto"
                  >
                    {next === "experience" ? (
                      <Stack
                        aria-hidden
                        weight="duotone"
                        className="size-6 text-accent-text"
                      />
                    ) : (
                      <Briefcase
                        aria-hidden
                        weight="duotone"
                        className="size-6 text-accent-text"
                      />
                    )}
                    <p className="font-heading mt-auto text-[19px] leading-tight tracking-[-0.01em] max-sm:mt-4">
                      {next === "experience"
                        ? t.nextExperienceTitle
                        : t.nextJobTitle}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-snug text-ink/70">
                      {next === "experience" ? t.nextExperience : t.nextJob}
                    </p>
                    <Link
                      href={
                        next === "experience"
                          ? "/settings/experience"
                          : "/jobs?save=1"
                      }
                      className={`${primary} mt-4 self-start`}
                    >
                      {next === "experience"
                        ? t.addExperienceButton
                        : t.saveJob}
                    </Link>
                  </motion.li>
                )}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
      <History r={showing} onClose={() => setShowing(null)} />
    </>
  );
}

// the master's tag: an ink chip with a pin, the same on the card, the row and in the editor's words
function MasterTag({ label }: { label: string }) {
  return (
    <span
      data-theme="light"
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[12px] font-medium text-on-ink"
    >
      <PushPin aria-hidden weight="fill" className="size-3" />
      {label}
    </span>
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
