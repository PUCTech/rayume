"use client";

import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { CaretDown, Check, CheckCircle, CircleNotch, FileText, X } from "@/components/icons";
import { createExperience, plain } from "@/lib/experiences";
import { say, type ChatDraft, type ChatStep, type Experience } from "@/lib/api";
import type { Posting } from "../app/data";
import { sayWhen } from "../calendar/parts";
import { fromToday, latest, tailored } from "../jobs/sent";
import { useLang } from "../lang";
import type { Saved } from "../resumes/data";
import { menuItem, menuPopup, primary, secondary, useTailor } from "../resumes/shared";
import { addEvent, addExperience, applied, deleteEvent, reloadExperiences, saveExperience, saveJob, updateJob } from "../resumes/store";
import { Projects } from "../settings/experience/projects";
import { toast } from "../toast";
import { report } from "../usage";
import type { Proposals } from "./sources";
import { text } from "./text";

// where a line went, and what Undo takes back out (a new entry has none: Experience deletes it)
type Added = { to: string; id?: string; skills?: string[] };

// What a message can hold besides words: a question's skill, a line to add, a job to tailor to, a step for a saved one, a file sent, or
// news that needs no answer
export type Card =
  | { kind: "ask"; skill?: string }
  // suggestion: its id, to say it was added (usage.tsx), and whether you changed the line first
  | { kind: "draft"; draft: ChatDraft; words: string; done?: Added; suggestion?: string; edited?: boolean }
  | { kind: "job"; title: string; company: string; description: string; done?: string }
  | { kind: "step"; step: ChatStep; company: string; done?: boolean }
  | { kind: "file"; name: string }
  | { kind: "news"; done: true }
  | { kind: "projects"; proposals: Proposals; off: string[]; done?: number };

type Talk = {
  experiences: Experience[];
  jobs: Posting[];
  list: Saved[];
  // the question still waiting for an answer, and the lines later ones were rewritten from
  open?: string;
  old: Set<string>;
  // the messages already there when the chat was opened: their words don't arrive again
  shown: Set<string>;
  set: (id: string, card: Card) => void;
  notYet: () => void;
  another?: () => void;
  // a line went in: the resume beside the chat shows it
  show: () => void;
};
export const TalkContext = createContext<Talk | null>(null);
export const useTalk = () => useContext(TalkContext)!;

const box = "mt-3 rounded-2xl border border-ink/10 p-4";
export const quiet =
  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/15 px-3 text-[13px] text-ink/80 transition duration-200 hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] pointer-coarse:h-11 pointer-coarse:px-4";
export const nameOf = (e: Experience) => e.data.organization ?? e.data.title;

// the ways out of a question about a skill
export function Ask({ id, skill }: { id: string; skill?: string }) {
  const t = text[useLang()];
  const { open, notYet, another } = useTalk();
  if (!skill || id !== open) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={notYet} className={quiet}>
        {t.notYet}
      </button>
      {another && (
        <button type="button" onClick={another} className={quiet}>
          {t.another}
        </button>
      )}
    </div>
  );
}

export function FileCard({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-[15px]">
      <FileText aria-hidden className="size-4 shrink-0 text-ink/65" />
      <span className="truncate">{name}</span>
    </span>
  );
}

// The line Rayume wrote from what you said: change it, say where it goes, add it
export function Draft({ id, card }: { id: string; card: Extract<Card, { kind: "draft" }> }) {
  const t = text[useLang()];
  const { experiences, old, set, show } = useTalk();
  const { draft, done } = card;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [to, setTo] = useState<string | undefined>(draft.experience_id ?? (experiences.length ? undefined : "new"));
  const change = (d: Partial<ChatDraft>) => set(id, { ...card, edited: true, draft: { ...draft, ...d } });
  const added = () => card.suggestion && report({ name: "suggestion.added", suggestion: card.suggestion, edited: !!card.edited });
  const target = experiences.find((e) => e.public_id === to);
  // the line it takes the place of, while the entry still has it
  const before = draft.replaces && target?.public_id === draft.experience_id && target.data.bullets.includes(draft.replaces) ? draft.replaces : undefined;

  if (!done && old.has(id)) return null; // rewritten into the newer line below

  const add = async () => {
    if (!to) return setChoosing(true);
    if (target && !before && target.data.bullets.length >= 8) return void toast(t.full, { tone: "error" });
    setBusy(true);
    try {
      if (target) {
        const { data } = target;
        const line = draft.bullet.trim();
        const skills = draft.skills.filter((s) => !data.hard_skills.some((h) => h.toLowerCase() === s.toLowerCase())).slice(0, 30 - data.hard_skills.length);
        await saveExperience(target.public_id, { ...data, bullets: before ? data.bullets.map((b) => (b === before ? line : b)) : [...data.bullets, line], hard_skills: [...data.hard_skills, ...skills] });
        show();
        // a line that went in as a new one has nothing to put back
        set(id, { ...card, draft: { ...draft, replaces: before ?? null }, done: { to: nameOf(target), id: target.public_id, skills } });
        added();
      } else {
        // the AI finds its title and dates; the line stays the one approved here
        const e = await addExperience(draft.type, card.words);
        setTo(e.public_id);
        const skills = [...new Set([...draft.skills, ...e.data.hard_skills])].slice(0, 30);
        await saveExperience(e.public_id, { ...e.data, bullets: [draft.bullet.trim()], hard_skills: skills });
        show();
        set(id, { ...card, done: { to: nameOf(e) } });
        added();
      }
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
    setBusy(false);
  };
  // takes out this line (the one it replaced comes back) and the skills it brought, whatever else changed since
  const from = experiences.find((e) => e.public_id === done?.id);
  const at = from?.data.bullets.lastIndexOf(draft.bullet.trim()) ?? -1;
  const undo = async () => {
    if (!from) return;
    setBusy(true);
    try {
      await saveExperience(from.public_id, { ...from.data, bullets: from.data.bullets.flatMap((b, i) => (i !== at ? [b] : draft.replaces ? [draft.replaces] : [])), hard_skills: from.data.hard_skills.filter((s) => !done?.skills?.includes(s)) });
      set(id, { ...card, done: undefined });
      if (card.suggestion) report({ name: "suggestion.undone", suggestion: card.suggestion });
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
    setBusy(false);
  };

  return (
    <section aria-label={t.line} className={box}>
      {(before || (done && draft.replaces)) && (
        <p className="mb-2 text-[14px] leading-relaxed text-ink/65">
          <span className="sr-only">{t.now} </span>
          <del>{plain(draft.replaces!)}</del>
        </p>
      )}
      {editing ? (
        <textarea
          autoFocus
          aria-label={t.line}
          value={draft.bullet}
          maxLength={300}
          onChange={(e) => change({ bullet: e.target.value })}
          className="-mx-2 -mt-2 block w-[calc(100%+1rem)] resize-none rounded-lg bg-ink/[0.04] p-2 text-base leading-relaxed outline-none [field-sizing:content] focus-visible:ring-2 focus-visible:ring-accent-text sm:text-[15px]"
        />
      ) : (
        <p className="text-[15px] leading-relaxed">{draft.bullet}</p>
      )}
      {draft.skills.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {draft.skills.map((s) => (
            <li key={s} className="inline-flex h-6 items-center rounded-md bg-ink/[0.06] px-2 text-[12.5px] text-ink/80 pointer-coarse:h-8">
              {s}
              {!done && (
                <button type="button" aria-label={t.remove(s)} onClick={() => change({ skills: draft.skills.filter((x) => x !== s) })} className="-mr-1 ml-0.5 grid size-5 place-items-center rounded text-ink/65 transition hover:bg-ink/10 hover:text-ink pointer-coarse:size-8">
                  <X aria-hidden className="size-2.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex min-h-8 flex-wrap items-center gap-2 border-t border-ink/10 pt-3">
        {done ? (
          <>
            <p role="status" className="flex items-center gap-1.5 text-[13.5px] text-ink/80">
              <CheckCircle aria-hidden weight="fill" className="size-4 text-success" />
              {t.added(done.to)}
            </p>
            {at >= 0 && (
              <button type="button" disabled={busy} onClick={undo} className={`${quiet} ml-auto disabled:opacity-50`}>
                {t.undo}
              </button>
            )}
          </>
        ) : (
          <>
            <Menu.Root open={choosing} onOpenChange={setChoosing}>
              <Menu.Trigger className={`${quiet} min-w-0 max-w-full border-transparent bg-ink/[0.05]`}>
                <span className="truncate">{!to ? t.where : to === "new" ? t.fresh : `${t.in} ${target ? nameOf(target) : ""}`}</span>
                <CaretDown aria-hidden className="size-3 shrink-0" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner side="top" align="start" sideOffset={6} className="z-60 outline-none">
                  <Menu.Popup className={menuPopup}>
                    <Menu.RadioGroup value={to} onValueChange={setTo}>
                      {[...experiences.map((e) => [e.public_id, nameOf(e)] as const), ["new", t.fresh] as const].map(([k, name]) => (
                        <Menu.RadioItem key={k} value={k} closeOnClick className={menuItem}>
                          <span className="min-w-0 flex-1 truncate">{name}</span>
                          <Menu.RadioItemIndicator>
                            <Check aria-hidden className="size-4" />
                          </Menu.RadioItemIndicator>
                        </Menu.RadioItem>
                      ))}
                    </Menu.RadioGroup>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
            <button type="button" onClick={() => setEditing(!editing)} className={`${quiet} ml-auto`}>
              {editing ? t.done : t.edit}
            </button>
            <button type="button" disabled={busy || !draft.bullet.trim()} onClick={add} className={`${quiet} border-transparent bg-accent-deep font-medium text-white hover:bg-accent-text hover:text-white disabled:opacity-50`}>
              {busy && <CircleNotch aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />}
              {busy ? t.adding : before ? t.replace : t.add}
            </button>
          </>
        )}
      </div>
    </section>
  );
}

const FIRST = 3;
export function ProjectsCard({ id, card }: { id: string; card: Extract<Card, { kind: "projects" }> }) {
  const t = text[useLang()];
  const { set, show } = useTalk();
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const { proposals, off, done } = card;
  const chosen = proposals.filter((p) => !off.includes(p.url));
  const add = async () => {
    setBusy(true);
    let left = proposals;
    let added = done ?? 0;
    try {
      for (const p of chosen) {
        await createExperience("project", { data: p.data, raw_text: p.raw_text });
        left = left.filter((x) => x !== p);
        added++;
      }
      left = [];
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
    if (added) {
      reloadExperiences();
      show();
    }
    set(id, { ...card, proposals: left.length ? left : proposals, done: left.length ? undefined : added });
    setBusy(false);
  };
  if (done !== undefined)
    return (
      <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] text-ink/80">
        <CheckCircle aria-hidden weight="fill" className="size-4 shrink-0 text-success" />
        {t.addedProjects(done)}
      </p>
    );
  return (
    <section aria-label={t.projects} className="mt-3">
      <Projects proposals={all ? proposals : proposals.slice(0, FIRST)} off={off} disabled={busy} onOff={(o) => set(id, { ...card, off: o })} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!all && proposals.length > FIRST && (
          <button type="button" onClick={() => setAll(true)} className={quiet}>
            {t.showMore(proposals.length - FIRST)}
          </button>
        )}
        <button type="button" disabled={busy || !chosen.length} onClick={add} className={`${primary} ml-auto pointer-coarse:h-11 disabled:opacity-50`}>
          {busy && <CircleNotch aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
          {busy ? t.adding : t.addProjects(chosen.length)}
        </button>
      </div>
    </section>
  );
}

// Something to do with a saved job, from what you said: a resume for it, or where it stands now
export function Step({ id, card }: { id: string; card: Extract<Card, { kind: "step" }> }) {
  const lang = useLang();
  const t = text[lang];
  const { jobs, list, set } = useTalk();
  const tailor = useTailor();
  const [busy, setBusy] = useState(false);
  const { step, done } = card;
  const job = jobs.find((j) => j.id === step.job_id);
  if (!job) return null; // deleted since
  const starts_at = step.day && step.time ? new Date(`${step.day}T${step.time}`).toISOString() : null;
  const when = step.do === "interviewing" && step.day ? { kind: "interview" as const, day: starts_at ? null : step.day, starts_at, minutes: null, place: null, note: null } : undefined;
  const confirm = async () => {
    if (step.do === "tailor") {
      set(id, { ...card, done: true });
      return tailor(job);
    }
    setBusy(true);
    const back = { stage: job.stage, ...(job.stageOn ? { stage_on: job.stageOn } : {}) };
    try {
      // one that skipped Applied is marked applied on the way, as on the board
      await updateJob(job.id, { ...(job.applied ? {} : applied(fromToday(), latest(tailored(list, job)[0]))), stage: step.do, stage_on: fromToday() });
      const event = when && (await addEvent(job.id, when));
      set(id, { ...card, done: true });
      const undo = async () => {
        if (event) await deleteEvent(event.public_id);
        await updateJob(job.id, job.applied ? back : applied(null));
        set(id, { ...card, done: undefined });
      };
      toast(t.moved(card.company), { action: { label: t.undo, run: () => undo().catch((e) => toast(say(e), { tone: "error" })) } });
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
    setBusy(false);
  };
  return (
    <section aria-label={`${card.company}: ${t.steps[step.do]}`} className={`${box} flex flex-wrap items-center gap-x-4 gap-y-3`}>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-[15px]">{t.steps[step.do]}</p>
        <p className="truncate text-[13.5px] text-ink/70">
          {job.title}, {job.company}
        </p>
        {when && <p className="text-[13.5px] text-ink/70 first-letter:uppercase">{sayWhen(when)}</p>}
      </div>
      {done ? (
        <p role="status" className="flex items-center gap-1.5 text-[13.5px] text-ink/80">
          <CheckCircle aria-hidden weight="fill" className="size-4 text-success" />
          {t.confirmed}
        </p>
      ) : (
        <button type="button" disabled={busy} onClick={confirm} className={`${primary} pointer-coarse:h-11 disabled:opacity-50`}>
          {busy && <CircleNotch aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
          {step.do === "tailor" ? t.tailor : t.confirmStep}
        </button>
      )}
    </section>
  );
}

// A pasted posting, read: check whose it is, then tailor or keep it for later
export function Job({ id, card }: { id: string; card: Extract<Card, { kind: "job" }> }) {
  const t = text[useLang()];
  const router = useRouter();
  const { experiences, set } = useTalk();
  const [busy, setBusy] = useState(false);
  const ready = !!card.title.trim() && !!card.company.trim() && !busy;
  const save = (tailor: boolean) => {
    setBusy(true);
    saveJob({ title: card.title.trim(), company: card.company.trim(), description: card.description }).then(
      (job) => {
        set(id, { ...card, done: job.company });
        if (tailor) router.push(`/resumes/new?job=${encodeURIComponent(job.id)}`);
      },
      (e) => {
        toast(say(e), { tone: "error" });
        setBusy(false);
      },
    );
  };
  const field = "mt-1 h-11 w-full min-w-0 rounded-lg bg-ink/[0.04] px-3 text-base font-medium outline-none transition focus:bg-surface focus:ring-2 focus:ring-accent-text";
  return (
    <section aria-label={card.title} className={box}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["company", "title"] as const).map((k) => (
          <label key={k} className="block min-w-0 text-[13px] text-ink/70">
            {t[k]}
            <input value={card[k]} readOnly={!!card.done} maxLength={200} onChange={(e) => set(id, { ...card, [k]: e.target.value })} className={`${field} text-ink`} />
          </label>
        ))}
      </div>
      {card.done ? (
        <p role="status" className="mt-4 flex items-center gap-1.5 text-[14px] text-success-text">
          <CheckCircle aria-hidden weight="fill" className="size-4 text-success" />
          {t.saved(card.done)}
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {experiences.length > 0 && (
            <button type="button" disabled={!ready} onClick={() => save(true)} className={`${primary} pointer-coarse:h-11 disabled:opacity-50`}>
              {busy && <CircleNotch aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
              {busy ? t.saving : t.tailor}
            </button>
          )}
          <button type="button" disabled={!ready} onClick={() => save(false)} className={`${experiences.length ? secondary : primary} pointer-coarse:h-11 disabled:opacity-50`}>
            {t.save}
          </button>
        </div>
      )}
    </section>
  );
}
