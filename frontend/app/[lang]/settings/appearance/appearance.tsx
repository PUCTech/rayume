"use client";

import { useState } from "react";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { radio, SettingsHeader } from "../frame";

const themes = ["system", "light", "dark"] as const;
type Theme = (typeof themes)[number];

const text = copy({
  en: {
    title: "Appearance",
    lead: "How Rayume looks on this device. Your resumes stay black on white.",
    themes: { system: "Match my device", light: "Light", dark: "Dark" },
  },
  "pt-BR": {
    title: "Aparência",
    lead: "Como o Rayume aparece neste dispositivo. Seus currículos continuam preto no branco.",
    themes: { system: "Igual ao dispositivo", light: "Claro", dark: "Escuro" },
  },
});

// /settings/appearance (only while dark mode is behind its flag): light, dark, or the device's, kept on this device;
// the root layout's script reads it before the first paint and follows the "rayume:theme" event, so it applies at once
export function Appearance() {
  const t = text[useLang()];
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const v = localStorage.getItem("rayume:theme");
      return v === "light" || v === "dark" ? v : "system";
    } catch {
      return "system";
    }
  });
  const choose = (next: Theme) => {
    setTheme(next);
    try {
      if (next === "system") localStorage.removeItem("rayume:theme");
      else localStorage.setItem("rayume:theme", next);
    } catch {}
    window.dispatchEvent(new Event("rayume:theme"));
  };
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p id="appearance-lead" className="px-3 pb-3 text-sm leading-relaxed text-ink/60">{t.lead}</p>
        <div role="radiogroup" aria-labelledby="appearance-lead" className="flex flex-col">
          {themes.map((k) => (
            <label key={k} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-ink/[0.05]">
              <span className="min-w-0 flex-1 text-[15px] font-medium">{t.themes[k]}</span>
              <input type="radio" name="theme" value={k} checked={theme === k} onChange={() => choose(k)} className={radio} />
            </label>
          ))}
        </div>
      </main>
    </div>
  );
}
