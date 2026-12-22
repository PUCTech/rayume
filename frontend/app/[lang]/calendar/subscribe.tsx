"use client";

import { useId, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowSquareOut, Check, Copy, X } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { say } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { input } from "../(auth)/form";
import { ask } from "../confirm";
import { useLang } from "../lang";
import { primary, secondary } from "../resumes/shared";
import { turnOffFeed, turnOnFeed } from "../resumes/store";
import { toast } from "../toast";

const text = copy({
  en: {
    title: "See it in your own calendar",
    lead: "Rayume gives you a private address, and Google Calendar, Apple Calendar or Outlook keeps itself up to date from it.",
    holds: "It carries each event's company, role, type, time and place. Your notes and resumes stay here.",
    turnOn: "Turn on",
    address: "Your private address",
    once: "Copy it now: it's shown only once. Anyone who has it can see your events, so don't share it.",
    copy: "Copy",
    copied: "Copied",
    paste: "Copy the address, then paste it in",
    google: "Google Calendar",
    apple: "Open in Apple Calendar",
    delay: "Google Calendar can take up to a day to show a change.",
    on: "Your private address is on. It was shown once, so if you've lost it, make a new one.",
    again: "Make a new address",
    againTitle: "Make a new address?",
    againBody: "The one you have now stops working, and calendars that use it need the new one.",
    off: "Turn off",
    offTitle: "Turn off your address?",
    offBody: "Calendars that use it stop getting your events.",
    isOff: "The address no longer works",
    close: "Close",
  },
  "pt-BR": {
    title: "Veja no seu próprio calendário",
    lead: "O Rayume cria um endereço privado, e o Google Agenda, o Calendário da Apple ou o Outlook se atualizam por ele.",
    holds: "Ele leva a empresa, o cargo, o tipo, o horário e o local de cada evento. Suas anotações e currículos ficam aqui.",
    turnOn: "Ativar",
    address: "Seu endereço privado",
    once: "Copie agora: ele só aparece uma vez. Quem tiver o endereço vê seus eventos, então não compartilhe.",
    copy: "Copiar",
    copied: "Copiado",
    paste: "Copie o endereço e cole no",
    google: "Google Agenda",
    apple: "Abrir no Calendário da Apple",
    delay: "O Google Agenda pode levar até um dia para mostrar uma mudança.",
    on: "Seu endereço privado está ativo. Ele só aparece uma vez: se você o perdeu, crie um novo.",
    again: "Criar um novo endereço",
    againTitle: "Criar um novo endereço?",
    againBody: "O atual para de funcionar, e os calendários que o usam vão precisar do novo.",
    off: "Desativar",
    offTitle: "Desativar seu endereço?",
    offBody: "Os calendários que o usam param de receber seus eventos.",
    isOff: "O endereço não funciona mais",
    close: "Fechar",
  },
});

// Google's and Outlook's own "add by address" pages: the secret is pasted there, never put in a link to them
const google = "https://calendar.google.com/calendar/r/settings/addbyurl";
const outlook = "https://outlook.live.com/calendar/0/addcalendar";

export function Subscribe({ open, on, onClose }: { open: boolean; on: boolean; onClose: () => void }) {
  const t = text[useLang()];
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const id = useId();
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    await work().catch((e) => toast(say(e), { tone: "error" }));
    setBusy(false);
  };
  const turnOn = () => run(async () => setUrl(await turnOnFeed()));
  const again = async () => (await ask({ title: t.againTitle, body: t.againBody, action: t.again })) && turnOn();
  const turnOff = async () =>
    (await ask({ title: t.offTitle, body: t.offBody, action: t.off })) &&
    run(async () => {
      await turnOffFeed();
      setUrl("");
      toast(t.isOff);
    });
  const out = "inline-flex items-center gap-1 font-medium text-accent-text underline-offset-2 hover:underline pointer-coarse:py-2";
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()} onOpenChangeComplete={(o) => !o && setUrl("")}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-surface p-5 text-ink shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="font-heading max-w-[20ch] text-[26px] leading-tight tracking-[-0.015em]">{t.title}</Dialog.Title>
            <Dialog.Close aria-label={t.close} className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink/75">{t.lead}</Dialog.Description>
          {url ? (
            <div className="transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none">
              <label htmlFor={id} className="mt-5 block text-sm font-medium">
                {t.address}
              </label>
              <div className="flex items-end gap-2">
                <input id={id} readOnly value={url} onFocus={(e) => e.target.select()} aria-describedby={`${id}-once`} className={`${input} min-w-0 flex-1`} />
                <button type="button" onClick={() => copyToClipboard(url)} className={`${primary} mb-0.5`}>
                  {isCopied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
                  <span aria-live="polite">{isCopied ? t.copied : t.copy}</span>
                </button>
              </div>
              <p id={`${id}-once`} className="mt-2 text-[13px] leading-relaxed text-ink/70">
                {t.once}
              </p>
              <div className="mt-5 grid gap-1 border-t border-ink/10 pt-4 text-[14px]">
                <p className="flex flex-wrap items-center gap-x-3">
                  {t.paste}
                  {[
                    [t.google, google],
                    ["Outlook", outlook],
                  ].map(([name, href]) => (
                    <a key={name} href={href} target="_blank" rel="noreferrer noopener" className={out}>
                      {name}
                      <ArrowSquareOut aria-hidden className="size-3.5" />
                    </a>
                  ))}
                </p>
                <p>
                  <a href={url.replace(/^https?:/, "webcal:")} className={out}>
                    {t.apple}
                  </a>
                </p>
                <p className="mt-1 text-[13px] text-ink/70">{t.delay}</p>
              </div>
            </div>
          ) : (
            <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink/75">{on ? t.on : t.holds}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {on ? (
              <>
                <button type="button" disabled={busy} onClick={again} className={secondary}>
                  {t.again}
                </button>
                <button type="button" disabled={busy} onClick={turnOff} className={secondary}>
                  {t.off}
                </button>
              </>
            ) : (
              <button type="button" disabled={busy} onClick={turnOn} className={primary}>
                {t.turnOn}
              </button>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
