"use client";

import { useState } from "react";
import { CircleHalfTilt, Eye, Moon, PersonArmsSpread, PersonSimpleWalk, Sun, TextUnderline } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader, SettingsRow, SwitchRow } from "../frame";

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
        <SwitchRow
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
        <SwitchRow id="contrast" Icon={CircleHalfTilt} title={t.contrast} hint={t.contrastHint} on={contrast} onChange={(on) => (setContrast(on), save("contrast", on ? "on" : "off"))} />
        <SwitchRow id="colors" Icon={Eye} title={t.colors} hint={t.colorsHint} on={colors} onChange={(on) => (setColors(on), save("colors", on ? "on" : "off"))} />
        <SwitchRow id="links" Icon={TextUnderline} title={t.links} hint={t.linksHint} on={links} onChange={(on) => (setLinks(on), save("links", on ? "on" : "off"))} />
        <SwitchRow id="motion" Icon={PersonSimpleWalk} title={t.motion} hint={t.motionHint} on={motion} onChange={(on) => (setMotion(on), save("motion", on ? "on" : "off"))} />
      </main>
    </div>
  );
}
