"use client";

import { useEffect, useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDots, CaretLeft, CaretRight, Plus } from "@/components/icons";
import { say, type CalendarEvent } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { usePath } from "@/lib/path";
import type { Posting } from "../app/data";
import { fromToday } from "../jobs/sent";
import { useLang } from "../lang";
import { Logo, PageHeader, day as shortDay, item, primary, secondary } from "../resumes/shared";
import { dismissFollowUp, useCalendar, useJobs, useJobsError } from "../resumes/store";
import { CalendarBones } from "../skeletons";
import { toast } from "../toast";
import { addMonths, dayOf, weeksOf } from "./days";
import { EventView } from "./event";
import { EventForm, isBehind, kindIcon, kindName, kindTile, sayDay, sayTime, type FormStart } from "./parts";
import { Subscribe } from "./subscribe";

const text = copy({
  en: {
    title: "Calendar",
    add: "Add",
    event: "event",
    connect: "Use in your calendar",
    today: "Today",
    previous: "Previous month",
    next: "Next month",
    addOn: (d: string) => `Add an event on ${d}`,
    applied: (n: number) => `${n} applied`,
    appliedOn: (n: number, d: string) => `${n} applied on ${d}`,
    nothing: (m: string) => `Nothing in ${m}.`,
    nothingToday: "Nothing today",
    earlier: (n: number) => (n === 1 ? "Show 1 earlier day" : `Show ${n} earlier days`),
    emptyTitle: "Walk into every interview prepared",
    empty: "Add an interview to a job you saved. On the day, open it here to see the job, your notes and the exact resume you sent.",
    emptyJobs: "Save the job first, then add its interview here. On the day, open it to see the job, your notes and the exact resume you sent.",
    saveJob: "Save a job",
    followTitle: "Worth a follow-up",
    follow: "A week or more since you applied, and nothing new.",
    appliedDay: (d: string) => `Applied ${d}`,
    addFollow: "Add a follow-up",
    dismiss: "Dismiss",
    dismissFor: (c: string) => `Dismiss the follow-up for ${c}`,
    more: (n: number) => `Show ${n} more`,
  },
  "pt-BR": {
    title: "Calendário",
    add: "Adicionar",
    event: "evento",
    connect: "Usar no seu calendário",
    today: "Hoje",
    previous: "Mês anterior",
    next: "Próximo mês",
    addOn: (d: string) => `Adicionar um evento em ${d}`,
    applied: (n: number) => (n === 1 ? "1 candidatura" : `${n} candidaturas`),
    appliedOn: (n: number, d: string) => `${n === 1 ? "1 candidatura" : `${n} candidaturas`} em ${d}`,
    nothing: (m: string) => `Nada em ${m}.`,
    nothingToday: "Nada hoje",
    earlier: (n: number) => (n === 1 ? "Mostrar 1 dia anterior" : `Mostrar ${n} dias anteriores`),
    emptyTitle: "Chegue a cada entrevista sabendo o que enviou",
    empty: "Adicione uma entrevista a uma vaga salva. No dia, abra aqui para ver a vaga, suas anotações e o currículo exato que você enviou.",
    emptyJobs: "Salve a vaga e depois adicione a entrevista aqui. No dia, abra para ver a vaga, suas anotações e o currículo exato que você enviou.",
    saveJob: "Salvar uma vaga",
    followTitle: "Vale retomar o contato",
    follow: "Uma semana ou mais desde a candidatura, e nenhuma novidade.",
    appliedDay: (d: string) => `Candidatura em ${d}`,
    addFollow: "Adicionar acompanhamento",
    dismiss: "Dispensar",
    dismissFor: (c: string) => `Dispensar o acompanhamento de ${c}`,
    more: (n: number) => `Mostrar mais ${n}`,
  },
});

type Day = { events: { e: CalendarEvent; j: Posting }[]; applied: Posting[] };
const FEW = 2;
const round = "grid size-10 place-items-center rounded-full text-ink/70 transition duration-150 hover:bg-ink/[0.06] hover:text-ink active:scale-95 pointer-coarse:size-11";

// The person's own dates: a month from lg, the month's days as a list on a phone. Interviews and the rest are chips
// that open the job, its notes and the resume that was sent; the days they applied on are a quiet line under them.
export function Calendar() {
  const lang = useLang();
  const t = text[lang];
  const { data, error } = useCalendar();
  const jobs = useJobs();
  const jobsError = useJobsError();
  const failed = error ?? jobsError;
  const router = useRouter();
  const path = usePath();
  const id = useSearchParams().get("event");
  const today = fromToday();

  const [picked, setPicked] = useState<{ month: string; turn: "left" | "right" | "" }>();
  const [form, setForm] = useState<{ open: boolean; start: FormStart; n: number }>({ open: false, start: {}, n: 0 });
  const [connecting, setConnecting] = useState(false);

  const found = data?.events.find((e) => e.public_id === id);
  const opened = found && jobs?.find((j) => j.id === found.job_posting_id);
  // the event stays in the dialog while it closes
  const [last, setLast] = useState<{ e: CalendarEvent; j: Posting }>();
  if (found && opened && (last?.e !== found || last.j !== opened)) setLast({ e: found, j: opened });
  // an event that isn't here (deleted, or a bad link) opens nothing and leaves the URL
  const missing = !!id && !!data && !found;
  useEffect(() => {
    if (missing) router.replace(path, { scroll: false });
  }, [missing, path, router]);
  // opened here, closing goes Back; opened from a link, it drops ?event
  const pushed = useRef(false);
  const view = (e: CalendarEvent) => {
    pushed.current = true;
    router.push(`${path}?event=${e.public_id}`, { scroll: false });
  };
  const unview = () => {
    if (pushed.current) router.back();
    else router.replace(path, { scroll: false });
    pushed.current = false;
  };
  const openForm = (start: FormStart) => setForm((f) => ({ open: true, start, n: f.n + 1 }));
  // where it landed; an interview opens, since its job may have to move
  const landed = (e: CalendarEvent) => {
    setPicked({ month: dayOf(e).slice(0, 7), turn: "" });
    const j = jobs?.find((x) => x.id === e.job_posting_id);
    if (!id && e.kind === "interview" && j && isBehind(j)) view(e);
  };

  const month = picked?.month ?? (found ? dayOf(found) : today).slice(0, 7);
  const turn = (n: number) => setPicked({ month: addMonths(month, n), turn: n > 0 ? "right" : "left" });
  const monthName = sayDay(`${month}-01`, { month: "long", year: "numeric" });

  const days = new Map<string, Day>();
  const on = (d: string) => days.get(d) ?? days.set(d, { events: [], applied: [] }).get(d)!;
  const byId = new Map(jobs?.map((j) => [j.id, j]));
  for (const e of data?.events ?? []) {
    const j = byId.get(e.job_posting_id);
    if (j) on(dayOf(e)).events.push({ e, j });
  }
  for (const j of jobs ?? []) if (j.applied) on(j.applied).applied.push(j);

  const body = () => {
    if (failed)
      return (
        <p role="alert" className="text-[14px] text-error-text">
          {say(failed)}
        </p>
      );
    if (!data || !jobs) return <CalendarBones />;
    const ups = data.follow_ups.flatMap((x) => byId.get(x) ?? []);
    const motion = `animate-in fade-in duration-300 ease-out motion-reduce:animate-none ${picked?.turn === "right" ? "slide-in-from-right-3" : picked?.turn === "left" ? "slide-in-from-left-3" : ""}`;
    return (
      <>
        {!data.events.length && (
          <section className="mb-8 rounded-2xl bg-ink/[0.035] p-6 sm:p-8">
            <h2 className="font-heading max-w-[24ch] text-[26px] leading-tight tracking-[-0.015em]">{t.emptyTitle}</h2>
            <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-ink/70">{jobs.length ? t.empty : t.emptyJobs}</p>
            {!jobs.length && (
              <Link href="/jobs?save=1" className={`${primary} mt-5`}>
                <Plus aria-hidden weight="bold" className="size-4" />
                {t.saveJob}
              </Link>
            )}
          </section>
        )}
        {ups.length > 0 && <FollowUps jobs={ups} onAdd={(j) => openForm({ job: j.id, kind: "follow_up", day: today })} />}
        <div className="flex items-center gap-1">
          <h2 aria-live="polite" className="font-heading mr-auto text-[22px] leading-tight tracking-[-0.01em] first-letter:uppercase">
            {monthName}
          </h2>
          <button type="button" onClick={() => setPicked({ month: today.slice(0, 7), turn: month < today ? "right" : "left" })} disabled={month === today.slice(0, 7)} className="h-10 rounded-full px-3.5 text-[14px] font-medium text-ink/80 transition duration-150 hover:bg-ink/[0.06] hover:text-ink disabled:invisible pointer-coarse:h-11">
            {t.today}
          </button>
          <button type="button" aria-label={t.previous} title={t.previous} onClick={() => turn(-1)} className={round}>
            <CaretLeft aria-hidden className="size-[18px]" />
          </button>
          <button type="button" aria-label={t.next} title={t.next} onClick={() => turn(1)} className={`${round} -mr-2`}>
            <CaretRight aria-hidden className="size-[18px]" />
          </button>
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl shadow-card max-lg:hidden">
          <Month key={month} {...{ month, today, days, motion }} onView={view} onAdd={(d) => openForm({ day: d })} />
        </div>
        <div className="mt-3 lg:hidden">
          <Days key={month} {...{ month, today, days, motion, monthName }} onView={view} />
        </div>
      </>
    );
  };

  return (
    <>
      <PageHeader title={t.title}>
        <button type="button" onClick={() => setConnecting(true)} className={`${secondary} max-sm:w-10 max-sm:px-0! pointer-coarse:max-sm:w-11`}>
          <CalendarDots aria-hidden className="size-[18px]" />
          <span className="max-sm:sr-only">{t.connect}</span>
        </button>
        {!!jobs?.length && (
          <button type="button" onClick={() => openForm({})} className={primary}>
            <Plus aria-hidden weight="bold" className="size-4" />
            <span>
              {t.add} <span className="max-sm:sr-only">{t.event}</span>
            </span>
          </button>
        )}
      </PageHeader>
      <div className={`mx-auto max-w-6xl flex-col px-5 pb-20 pt-6 max-lg:flex sm:px-8 ${data && jobs ? "arrive" : ""}`}>{body()}</div>
      {last && <EventView open={!!opened} e={last.e} j={last.j} onClose={unview} onEdit={() => openForm({ event: last.e })} />}
      <EventForm key={form.n} open={form.open} start={form.start} onClose={() => setForm((f) => ({ ...f, open: false }))} onSaved={landed} />
      <Subscribe open={connecting} on={!!data?.feed} onClose={() => setConnecting(false)} />
    </>
  );
}

const fullDay = (d: string) => sayDay(d, { weekday: "long", month: "long", day: "numeric" });

function Month({ month, today, days, motion, onView, onAdd }: { month: string; today: string; days: Map<string, Day>; motion: string; onView: (e: CalendarEvent) => void; onAdd: (day: string) => void }) {
  const t = text[useLang()];
  const weeks = weeksOf(month);
  return (
    <table className="w-full table-fixed border-collapse">
      <thead>
        <tr>
          {weeks[0].map((d) => (
            <th key={d} scope="col" abbr={sayDay(d, { weekday: "long" })} className="px-3 py-2.5 text-left text-[13px] font-normal text-ink/70 first-letter:uppercase">
              {sayDay(d, { weekday: "short" }).replace(".", "")}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className={motion}>
        {weeks.map((week) => (
          <tr key={week[0]} className="border-t border-ink/10">
            {week.map((d) => {
              const { events, applied } = days.get(d) ?? { events: [], applied: [] };
              const out = !d.startsWith(month);
              return (
                <td key={d} aria-current={d === today ? "date" : undefined} className={`group relative h-28 border-l border-ink/10 p-1.5 align-top transition-colors duration-200 first:border-l-0 hover:bg-ink/[0.02] ${out ? "bg-ink/[0.025]" : ""}`}>
                  {/* the whole cell adds an event on its day; what's in it lies on top */}
                  <button type="button" onClick={() => onAdd(d)} aria-label={t.addOn(fullDay(d))} className="flex w-full items-center justify-between rounded-lg text-[13px] tabular-nums after:absolute after:inset-0">
                    <span className={`grid size-7 place-items-center rounded-full ${d === today ? "bg-ink font-medium text-on-ink" : out ? "text-ink/65" : ""}`}>{Number(d.slice(8))}</span>
                    <Plus aria-hidden className="mr-1 size-3.5 text-ink/65 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                  </button>
                  {events.length > 0 && (
                    <ul className="mt-1 grid grid-cols-1 gap-1">
                      {events.map(({ e, j }) => (
                        <li key={e.public_id}>
                          <Chip e={e} j={j} onView={onView} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {applied.length > 0 && <Applied day={d} jobs={applied} />}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Chip({ e, j, onView }: { e: CalendarEvent; j: Posting; onView: (e: CalendarEvent) => void }) {
  const lang = useLang();
  const Kind = kindIcon[e.kind];
  return (
    <button
      type="button"
      data-event={e.public_id}
      onClick={() => onView(e)}
      title={`${kindName(e.kind, lang)}: ${j.company}, ${j.title}`}
      className={`relative z-10 block w-full rounded-lg px-2 py-1.5 text-left transition duration-200 ease-out hover:-translate-y-px hover:shadow-card active:scale-[0.98] starting:scale-95 starting:opacity-0 motion-reduce:transition-none ${kindTile(e.kind)}`}
    >
      <span className="flex items-center gap-1.5 text-[13px] font-medium leading-tight">
        <Kind aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate">{j.company}</span>
      </span>
      <span className="mt-0.5 block truncate text-[12px] leading-tight">
        {kindName(e.kind, lang)}
        {e.starts_at && <span className="whitespace-nowrap">, {sayTime(e)}</span>}
      </span>
    </button>
  );
}

// The jobs applied to on a day: a quiet line that lists them
function Applied({ day, jobs, className = "mt-1.5 px-1" }: { day: string; jobs: Posting[]; className?: string }) {
  const t = text[useLang()];
  return (
    <Popover.Root>
      <Popover.Trigger aria-label={t.appliedOn(jobs.length, fullDay(day))} className={`relative z-10 flex max-w-full items-center gap-1.5 rounded-md py-0.5 text-[12px] text-ink/70 transition duration-150 hover:text-ink data-popup-open:text-ink pointer-coarse:min-h-11 ${className}`}>
        <span className="flex shrink-0 gap-0.5">
          {jobs.slice(0, 2).map((j) => (
            <Logo key={j.id} p={j} className="size-4" />
          ))}
        </span>
        {/* a cell is too narrow for the word until xl */}
        <span className="hidden tabular-nums lg:max-xl:inline">{jobs.length}</span>
        <span className="truncate lg:max-xl:hidden">{t.applied(jobs.length)}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="z-40 outline-none">
          <Popover.Popup className="max-h-80 w-72 origin-(--transform-origin) overflow-y-auto rounded-xl bg-surface p-1 text-ink shadow-float outline-none transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="px-3 pb-1 pt-2 text-[13px] text-ink/70">{t.appliedOn(jobs.length, sayDay(day, { month: "long", day: "numeric" }))}</Popover.Title>
            {jobs.map((j) => (
              <Link key={j.id} href={`/jobs?job=${j.id}`} className={item}>
                <Logo p={j} className="size-6" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{j.company}</span>
                  <span className="block truncate text-[13px] text-ink/70">{j.title}</span>
                </span>
              </Link>
            ))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// The month on a phone: only the days with something on them, and today. This month opens on today, with the days
// before it folded.
function Days({ month, today, days, motion, monthName, onView }: { month: string; today: string; days: Map<string, Day>; motion: string; monthName: string; onView: (e: CalendarEvent) => void }) {
  const lang = useLang();
  const t = text[lang];
  const [all, setAll] = useState(false);
  const current = today.startsWith(month);
  const list = [...new Set([...days.keys(), today])].filter((d) => d.startsWith(month)).sort();
  const before = current ? list.filter((d) => d < today).length : 0;
  if (!list.length) return <p className={`rounded-2xl border border-dashed border-ink/15 px-5 py-8 text-center text-[14px] text-ink/70 ${motion}`}>{t.nothing(monthName)}</p>;
  return (
    <div className={motion}>
      {before > 0 && !all && (
        <button type="button" onClick={() => setAll(true)} className="mb-2 h-11 text-[14px] font-medium text-ink/75 transition hover:text-ink">
          {t.earlier(before)}
        </button>
      )}
      <ol className="divide-y divide-ink/10">
        {list.slice(all ? 0 : before).map((d) => {
          const { events, applied } = days.get(d) ?? { events: [], applied: [] };
          return (
            <li key={d} aria-current={d === today ? "date" : undefined} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-3 py-4 first:pt-2">
              <p className="text-center">
                <span className="sr-only">{d === today ? `${t.today}, ${fullDay(d)}` : fullDay(d)}</span>
                <span aria-hidden className="block text-[12px] text-ink/70">
                  {sayDay(d, { weekday: "short" }).replace(".", "")}
                </span>
                <span aria-hidden className={`mx-auto mt-0.5 grid size-9 place-items-center rounded-full text-[17px] tabular-nums ${d === today ? "bg-ink font-medium text-on-ink" : ""}`}>
                  {Number(d.slice(8))}
                </span>
              </p>
              <div className="grid grid-cols-1 content-center gap-2">
                {events.map(({ e, j }) => {
                  const Kind = kindIcon[e.kind];
                  return (
                    <button key={e.public_id} type="button" data-event={e.public_id} onClick={() => onView(e)} className={`flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition duration-200 active:scale-[0.98] ${kindTile(e.kind)}`}>
                      <Kind aria-hidden className="size-5 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">
                          {kindName(e.kind, lang)}: {j.company}
                        </span>
                        <span className="block truncate text-[13px] text-ink/75">{j.title}</span>
                      </span>
                      {e.starts_at && <span className="shrink-0 text-[14px] tabular-nums">{sayTime(e)}</span>}
                    </button>
                  );
                })}
                {applied.length > 0 && <Applied day={d} jobs={applied} className="text-[13px]" />}
                {!events.length && !applied.length && <p className="text-[14px] text-ink/70">{t.nothingToday}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// Jobs that went quiet: a follow-up offered on each, added or dismissed for good
function FollowUps({ jobs, onAdd }: { jobs: Posting[]; onAdd: (j: Posting) => void }) {
  const t = text[useLang()];
  const [all, setAll] = useState(false);
  return (
    <section className="rounded-2xl bg-ink/[0.035] p-4 max-lg:order-last max-lg:mt-6 sm:p-5 lg:mb-8">
      <h2 className="text-[15px] font-medium">{t.followTitle}</h2>
      <p className="mt-0.5 text-[13px] text-ink/70">{t.follow}</p>
      <ul className="mt-2 grid grid-cols-1 max-lg:divide-y max-lg:divide-ink/10 lg:grid-cols-2 lg:gap-x-10">
        {(all ? jobs : jobs.slice(0, FEW)).map((j) => (
          <li key={j.id} className="flex flex-wrap items-center gap-x-3 gap-y-2.5 py-2.5">
            <Logo p={j} className="size-8" />
            <p className="min-w-0 flex-1 basis-40">
              <span className="block truncate text-[14px] font-medium">
                {j.company}, {j.title}
              </span>
              <span className="block text-[13px] text-ink/70">{t.appliedDay(shortDay(j.applied!))}</span>
            </p>
            <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:pl-11">
              <button type="button" onClick={() => onAdd(j)} className={secondary}>
                {t.addFollow}
              </button>
              <button type="button" aria-label={t.dismissFor(j.company)} onClick={() => dismissFollowUp(j.id).catch((e) => toast(say(e), { tone: "error" }))} className="h-10 rounded-full px-3 text-[14px] text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11">
                {t.dismiss}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {!all && jobs.length > FEW && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 h-9 text-[14px] font-medium text-ink/75 transition hover:text-ink pointer-coarse:h-11">
          {t.more(jobs.length - FEW)}
        </button>
      )}
    </section>
  );
}
