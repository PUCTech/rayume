"use client";

import { useState, type ReactNode } from "react";
import { Switch } from "@base-ui/react/switch";
import { CircleHalfTilt, Eye, Moon, PersonArmsSpread, PersonSimpleWalk, Sun, TextUnderline, type Icon } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader, SettingsRow } from "../frame";

const text = copy({
  en: {
    title: "Appearance",
    lead: "How Rayume looks on this device. Your resumes stay black on white.",
    dark: "Dark mode",
    a11y: "Accessibility",
    a11yHint: "Contrast, colors, links and motion.",
    a11yLead: "Make Rayume easier to read on this device.",
    contrast: "Increase contrast",
    contrastHint: "Black and white grounds, darker text and sharper lines.",
    links: "Underline links",
    linksHint: "Every link in text, not only the ones in paragraphs.",
    colors: "Color-blind friendly colors",
    colorsHint: "Errors, warnings and successes in colors red-green color blindness tells apart.",
    motion: "Reduce motion",
    motionHint: "Pages hold still: no slides, fades or moving backgrounds.",
  },
  "pt-BR": {
    title: "Aparência",
    lead: "Como o Rayume aparece neste dispositivo. Seus currículos continuam preto no branco.",
    dark: "Modo escuro",
    a11y: "Acessibilidade",
    a11yHint: "Contraste, cores, links e movimento.",
    a11yLead: "Deixe o Rayume mais fácil de ler neste dispositivo.",
    contrast: "Aumentar o contraste",
    contrastHint: "Fundos preto e branco, texto mais escuro e linhas mais nítidas.",
    links: "Sublinhar links",
    linksHint: "Todo link em texto, não só os dos parágrafos.",
    colors: "Cores para daltonismo",
    colorsHint: "Erros, avisos e sucessos em cores que o daltonismo vermelho-verde distingue.",
    motion: "Reduzir movimento",
    motionHint: "As páginas ficam paradas: sem deslizes, esmaecimentos ou fundos em movimento.",
  },
});

type Key = "theme" | "contrast" | "links" | "motion" | "colors";

// What the page is in now: the root layout's script sets these on <html> from the saved choice, else the device's.
const now = (key: Key, on: string) => typeof document !== "undefined" && document.documentElement.dataset[key] === on;

// Keeps a choice on this device and has the root layout's script apply it at once.
function save(key: Key, value: string) {
  try {
    localStorage.setItem(`rayume:${key}`, value);
  } catch {}
  window.dispatchEvent(new Event("rayume:theme"));
}

// /settings/appearance (only while dark mode is behind its flag): Dark mode, and Accessibility under its own page,
// as Account and data's topics. Each setting follows the device until flipped; flipping keeps it on this device.
export function Appearance() {
  const t = text[useLang()];
  const [dark, setDark] = useState(() => now("theme", "dark"));
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/65">{t.lead}</p>
        <Row
          id="dark"
          Icon={Moon}
          title={t.dark}
          on={dark}
          onChange={(on) => (setDark(on), save("theme", on ? "dark" : "light"))}
          thumb={dark ? <Moon aria-hidden weight="fill" className="size-3.5" /> : <Sun aria-hidden weight="fill" className="size-3.5" />}
        />
        <ul className="flex flex-col">
          <SettingsRow href="/settings/appearance/accessibility" Icon={PersonArmsSpread} title={t.a11y} hint={t.a11yHint} />
        </ul>
      </main>
    </div>
  );
}

// /settings/appearance/accessibility: Increase contrast and Reduce motion (each follows the device until flipped),
// Color-blind friendly colors and Underline links (no device setting, so off until turned on)
export function Accessibility() {
  const t = text[useLang()];
  const [contrast, setContrast] = useState(() => now("contrast", "more"));
  const [links, setLinks] = useState(() => now("links", "underline"));
  const [motion, setMotion] = useState(() => now("motion", "reduce"));
  const [colors, setColors] = useState(() => now("colors", "colorblind"));
  return (
    <div className="text-ink">
      <SettingsHeader title={t.a11y} back="/settings/appearance" />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/65">{t.a11yLead}</p>
        <Row id="contrast" Icon={CircleHalfTilt} title={t.contrast} hint={t.contrastHint} on={contrast} onChange={(on) => (setContrast(on), save("contrast", on ? "on" : "off"))} />
        <Row id="colors" Icon={Eye} title={t.colors} hint={t.colorsHint} on={colors} onChange={(on) => (setColors(on), save("colors", on ? "on" : "off"))} />
        <Row id="links" Icon={TextUnderline} title={t.links} hint={t.linksHint} on={links} onChange={(on) => (setLinks(on), save("links", on ? "on" : "off"))} />
        <Row id="motion" Icon={PersonSimpleWalk} title={t.motion} hint={t.motionHint} on={motion} onChange={(on) => (setMotion(on), save("motion", on ? "on" : "off"))} />
      </main>
    </div>
  );
}

// a setting's row, laid out as SettingsRow (icon, name, a line on it) with a regular-sized switch in place of the
// caret: 44px to tap, the track its usual size
function Row({ id, Icon, title, hint, on, onChange, thumb }: { id: string; Icon: Icon; title: string; hint?: string; on: boolean; onChange: (on: boolean) => void; thumb?: ReactNode }) {
  return (
    <div className="flex min-h-16 items-center gap-3 px-3 py-3">
      {/* the icon sits on the title's line, with or without a hint under it */}
      <span className="flex min-w-0 flex-1 items-start gap-4">
        <Icon aria-hidden className="size-[22px] shrink-0 text-ink/80" />
        <span className="min-w-0 flex-1">
          <span id={`${id}-label`} className="block text-[15px] font-medium leading-[22px]">{title}</span>
          {hint && <span id={`${id}-hint`} className="block text-[13px] leading-snug text-ink/65">{hint}</span>}
        </span>
      </span>
      <Switch.Root
        checked={on}
        onCheckedChange={onChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="relative flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 ease-out after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none"
      >
        <Switch.Thumb className="grid size-6 place-items-center rounded-full bg-white text-ink/70 shadow-[0_2px_6px_-1px_rgb(22_27_34/0.35)] transition-transform duration-200 ease-out data-checked:translate-x-5 data-checked:text-accent-deep motion-reduce:transition-none">
          {thumb}
        </Switch.Thumb>
      </Switch.Root>
    </div>
  );
}
