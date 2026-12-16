"use client";

import { useState } from "react";
import { Switch } from "@base-ui/react/switch";
import { Moon, Sun } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { SettingsHeader } from "../frame";

const text = copy({
  en: { title: "Appearance", lead: "How Rayume looks on this device. Your resumes stay black on white.", dark: "Dark mode" },
  "pt-BR": { title: "Aparência", lead: "Como o Rayume aparece neste dispositivo. Seus currículos continuam preto no branco.", dark: "Modo escuro" },
});

// whatever the page is in now: the root layout's script sets it from the saved choice, else the device's
const isDark = () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";

// /settings/appearance (only while dark mode is behind its flag). Until you flip the switch it follows your device;
// flipping it keeps light or dark on this device ("rayume:theme"), which the root layout's script applies at once.
export function Appearance() {
  const t = text[useLang()];
  const [dark, setDark] = useState(isDark);
  const flip = (on: boolean) => {
    setDark(on);
    try {
      localStorage.setItem("rayume:theme", on ? "dark" : "light");
    } catch {}
    window.dispatchEvent(new Event("rayume:theme"));
  };
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/60">{t.lead}</p>
        <div className="flex min-h-16 items-center gap-3 px-3 py-3">
          <span id="dark-label" className="min-w-0 flex-1 text-[15px] font-medium">{t.dark}</span>
          <Switch.Root
            checked={dark}
            onCheckedChange={flip}
            aria-labelledby="dark-label"
            // 44px to tap, the track stays its regular size
            className="relative flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 ease-out after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none"
          >
            <Switch.Thumb className="grid size-6 place-items-center rounded-full bg-white text-ink/70 shadow-[0_2px_6px_-1px_rgb(22_27_34/0.35)] transition-transform duration-200 ease-out data-checked:translate-x-5 data-checked:text-accent-deep motion-reduce:transition-none">
              {dark ? <Moon aria-hidden weight="fill" className="size-3.5" /> : <Sun aria-hidden weight="fill" className="size-3.5" />}
            </Switch.Thumb>
          </Switch.Root>
        </div>
      </main>
    </div>
  );
}
