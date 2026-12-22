"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { CalendarBlank, CaretRight, ChatsCircle, Flag, PaperPlaneTilt, Plus, WarningCircle, type Icon } from "@/components/icons";
import { say, type CalendarEvent, type EventKind } from "@/lib/api";
import { copy, intl, pageLang, type Lang } from "@/lib/i18n";
import type { Posting } from "../app/data";
import { FieldError, input } from "../(auth)/form";
import { fromToday, latest, tailored } from "../jobs/sent";
import { useLang } from "../lang";
import { primary, secondary } from "../resumes/shared";
import { addEvent, applied, updateEvent, updateJob, useCalendar, useJobs, usePast, useResumes } from "../resumes/store";
import { toast } from "../toast";
import { dayOf, isAhead, timeOf, toMoment } from "./days";

const text = copy({
  en: {
    kinds: { interview: "Interview", follow_up: "Follow-up", deadline: "Deadline", other: "Event" },
    add: "Add to your calendar",
    edit: "Edit event",
    kind: "What is it",
    job: "Job",
    pickJob: "Pick the job it's for.",
    day: "Day",
    pickDay: "Pick a day.",
    time: "Time",
    optional: "(optional)",
    zone: (z: string) => `In your time zone, ${z}. Leave the time empty for all day.`,
    length: "Length",
    noLength: "Not sure",
    minutes: (n: number) => (n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60}` : `${n / 60} h`),
    place: "Place or link",
    placeHint: "The call's link or an address",
    note: "Note",
    noteHint: "Who you'll talk to, what to prepare",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving…",
    saved: "Saved to your calendar",
    calendar: "Calendar",
    addHere: "Add an interview or a date",
    prepare: "Prepare for the interview",
    offer: "This job is still in Applied.",
    offerSaved: "This job is still in Saved. Moving it also marks it as applied today.",
    move: "Move to Interviewing",
    moved: "Moved to Interviewing",
    undo: "Undo",
  },
  "pt-BR": {
    kinds: { interview: "Entrevista", follow_up: "Acompanhamento", deadline: "Prazo", other: "Evento" },
    add: "Adicionar ao calendário",
    edit: "Editar evento",
    kind: "O que é",
    job: "Vaga",
    pickJob: "Escolha de qual vaga é.",
    day: "Dia",
    pickDay: "Escolha um dia.",
    time: "Horário",
    optional: "(opcional)",
    zone: (z: string) => `No seu fuso, ${z}. Sem horário, vale o dia todo.`,
    length: "Duração",
    noLength: "Não sei",
    minutes: (n: number) => (n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60}` : `${n / 60} h`),
    place: "Local ou link",
    placeHint: "O link da chamada ou um endereço",
    note: "Nota",
    noteHint: "Com quem você vai falar, o que preparar",
    cancel: "Cancelar",
    save: "Salvar",
    saving: "Salvando…",
    saved: "Salvo no seu calendário",
    calendar: "Calendário",
    addHere: "Adicionar uma entrevista ou data",
    prepare: "Preparar para a entrevista",
    offer: "Esta vaga ainda está em Candidatura enviada.",
    offerSaved: "Esta vaga ainda está nas salvas. Ao mover, a candidatura fica registrada com a data de hoje.",
    move: "Mover para Em entrevista",
    moved: "Vaga movida para Em entrevista",
    undo: "Desfazer",
  },
});

export const kindIcon: Record<EventKind, Icon> = { interview: ChatsCircle, follow_up: PaperPlaneTilt, deadline: Flag, other: CalendarBlank };
// interviews carry the accent; the rest stay ink, told apart by icon and word
export const kindTile = (k: EventKind) => (k === "interview" ? "bg-tint text-accent-text" : "bg-ink/[0.05] text-ink/80");
export const kindName = (k: EventKind, lang: Lang) => text[lang].kinds[k];

const format = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl[pageLang()], o);
// a YYYY-MM-DD day, or a month, in words
export const sayDay = (day: string, o: Intl.DateTimeFormatOptions) => format({ ...o, timeZone: "UTC" }).format(new Date(day));
export const sayTime = (e: CalendarEvent) => (e.starts_at ? format({ hour: "numeric", minute: "2-digit" }).format(new Date(e.starts_at)) : "");
// "Thursday, December 24, 2:00 – 2:45 PM"
export function sayWhen(e: CalendarEvent, weekday: "long" | "short" = "long") {
  const o = { weekday, month: weekday, day: "numeric" } as const;
  if (!e.starts_at) return sayDay(e.day!, o);
  const f = format({ ...o, hour: "numeric", minute: "2-digit" });
  const start = new Date(e.starts_at);
  return e.minutes ? f.formatRange(start, new Date(start.getTime() + e.minutes * 60_000)) : f.format(start);
}
// "today", "in 3 days"
export const sayFromNow = (day: string) => new Intl.RelativeTimeFormat(intl[pageLang()], { numeric: "auto" }).format(Math.round((Date.parse(day) - Date.parse(fromToday())) / 86_400_000), "day");
const zoneName = () => format({ timeZoneName: "longGeneric" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value ?? "";

// a job that has an interview while its stage says it hasn't got that far
export const isBehind = (j: Posting) => !j.stage || j.stage === "saved" || j.stage === "applied";

export type FormStart = { event?: CalendarEvent; job?: string; day?: string; kind?: EventKind };

// Adding an event to a job, or editing one. Without a time it's all day; with one it's a moment, typed in this
// device's time zone. The job is asked for only when nothing says which.
export function EventForm({ open, start, onClose, onSaved }: { open: boolean; start: FormStart; onClose: () => void; onSaved?: (e: CalendarEvent) => void }) {
  const lang = useLang();
  const t = text[lang];
  const { event } = start;
  const every = useJobs() ?? [];
  const past = usePast();
  const known = every.find((j) => j.id === (event?.job_posting_id ?? start.job));
  const [v, setV] = useState({
    kind: event?.kind ?? start.kind ?? "interview",
    job: known?.id ?? "",
    day: event ? dayOf(event) : (start.day ?? ""),
    time: event ? timeOf(event) : "",
    minutes: event?.minutes ? String(event.minutes) : "",
    place: event?.place ?? "",
    note: event?.note ?? "",
  });
  const [errors, setErrors] = useState<{ job?: string; day?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const id = useId();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV((o) => ({ ...o, [k]: e.target.value }));
    setErrors((o) => ({ ...o, [k]: undefined }));
  };
  const lengths = [...new Set([15, 30, 45, 60, 90, 120, ...(event?.minutes ? [event.minutes] : [])])].sort((a, b) => a - b);
  const save = async (form: HTMLFormElement) => {
    const found = { ...(v.job ? {} : { job: t.pickJob }), ...(v.day ? {} : { day: t.pickDay }) };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return (form.elements.namedItem(first) as HTMLElement).focus();
    setBusy(true);
    setFailed("");
    const fields = {
      kind: v.kind,
      day: v.time ? null : v.day,
      starts_at: v.time ? toMoment(v.day, v.time) : null,
      minutes: v.time && v.minutes ? Number(v.minutes) : null,
      place: v.place.trim() || null,
      note: v.note.trim() || null,
    };
    try {
      const saved = event ? await updateEvent(event.public_id, fields) : await addEvent(v.job, fields);
      onClose();
      toast(t.saved);
      onSaved?.(saved);
    } catch (e) {
      setFailed(say(e));
    }
    setBusy(false);
  };
  const optional = <span className="font-normal text-ink/70">{t.optional}</span>;
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-surface p-5 text-ink shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none sm:p-7">
          <Dialog.Title className="font-heading text-[26px] leading-tight tracking-[-0.015em]">{event ? t.edit : t.add}</Dialog.Title>
          {known && (
            <Dialog.Description className="mt-1.5 break-words text-[14px] text-ink/70">
              {known.company}, {known.title}
            </Dialog.Description>
          )}
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save(e.currentTarget);
            }}
            className="mt-5 grid gap-4"
          >
            <fieldset>
              <legend className="text-sm font-medium">{t.kind}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(kindIcon) as EventKind[]).map((k) => {
                  const Kind = kindIcon[k];
                  return (
                    <label key={k} className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[14px] text-ink/75 shadow-card transition duration-200 hover:text-ink has-checked:bg-tint has-checked:font-medium has-checked:text-accent-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-text pointer-coarse:h-11">
                      <input type="radio" name="kind" value={k} checked={v.kind === k} onChange={() => setV((o) => ({ ...o, kind: k }))} className="sr-only" />
                      <Kind aria-hidden className="size-4" />
                      {t.kinds[k]}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            {!known && (
              <label className="block">
                <span className="text-sm font-medium">{t.job}</span>
                <select name="job" value={v.job} onChange={set("job")} aria-invalid={!!errors.job} aria-describedby={errors.job ? `${id}-job` : undefined} className={input}>
                  <option value="" disabled />
                  {every
                    .filter((j) => !past.job(j))
                    .sort((a, b) => a.company.localeCompare(b.company))
                    .map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.company}, {j.title}
                      </option>
                    ))}
                </select>
                {errors.job && <FieldError id={`${id}-job`}>{errors.job}</FieldError>}
              </label>
            )}
            <div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block min-w-0 max-sm:col-span-2">
                  <span className="text-sm font-medium">{t.day}</span>
                  <input name="day" type="date" min="2000-01-01" max="2100-01-01" value={v.day} onChange={set("day")} aria-invalid={!!errors.day} aria-describedby={errors.day ? `${id}-day` : undefined} className={input} />
                  {errors.day && <FieldError id={`${id}-day`}>{errors.day}</FieldError>}
                </label>
                <label className={`block min-w-0 ${v.time ? "" : "max-sm:col-span-2"}`}>
                  <span className="text-sm font-medium">
                    {t.time} {!v.time && optional}
                  </span>
                  <input name="time" type="time" value={v.time} onChange={set("time")} aria-describedby={`${id}-zone`} className={input} />
                </label>
                {v.time && (
                  <label className="block min-w-0 transition duration-200 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
                    <span className="text-sm font-medium">{t.length}</span>
                    <select name="minutes" value={v.minutes} onChange={set("minutes")} className={input}>
                      <option value="">{t.noLength}</option>
                      {lengths.map((n) => (
                        <option key={n} value={n}>
                          {t.minutes(n)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <p id={`${id}-zone`} className="mt-2 text-[13px] text-ink/70">
                {t.zone(zoneName())}
              </p>
            </div>
            <label className="block">
              <span className="text-sm font-medium">
                {t.place} {optional}
              </span>
              <input name="place" value={v.place} onChange={set("place")} maxLength={500} autoComplete="off" placeholder={t.placeHint} className={input} />
            </label>
            <label className="block">
              <span className="text-sm font-medium">
                {t.note} {optional}
              </span>
              <textarea name="note" rows={2} value={v.note} onChange={set("note")} maxLength={2000} placeholder={t.noteHint} className={`${input} max-h-[30dvh] resize-none [field-sizing:content]`} />
            </label>
            <div className="mt-2 flex justify-end gap-3">
              <Dialog.Close className={secondary}>{t.cancel}</Dialog.Close>
              <button type="submit" disabled={busy} className={primary}>
                {busy ? t.saving : t.save}
              </button>
            </div>
            <p role="status" className="flex items-start justify-end gap-1.5 text-sm text-error-text empty:hidden">
              {failed && <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-error" />}
              {failed}
            </p>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// The job has an interview but its stage doesn't say so: offered, never done on its own
export function StageOffer({ j }: { j: Posting }) {
  const t = text[useLang()];
  const list = useResumes() ?? [];
  const [busy, setBusy] = useState(false);
  if (!isBehind(j)) return null;
  const today = fromToday();
  const move = async () => {
    setBusy(true);
    try {
      await updateJob(j.id, { ...(j.applied ? {} : applied(today, latest(tailored(list, j)[0]))), stage: "interviewing", stage_on: today });
      const back = j.applied ? { stage: j.stage, stage_on: j.stageOn } : applied(null);
      toast(t.moved, { action: { label: t.undo, run: () => updateJob(j.id, back).catch((e) => toast(say(e), { tone: "error" })) } });
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-tint p-4 transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
      <p className="min-w-0 flex-1 basis-52 text-[14px] leading-snug">{j.applied ? t.offer : t.offerSaved}</p>
      <button type="button" onClick={move} disabled={busy} className={secondary}>
        {t.move}
      </button>
    </div>
  );
}

// An event on one line, opening it on the calendar
export function EventLink({ e, label }: { e: CalendarEvent; label: string }) {
  const Kind = kindIcon[e.kind];
  return (
    <Link href={`/calendar?event=${e.public_id}`} className="group flex items-center gap-3 rounded-xl p-2 transition duration-200 hover:bg-ink/[0.04] active:scale-[0.99] pointer-coarse:py-2.5">
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${kindTile(e.kind)}`}>
        <Kind aria-hidden className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{label}</span>
        <span className="block truncate text-[13px] text-ink/70">
          {sayWhen(e, "short")} <span className="whitespace-nowrap">({sayFromNow(dayOf(e))})</span>
        </span>
      </span>
      <CaretRight aria-hidden className="size-4 shrink-0 text-ink/50 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </Link>
  );
}

// To the job's interview sheet (/prep)
export function PrepLink({ j }: { j: Posting }) {
  return (
    <Link href={`/prep/${j.id}`} className={`${secondary} justify-self-start`}>
      <ChatsCircle aria-hidden className="size-4" />
      {text[useLang()].prepare}
    </Link>
  );
}

// A job's own events, in its dialog, and adding one
export function JobEvents({ j }: { j: Posting }) {
  const lang = useLang();
  const t = text[lang];
  const events = (useCalendar().data?.events ?? []).filter((e) => e.job_posting_id === j.id);
  const [form, setForm] = useState({ open: false, n: 0 });
  return (
    <section className="mb-6">
      <h3 className="text-[14px] font-medium">{t.calendar}</h3>
      {events.length > 0 && (
        <ul className="-mx-2 mt-1">
          {events.map((e) => (
            <li key={e.public_id}>
              <EventLink e={e} label={t.kinds[e.kind]} />
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => setForm((f) => ({ open: true, n: f.n + 1 }))} className={`${secondary} mt-2`}>
        <Plus aria-hidden className="size-4" />
        {t.addHere}
      </button>
      {j.applied && (
        <div className="mt-2">
          <PrepLink j={j} />
        </div>
      )}
      {events.some((e) => e.kind === "interview") && (
        <div className="mt-3">
          <StageOffer j={j} />
        </div>
      )}
      <EventForm key={form.n} open={form.open} start={{ job: j.id }} onClose={() => setForm((f) => ({ ...f, open: false }))} />
    </section>
  );
}

// The next event or two, on the home page; nothing when there are none
export function NextUp() {
  const lang = useLang();
  const jobs = useJobs();
  const next = (useCalendar().data?.events ?? []).filter((e) => isAhead(e)).slice(0, 2);
  if (!next.length) return null;
  return (
    <ul aria-label={text[lang].calendar} className="mx-auto mt-2 grid w-full max-w-[44.5rem] gap-1 px-3 transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none sm:px-5 md:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      {next.map((e) => (
        <li key={e.public_id} className="min-w-0">
          <EventLink e={e} label={[kindName(e.kind, lang), jobs?.find((j) => j.id === e.job_posting_id)?.company].filter(Boolean).join(": ")} />
        </li>
      ))}
    </ul>
  );
}
