"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowsOut, CaretLeft, CaretRight, X } from "@/components/icons";
import { buttonClass, useStill } from "@/components/site";
import { ApiError } from "@/lib/api";
import { templates } from "../../templates/data";
import { Pdf } from "../../templates/pdf";
import { loadMaster } from "../../resumes/store";
import { typeset } from "../../resumes/typeset";
import { Actions, heading, lede, next as button } from "../shell";
import { readOnboarding, saveOnboarding } from "../store";
import { firstPage } from "./thumb";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { label } from "../../templates/labels";

const text = copy({
  en: {
    title: "Pick a look",
    lead: "Each one is set with your own details. Swipe through them; you can switch any time.",
    template: "Template",
    write: (name?: string) => `Write it in ${name}`,
    view: (name: string) => `View ${name} larger`,
    setting: "Setting it with your details",
    pdf: (name: string) => `Your details in ${name}`,
    sample: "This is the sample: yours couldn't be set right now.",
    prev: "Previous template",
    next: "Next template",
    close: "Close",
    use: "Use this one",
  },
  "pt-BR": {
    title: "Escolha um visual",
    lead: "Cada um já vem com os seus dados. Passe por eles; dá para trocar quando quiser.",
    template: "Modelo",
    write: (name?: string) => `Escrever no ${name}`,
    view: (name: string) => `Ver ${name} maior`,
    setting: "Montando com os seus dados",
    pdf: (name: string) => `Seus dados no ${name}`,
    sample: "Este é o exemplo: não deu para montar o seu agora.",
    prev: "Modelo anterior",
    next: "Próximo modelo",
    close: "Fechar",
    use: "Usar este",
  },
});

type Made = { pdf: string; pic: string };

// One template to start in, each card set with the user's own details: the Master Resume (profile and the entries
// the review and the questions filled in) typeset in every template, one at a time (the live preview allows a few a
// second), picked one first. Until a card's own lands it shows the gallery's sample, breathing; if it can't be set
// (no compile sandbox), the sample stays. View opens the PDF nearly full screen, with the others a step away.
// "Use this template" on /templates arrives with it already picked. Every one can be switched later, in the editor.
export function Template({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [picked, setPicked] = useState(() => readOnboarding().template);
  const [set, setSet] = useState<Record<string, Made | "failed">>({});
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    let gone = false;
    const made: string[] = [];
    (async () => {
      const content = await loadMaster().then((m) => m.content, () => null);
      const first = readOnboarding().template;
      const order = [...templates].sort((a, b) => Number(b.file === first) - Number(a.file === first));
      for (const tpl of order) {
        if (gone) return;
        let out: Made | "failed" = "failed";
        if (content) {
          for (let tries = 0; tries < 3 && out === "failed" && !gone; tries++) {
            try {
              const pdf = await typeset(content, tpl.file, tex[tpl.file]);
              const pic = await firstPage(pdf, 420);
              made.push(pdf, pic);
              out = { pdf, pic };
            } catch (e) {
              // busy (the user's rate, or the sandbox's slots): wait a second; anything else won't change on a retry
              if (!(e instanceof ApiError && e.status === 429)) break;
              await new Promise((ok) => setTimeout(ok, 1000));
            }
          }
        }
        if (!gone) setSet((was) => ({ ...was, [tpl.file]: out }));
      }
    })();
    return () => {
      gone = true;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [tex]);

  const write = () => {
    saveOnboarding({ template: picked });
    router.push("/onboarding/write");
  };
  const name = templates.find((x) => x.file === picked)?.name;
  const at = Math.max(0, templates.findIndex((x) => x.file === picked));
  const track = useRef<HTMLDivElement>(null);
  const still = useStill();
  const go = (i: number, instant = false) => {
    const card = track.current?.children[Math.min(templates.length - 1, Math.max(0, i))] as HTMLElement | undefined;
    if (!card || !track.current) return;
    track.current.scrollTo({ left: card.offsetLeft - (track.current.clientWidth - card.clientWidth) / 2, behavior: instant || still ? "instant" : "smooth" });
  };
  // the card nearest the middle is the pick
  const settle = () => {
    const box = track.current;
    if (!box) return;
    const mid = box.scrollLeft + box.clientWidth / 2;
    const cards = [...box.children] as HTMLElement[];
    const near = cards.reduce((b, c, i) => (Math.abs(c.offsetLeft + c.clientWidth / 2 - mid) < Math.abs(cards[b].offsetLeft + cards[b].clientWidth / 2 - mid) ? i : b), 0);
    if (templates[near].file !== picked) setPicked(templates[near].file);
  };
  // opens on the one picked before (or on /templates)
  useEffect(() => go(at, true), []); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = open === null ? null : templates[open];
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + templates.length) % templates.length));

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`font-heading ${heading}`}>{t.title}</h1>
      <p className={lede}>{t.lead}</p>
      {/* the deck: one template in front, its neighbours peeking at the sides. Swiped (scroll snap), or moved
          with the arrows, the dots or the keyboard; the one in front is the pick, and tapping it opens it full screen */}
      <section aria-roledescription="carousel" aria-label={t.template} className="relative mt-6 -mx-5 sm:-mx-8">
        <div
          ref={track}
          tabIndex={0}
          onScroll={settle}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(at - 1);
            if (e.key === "ArrowRight") go(at + 1);
          }}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-[calc(50%-var(--card)/2)] py-3 outline-none [--card:min(74vw,calc((100dvh-31rem)*0.773),420px)] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-accent-text sm:gap-6"
        >
          {templates.map((tpl, i) => {
            const on = i === at;
            const own = set[tpl.file];
            const ready = own && own !== "failed" ? own : null;
            return (
              <button
                key={tpl.file}
                type="button"
                aria-roledescription="slide"
                aria-label={on ? t.view(tpl.name) : tpl.name}
                aria-current={on || undefined}
                onClick={() => (on ? setOpen(i) : go(i))}
                data-theme="light"
                className={`group relative aspect-[8.5/11] w-[var(--card)] shrink-0 snap-center overflow-hidden rounded-lg bg-white transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${on ? "shadow-[0_0_0_2px_var(--color-accent-deep),0_24px_48px_-24px_rgb(22_27_34/0.4)]" : "scale-[0.92] opacity-60 shadow-card"}`}
              >
                <Image src={`/resumes/${tpl.file}.png`} alt="" fill draggable={false} sizes="420px" priority={i < 2} className={`object-cover object-top ${own ? "" : "ob-breathe"}`} />
                {ready && (
                  // eslint-disable-next-line @next/next/no-img-element -- a blob URL drawn in the browser, nothing to optimise
                  <img src={ready.pic} alt="" draggable={false} className="absolute inset-0 size-full bg-white object-cover object-top transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0" />
                )}
                {!own && <span className="sr-only">{t.setting}</span>}
                {on && (
                  <span aria-hidden className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-ink/80 text-white opacity-90 transition group-hover:opacity-100">
                    <ArrowsOut className="size-5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label={t.prev} className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-surface text-ink/80 shadow-float transition hover:text-ink disabled:opacity-0 max-sm:hidden sm:left-4">
          <CaretLeft aria-hidden className="size-5" />
        </button>
        <button type="button" onClick={() => go(at + 1)} disabled={at === templates.length - 1} aria-label={t.next} className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-surface text-ink/80 shadow-float transition hover:text-ink disabled:opacity-0 max-sm:hidden sm:right-4">
          <CaretRight aria-hidden className="size-5" />
        </button>
      </section>
      <div className="mt-3 text-center">
        <p aria-live="polite" className="text-[16px] font-medium">{templates[at].name}</p>
        <p className="text-[13px] text-ink/70">
          {label(lang, templates[at].layout)}, {label(lang, templates[at].color).toLowerCase()}
        </p>
        <div className="mt-1 flex justify-center">
          {templates.map((tpl, i) => (
            <button key={tpl.file} type="button" onClick={() => go(i)} aria-label={tpl.name} aria-current={i === at || undefined} className="grid size-8 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === at ? "w-5 bg-accent-deep" : "w-1.5 bg-ink/20"}`} />
            </button>
          ))}
        </div>
      </div>

      <Dialog.Root open={shown !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") step(-1);
              if (e.key === "ArrowRight") step(1);
            }}
            className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-card bg-paper shadow-float transition duration-200 ease-out data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 sm:inset-6 lg:inset-x-[max(1.5rem,calc(50vw-34rem))]"
          >
            {shown && (
              <>
                <div className="flex items-center gap-2 border-b border-ink/10 px-3 py-2 sm:px-4">
                  <button type="button" onClick={() => step(-1)} aria-label={t.prev} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                    <CaretLeft aria-hidden className="size-5" />
                  </button>
                  <div className="min-w-0 flex-1 text-center">
                    <Dialog.Title className="truncate font-heading text-[22px] leading-tight">{shown.name}</Dialog.Title>
                    <p className="truncate text-[13px] text-ink/70">
                      {label(lang, shown.layout)}, {label(lang, shown.color).toLowerCase()}
                    </p>
                  </div>
                  <button type="button" onClick={() => step(1)} aria-label={t.next} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                    <CaretRight aria-hidden className="size-5" />
                  </button>
                  <Dialog.Close aria-label={t.close} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                    <X aria-hidden className="size-5" />
                  </Dialog.Close>
                </div>
                <div className="flex min-h-0 flex-1 flex-col bg-mist">
                  <Shown key={shown.file} tpl={shown} own={set[shown.file]} />
                </div>
                <div className="flex justify-end border-t border-ink/10 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(shown.file);
                      setOpen(null);
                    }}
                    className={buttonClass({ size: "lg" })}
                  >
                    {t.use}
                  </button>
                </div>
              </>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <Actions back="/onboarding/review">
        <button type="button" onClick={write} className={button}>
          {t.write(name)}
        </button>
      </Actions>
    </div>
  );
}

// the big view: the user's own PDF when it's set, the sample (saying so) when it couldn't be, a sheet breathing
// while it's on its way
function Shown({ tpl, own }: { tpl: (typeof templates)[number]; own: Made | "failed" | undefined }) {
  const t = text[useLang()];
  // a phone opens the page across the screen; wider screens keep the viewer's room around it
  if (own && own !== "failed") return <Pdf src={own.pdf} title={t.pdf(tpl.name)} start={typeof innerWidth === "number" && innerWidth < 640 ? 1 : 0.75} />;
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto p-6">
      {own === "failed" && <p className="text-[14px] text-ink/70">{t.sample}</p>}
      <div data-theme="light" className={`relative aspect-[8.5/11] w-full max-w-[640px] shrink-0 overflow-hidden rounded-sm bg-white shadow-float ${own ? "" : "ob-breathe"}`}>
        <Image src={`/resumes/${tpl.file}.png`} alt="" fill sizes="640px" className="object-cover object-top" />
        {!own && <span className="sr-only">{t.setting}</span>}
      </div>
    </div>
  );
}
