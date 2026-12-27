"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowsOut, X } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { useLang } from "../lang";
import { templateOf, type Fillable } from "../templates/data";
import { label } from "../templates/labels";
import { Pdf } from "../templates/pdf";
import type { Fitted } from "./fit";

const text = copy({
  en: {
    blank: "Your resume appears here",
    templates: "Templates",
    setting: "Setting your resume",
    failed: "This one couldn't be set right now. Try another look.",
    view: "View it full size",
    pdf: (name: string) => `Your resume in ${name}`,
    close: "Close",
  },
  "pt-BR": {
    blank: "Seu currículo aparece aqui",
    templates: "Modelos",
    setting: "Montando seu currículo",
    failed: "Não deu para montar este agora. Tente outro visual.",
    view: "Ver em tamanho real",
    pdf: (name: string) => `Seu currículo no ${name}`,
    close: "Fechar",
  },
});

export type Made = Fitted & { rev: number };
export const tplName = (file: string) => templateOf(file)?.name ?? file;

export function Mini({ shown, stale, template, onOpen }: { shown?: Made; stale: boolean; template: string; onOpen: () => void }) {
  const t = text[useLang()];
  if (!shown) return null;
  return (
    <button type="button" onClick={onOpen} aria-label={t.view} data-theme="light" className="relative aspect-[8.5/11] w-14 shrink-0 overflow-hidden rounded-[3px] bg-white shadow-float transition active:scale-95 lg:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL */}
      <img key={shown.pic} src={shown.pic} alt={t.pdf(tplName(template))} className="ob-fresh size-full object-cover object-top" />
      {stale && <span aria-hidden className="ob-scan pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-accent/20 to-transparent" />}
    </button>
  );
}

type Paper = {
  shown?: Made;
  template: string;
  empty: boolean;
  broke: boolean;
  over: boolean;
  reading: string;
  working: boolean;
  note: { text: string; n: number } | null;
  done: string;
  onOpen: () => void;
};

export function Paper({ shown, template, empty, broke, over, reading, working, note, done, onOpen }: Paper) {
  const t = text[useLang()];
  const page = useRef<HTMLDivElement>(null);
  const lean = (e: PointerEvent) => {
    const el = page.current;
    if (!el || e.pointerType !== "mouse" || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 5).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-((e.clientY - r.top) / r.height - 0.5) * 4).toFixed(2)}deg`);
  };
  const rest = () => {
    page.current?.style.setProperty("--ry", "0deg");
    page.current?.style.setProperty("--rx", "0deg");
  };
  const lines = reading
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 22);
  return (
    <div onPointerMove={lean} onPointerLeave={rest} className="relative min-h-0 flex-1 [container-type:size]">
      <div className="absolute inset-0 grid place-items-center p-4 lg:p-8">
        <div
          ref={page}
          data-theme="light"
          className={`ob-page relative aspect-[8.5/11] w-[min(100cqw_-_2rem,(100cqh_-_2rem)*0.7727)] transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:w-[min(100cqw_-_4rem,(100cqh_-_4rem)*0.7727)] ${empty && !over && !reading ? "lg:rotate-[-1.5deg]" : ""} ${over ? "scale-[1.02]" : ""}`}
          style={done ? ({ viewTransitionName: `resume-${done}`, viewTransitionClass: "resume" } as CSSProperties) : undefined}
        >
          <div
            key={template}
            className={`ob-turn absolute inset-0 overflow-hidden rounded-[3px] bg-white transition-shadow duration-300 ${over ? "shadow-[0_0_0_2px_var(--color-accent-deep),0_30px_60px_-24px_rgb(22_27_34/0.4)]" : "shadow-float"}`}
          >
            {reading ? (
              <div aria-hidden className="absolute inset-0 px-[9%] pt-[9%] font-serif text-[9px] leading-[1.6] text-ink/70 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]">
                {lines.map((l, i) => (
                  <p key={i} className={`ob-dim truncate ${i === 0 ? "mb-1 text-center text-[15px] font-semibold text-ink" : ""}`} style={{ "--d": `${i * 0.06}s` } as CSSProperties}>
                    {l}
                  </p>
                ))}
              </div>
            ) : shown ? (
              <button type="button" onClick={onOpen} aria-label={t.view} className="group absolute inset-0 cursor-zoom-in">
                <span key={shown.pic} className="absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL drawn here, nothing for next/image to optimise */}
                  <img src={shown.pic} alt={t.pdf(tplName(template))} className="ob-fresh absolute inset-0 size-full object-cover object-top" />
                  {shown.rev > 1 && <span aria-hidden className="ob-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-accent/[0.12] to-transparent" />}
                </span>
                <span
                  aria-hidden
                  className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-ink/70 opacity-0 shadow-card backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  <ArrowsOut className="size-4" />
                </span>
              </button>
            ) : (
              <Blank broke={broke} still={empty && !working} label={broke ? t.failed : empty ? t.blank : t.setting} />
            )}
            {working && (
              <span aria-hidden className="ob-scan pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-accent/[0.08] to-transparent">
                <span className="absolute inset-x-0 top-1/2 h-px bg-accent/40" />
              </span>
            )}
          </div>
          {note && (
            <p key={note.n} aria-hidden className="ob-note absolute top-[12%] left-full z-10 -ml-2 w-44 rounded-xl bg-surface px-3.5 py-2.5 text-[13px] leading-snug text-ink shadow-float max-xl:hidden">
              <span className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-surface" />
              {note.text}
            </p>
          )}
          {done && (
            <span className="ob-pop absolute -top-3 -right-3 grid size-11 place-items-center rounded-full bg-accent-deep text-white ring-4 ring-paper">
              <svg aria-hidden viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function FullSize({ open, shown, template, onOpenChange }: { open: boolean; shown?: Made; template: string; onOpenChange: (open: boolean) => void }) {
  const t = text[useLang()];
  const [start] = useState(() => (typeof innerWidth === "number" && innerWidth < 640 ? 1 : 0.75));
  return (
      <Dialog.Root open={open && !!shown} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim transition duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-card bg-paper shadow-float transition duration-200 ease-out data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 sm:inset-6 lg:inset-x-[max(1.5rem,calc(50vw-34rem))]">
            <div className="flex items-center gap-2 border-b border-ink/10 py-2 pr-2 pl-5">
              <Dialog.Title className="min-w-0 flex-1 truncate font-heading text-[22px] leading-tight">{tplName(template)}</Dialog.Title>
              <Dialog.Close aria-label={t.close} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                <X aria-hidden className="size-5" />
              </Dialog.Close>
            </div>
            <div className="flex min-h-0 flex-1 flex-col bg-mist">
              {shown && <Pdf src={shown.pdf} title={t.pdf(tplName(template))} start={start} />}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
  );
}

// a page not set yet: the shape of a resume, breathing; or, when it couldn't be set, saying so
function Blank({ broke, still, label: words }: { broke: boolean; still: boolean; label: string }) {
  return (
    <div className="absolute inset-0 px-[9%] pt-[9%]">
      {broke ? (
        <p className="pt-[30%] text-center text-[14px] text-ink/70">{words}</p>
      ) : (
        <div className="grid gap-[3%]">
          <span className="sr-only">{words}</span>
          {[36, 58, 0, 100, 94, 86, 70, 0, 100, 80, 90, 0, 100, 66].map((w, i) =>
            w ? (
              <span
                key={i}
                className={`${still ? "" : "ob-breathe"} block h-1.5 rounded-full lg:h-2 bg-ink/10 ${i < 2 ? "mx-auto" : ""}`}
                style={{ width: `${w}%`, "--d": `${i * 0.08}s` } as CSSProperties}
              />
            ) : (
              <span key={i} className="h-1" />
            ),
          )}
        </div>
      )}
    </div>
  );
}

export function Fan({ hand, template, made, pick, disabled }: { hand: Fillable[]; template: string; made: Record<string, Made>; pick: (file: string) => void; disabled: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const mid = (hand.length - 1) / 2;
  const at = hand.findIndex((x) => x.file === template);
  const tpl = hand[at] ?? hand[0];

  return (
    <div className="shrink-0 pt-1 pb-3 lg:pb-5">
      <div
        role="radiogroup"
        aria-label={t.templates}
        onKeyDown={(e) => {
          const by = (
            {
              ArrowLeft: -1,
              ArrowUp: -1,
              ArrowRight: 1,
              ArrowDown: 1,
            } as Record<string, number>
          )[e.key];
          if (!by) return;
          e.preventDefault();
          const i = (at + by + hand.length) % hand.length;
          pick(hand[i].file);
          (e.currentTarget.children[i] as HTMLElement).focus();
        }}
        className="flex justify-center"
      >
        {hand.map((x, i) => {
          const on = x.file === template;
          const off = i - mid;
          return (
            <button
              key={x.file}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={x.name}
              tabIndex={on ? 0 : -1}
              disabled={disabled}
              onClick={() => pick(x.file)}
              style={
                {
                  "--ob-r": `${off * 4}deg`,
                  "--ob-y": `${Math.abs(off) ** 2 * 1.6}px`,
                  zIndex: on ? 20 : 10 - Math.round(Math.abs(off)),
                } as CSSProperties
              }
              className={`ob-card relative -mx-1.5 aspect-[8.5/11] w-12 shrink-0 overflow-hidden rounded-[3px] bg-white transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-text disabled:pointer-events-none motion-reduce:transition-none sm:-mx-2 sm:w-14 lg:w-[4.5rem] ${on ? "ob-card-on shadow-[0_0_0_2px_var(--color-accent-deep),0_14px_28px_-14px_rgb(22_27_34/0.45)]" : "shadow-card hover:z-30"}`}
              data-theme="light"
            >
              {made[x.file] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a blob URL
                <img src={made[x.file].pic} alt="" className="ob-fresh size-full object-cover object-top" />
              ) : (
                <span className="ob-breathe block size-full bg-ink/[0.04]" style={{ "--d": `${i * 0.12}s` } as CSSProperties} />
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[13px] text-ink/70" aria-hidden>
        <span className="font-medium text-ink">{tpl.name}</span>
        {", "}
        {label(lang, tpl.layout).toLowerCase()}
      </p>
    </div>
  );
}
