"use client";

import { useState, type ReactNode } from "react";
import { Switch } from "@base-ui/react/switch";
import { Moon, Sun } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader } from "../frame";

const text = copy({
  en: {
    title: "Appearance",
    lead: "How Rayume looks on this device. Your resumes stay black on white.",
    dark: "Dark mode",
    contrast: "Increase contrast",
    contrastHint: "Darker text and sharper lines.",
    links: "Underline links",
    linksHint: "Every link in text, not only the ones in paragraphs.",
  },
  "pt-BR": {
    title: "Aparência",
    lead: "Como o Rayume aparece neste dispositivo. Seus currículos continuam preto no branco.",
    dark: "Modo escuro",
    contrast: "Aumentar o contraste",
    contrastHint: "Texto mais escuro e linhas mais nítidas.",
    links: "Sublinhar links",
    linksHint: "Todo link em texto, não só os dos parágrafos.",
  },
});

// What the page is in now: the root layout's script sets these on <html> from the saved choice, else the device's.
const now = (key: "theme" | "contrast" | "links", on: string) => typeof document !== "undefined" && document.documentElement.dataset[key] === on;

// Keeps a choice on this device and has the root layout's script apply it at once.
function save(key: "theme" | "contrast" | "links", value: string) {
  try {
    localStorage.setItem(`rayume:${key}`, value);
  } catch {}
  window.dispatchEvent(new Event("rayume:theme"));
}

// /settings/appearance (only while dark mode is behind its flag). Each setting follows the device until flipped;
// flipping keeps it on this device. Underline links has no device setting, so it starts off.
export function Appearance() {
  const t = text[useLang()];
  const [dark, setDark] = useState(() => now("theme", "dark"));
  const [contrast, setContrast] = useState(() => now("contrast", "more"));
  const [links, setLinks] = useState(() => now("links", "underline"));
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/65">{t.lead}</p>
        <Row id="dark" title={t.dark} on={dark} onChange={(on) => (setDark(on), save("theme", on ? "dark" : "light"))} icon={dark ? <Moon aria-hidden weight="fill" className="size-3.5" /> : <Sun aria-hidden weight="fill" className="size-3.5" />} />
        <Row id="contrast" title={t.contrast} hint={t.contrastHint} on={contrast} onChange={(on) => (setContrast(on), save("contrast", on ? "on" : "off"))} />
        <Row id="links" title={t.links} hint={t.linksHint} on={links} onChange={(on) => (setLinks(on), save("links", on ? "on" : "off"))} />
      </main>
    </div>
  );
}

// a setting's row: its name, a line on it, and a regular-sized switch (44px to tap, the track its usual size)
function Row({ id, title, hint, on, onChange, icon }: { id: string; title: string; hint?: string; on: boolean; onChange: (on: boolean) => void; icon?: ReactNode }) {
  return (
    <div className="flex min-h-16 items-center gap-3 px-3 py-3">
      <span className="min-w-0 flex-1">
        <span id={`${id}-label`} className="block text-[15px] font-medium">{title}</span>
        {hint && <span id={`${id}-hint`} className="block text-[13px] leading-snug text-ink/65">{hint}</span>}
      </span>
      <Switch.Root
        checked={on}
        onCheckedChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="relative flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 ease-out after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none"
      >
        <Switch.Thumb className="grid size-6 place-items-center rounded-full bg-white text-ink/70 shadow-[0_2px_6px_-1px_rgb(22_27_34/0.35)] transition-transform duration-200 ease-out data-checked:translate-x-5 data-checked:text-accent-deep motion-reduce:transition-none">
          {icon}
        </Switch.Thumb>
      </Switch.Root>
    </div>
  );
}
