"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowSquareOut, CalendarBlank, CalendarPlus, MapPin, NotePencil, PencilSimple, Trash, X, type Icon } from "@/components/icons";
import { say, type CalendarEvent } from "@/lib/api";
import { copy } from "@/lib/i18n";
import type { Posting } from "../app/data";
import { ask } from "../confirm";
import { JobDetails, JobResume } from "../jobs/jobs";
import { safeUrl } from "../jobs/dialog";
import { useLang } from "../lang";
import { Logo, secondary, useTailor } from "../resumes/shared";
import { deleteEvent, eventFile, loadJob, useResumes } from "../resumes/store";
import { toast } from "../toast";
import { dayOf } from "./days";
import { PrepLink, StageOffer, kindName, sayFromNow, sayWhen } from "./parts";

const text = copy({
  en: {
    close: "Close",
    edit: "Edit",
    add: "Add to calendar",
    job: "Open the job",
    remove: "Delete",
    removeTitle: (what: string) => `Delete "${what}"?`,
    removeBody: "The job and its notes stay.",
    removed: "Deleted from your calendar",
    when: "When",
    place: "Place",
    note: "Note",
  },
  "pt-BR": {
    close: "Fechar",
    edit: "Editar",
    add: "Adicionar ao calendário",
    job: "Abrir a vaga",
    remove: "Excluir",
    removeTitle: (what: string) => `Excluir "${what}"?`,
    removeBody: "A vaga e as anotações dela continuam.",
    removed: "Excluído do seu calendário",
    when: "Quando",
    place: "Local",
    note: "Nota",
  },
});

function Fact({ Icon, label, children }: { Icon: Icon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt>
        <Icon aria-hidden className="mt-0.5 size-[18px] text-ink/65" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 flex-1 whitespace-pre-wrap text-[15px] leading-snug [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

// An event to walk into prepared: when and where, the job with your notes on it, and beside them the exact resume
// that was sent. On a phone the resume comes right after when and where.
export function EventView({ open, e, j, onClose, onEdit }: { open: boolean; e: CalendarEvent; j: Posting; onClose: () => void; onEdit: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const list = useResumes() ?? [];
  const tailor = useTailor();
  const [busy, setBusy] = useState(false);
  const title = `${kindName(e.kind, lang)}: ${j.company}`;
  const link = safeUrl(e.place ?? "");
  const oops = (x: unknown) => void toast(say(x), { tone: "error" });
  // the list leaves the description and the notes out
  useEffect(() => {
    if (open && !j.description) loadJob(j.id).catch(oops);
  }, [open, j.id, j.description]);
  const download = async () => {
    setBusy(true);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await eventFile(e.public_id));
      a.download = "rayume.ics";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch (x) {
      oops(x);
    }
    setBusy(false);
  };
  const remove = async () => {
    if (!(await ask({ title: t.removeTitle(title), body: t.removeBody, action: t.remove }))) return;
    onClose();
    deleteEvent(e.public_id).then(() => toast(t.removed), oops);
  };
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          // the calendar draws the month twice, for each screen: back to the one that shows
          finalFocus={() => [...document.querySelectorAll<HTMLElement>(`[data-event="${e.public_id}"]`)].find((x) => x.offsetParent) ?? true}
          className="fixed z-50 flex flex-col overflow-hidden bg-surface text-ink shadow-float outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-3 max-lg:rounded-t-[24px] max-lg:data-[ending-style]:translate-y-8 max-lg:data-[starting-style]:translate-y-8 lg:left-1/2 lg:top-1/2 lg:h-[88dvh] lg:w-[calc(100%-4rem)] lg:max-w-6xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[20px] lg:data-[ending-style]:scale-[0.98] lg:data-[starting-style]:scale-[0.98]"
        >
          <div className="flex items-start gap-3.5 border-b border-ink/10 p-5 lg:px-8 lg:pt-7">
            <Logo p={j} className="mt-1 size-10" />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-heading max-w-[28ch] break-words text-[26px] leading-tight tracking-[-0.015em] sm:text-[30px]">{title}</Dialog.Title>
              <p className="mt-0.5 break-words text-[15px] text-ink/70">{j.title}</p>
            </div>
            <Dialog.Close aria-label={t.close} className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink max-lg:hidden">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:overflow-hidden">
            <div className="max-lg:contents lg:overflow-y-auto lg:overscroll-contain lg:px-8 lg:py-6">
              <div className="grid shrink-0 gap-4 max-lg:px-5 max-lg:py-5 lg:mb-6 lg:border-b lg:border-ink/10 lg:pb-6">
                <dl className="grid gap-3">
                  <Fact Icon={CalendarBlank} label={t.when}>
                    <span className="block font-medium first-letter:uppercase">{sayWhen(e)}</span>
                    <span className="block text-[14px] text-ink/70 first-letter:uppercase">{sayFromNow(dayOf(e))}</span>
                  </Fact>
                  {e.place && (
                    <Fact Icon={MapPin} label={t.place}>
                      {link ? (
                        <a href={link} target="_blank" rel="noreferrer noopener" className="font-medium text-accent-text underline-offset-2 hover:underline">
                          {e.place}
                          <ArrowSquareOut aria-hidden className="ml-1 inline size-4 align-[-3px]" />
                        </a>
                      ) : (
                        e.place
                      )}
                    </Fact>
                  )}
                  {e.note && (
                    <Fact Icon={NotePencil} label={t.note}>
                      {e.note}
                    </Fact>
                  )}
                </dl>
                {e.kind === "interview" && (
                  <>
                    <PrepLink j={j} />
                    <StageOffer j={j} />
                  </>
                )}
              </div>
              <div className="shrink-0 max-lg:order-3 max-lg:px-5 max-lg:py-6">
                <JobDetails j={j} notesFirst />
              </div>
            </div>
            <div className="shrink-0 bg-paper px-5 py-6 max-lg:order-2 lg:overflow-y-auto lg:overscroll-contain lg:px-8">
              <JobResume j={j} list={list} onTailor={() => tailor(j)} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 p-4 lg:px-8">
            <button type="button" onClick={onEdit} className={secondary}>
              <PencilSimple aria-hidden className="size-4" />
              {t.edit}
            </button>
            <button type="button" onClick={download} disabled={busy} className={secondary}>
              <CalendarPlus aria-hidden className="size-4" />
              {t.add}
            </button>
            <Link href={`/jobs?job=${j.id}`} className={secondary}>
              {t.job}
            </Link>
            <button type="button" onClick={remove} aria-label={t.remove} title={t.remove} className="grid size-10 place-items-center rounded-full text-ink/65 transition hover:bg-error/[0.08] hover:text-error-text pointer-coarse:size-11">
              <Trash aria-hidden className="size-[18px]" />
            </button>
            <Dialog.Close className={`${secondary} ml-auto lg:hidden`}>{t.close}</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
