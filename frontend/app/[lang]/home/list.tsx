"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { X } from "@/components/icons";
import { say, type CalendarEvent } from "@/lib/api";
import { reducedMotion } from "@/lib/motion";
import type { Posting } from "../app/data";
import { dayOf } from "../calendar/days";
import { EventForm, kindName, sayFromNow, sayWhen } from "../calendar/parts";
import { fromToday, latest } from "../jobs/sent";
import { useLang } from "../lang";
import type { Saved } from "../resumes/data";
import { Logo, primary, secondary, useTailor } from "../resumes/shared";
import { applied, dismissFollowUp, updateJob } from "../resumes/store";
import { toast } from "../toast";
import { IconButton } from "./button";
import { daysAgo } from "./panel";
import { text } from "./text";
import { few, type Todo } from "./today";

const FEW = 5;
const oops = (e: unknown) => void toast(say(e), { tone: "error" });
const compact = "relative z-10 px-3.5! text-[13px]! pointer-fine:h-9!";

export function Today({ all }: { all: Todo[] }) {
  const t = text[useLang()];
  const [open, setOpen] = useState(false);
  const [still] = useState(reducedMotion);
  const [form, setForm] = useState<{ open: boolean; job?: string; n: number }>({ open: false, n: 0 });
  const shown = open ? all : few(all, FEW);
  return (
    <>
      <ul aria-label={t.today} className="-mx-2 divide-y divide-ink/10">
        <AnimatePresence initial={false}>
          {shown.map((x) => (
            <motion.li key={x.id} className="overflow-hidden px-2" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: still ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}>
              <Row x={x} onFollow={() => setForm((f) => ({ open: true, job: x.j.id, n: f.n + 1 }))} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {all.length > shown.length && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1 inline-flex h-10 items-center rounded-full text-[14px] text-ink/70 transition hover:text-ink pointer-coarse:h-11">
          {t.showMore(all.length - shown.length)}
        </button>
      )}
      <EventForm key={form.n} open={form.open} start={{ job: form.job, kind: "follow_up", day: fromToday() }} onClose={() => setForm((f) => ({ ...f, open: false }))} />
    </>
  );
}

function Row({ x: { kind, j, e, r }, onFollow }: { x: Todo; onFollow: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const tailor = useTailor();
  const [busy, setBusy] = useState(false);
  const act = (work: Promise<unknown>) => {
    setBusy(true);
    work.catch(oops).finally(() => setBusy(false));
  };
  const button = (label: string, run: () => void) => (
    <button type="button" aria-label={`${label}, ${j.company}`} disabled={busy} onClick={run} className={`${secondary} ${compact}`}>
      {label}
    </button>
  );
  const send = (r?: Saved) =>
    button(t.sent, () => act(updateJob(j.id, applied(fromToday(), latest(r))).then(() => toast(t.marked, { action: { label: t.undo, run: () => updateJob(j.id, applied(null)).catch(oops) } }))));
  const step = r ? send(r) : button(t.tailorIt, () => tailor(j));

  if (kind === "event") {
    const { day, detail } = when(e!);
    return (
      <Line
        j={j}
        href={`/calendar?event=${e!.public_id}`}
        title={`${kindName(e!.kind, lang)}: ${j.company}`}
        detail={
          <>
            <span className="block first-letter:uppercase">
              {detail} <span className="whitespace-nowrap">({day})</span>
            </span>
            {e!.kind === "interview" && j.sent && <span className="block truncate">{t.youSent(j.sent.title)}</span>}
          </>
        }
      >
        {e!.kind === "interview" ? (
          <Link href={`/prep/${j.id}`} aria-label={`${t.prepare}, ${j.company}`} className={`${primary} ${compact}`}>
            {t.prepare}
          </Link>
        ) : e!.kind === "deadline" && !j.applied ? (
          step
        ) : null}
      </Line>
    );
  }
  const title = `${j.company}, ${j.title}`;
  if (kind === "send")
    return (
      <Line j={j} href={`/resumes/${r!.id}`} title={title} detail={t.ready}>
        {step}
      </Line>
    );
  if (kind === "follow")
    return (
      <Line j={j} href={`/jobs?job=${j.id}`} title={title} detail={t.quiet(t.ago(daysAgo(j.applied!)))}>
        {button(t.follow, onFollow)}
        <IconButton label={t.dismiss(j.company)} disabled={busy} onClick={() => act(dismissFollowUp(j.id))} className="relative z-10 -mr-2">
          <X aria-hidden className="size-4" />
        </IconButton>
      </Line>
    );
  return (
    <Line j={j} href={`/jobs?job=${j.id}`} title={title} detail={t.untailored(t.ago(daysAgo(j.saved)))}>
      {step}
    </Line>
  );
}

const when = (e: CalendarEvent) => ({ detail: sayWhen(e, "short"), day: sayFromNow(dayOf(e)) });

const Line = ({ j, href, title, detail, children }: { j: Posting; href: string; title: string; detail: ReactNode; children: ReactNode }) => (
  <div className="group relative flex items-center gap-3 py-3">
    <Logo p={j} className="size-9 shrink-0" />
    <div className="min-w-0 flex-1">
      <Link href={href} className="block truncate text-[15px] font-medium underline-offset-2 after:absolute after:inset-0 group-hover:underline">
        {title}
      </Link>
      <div className="text-[13px] leading-snug text-ink/70">{detail}</div>
    </div>
    <div className="flex shrink-0 items-center gap-1">{children}</div>
  </div>
);
