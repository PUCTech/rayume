"use client";

import { useState } from "react";
import { CircleNotch, Translate } from "@/components/icons";
import { copy, langs, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import { switchLanguage } from "../../language";
import { SettingsHeader, SettingsRow } from "../frame";

const text = copy({
  en: {
    title: "Languages",
    lead: "Choose the language Rayume speaks to you in.",
    display: "Display language",
    displayHint: "Rayume's pages, buttons and emails.",
    displayLead: "The language of Rayume's pages, buttons and emails on this account. Your resumes keep their own language.",
    // each language in the page's language
    names: { en: "English", "pt-BR": "Portuguese (Brazil)" } as Record<Lang, string>,
  },
  "pt-BR": {
    title: "Idiomas",
    lead: "Escolha o idioma em que o Rayume fala com você.",
    display: "Idioma de exibição",
    displayHint: "Páginas, botões e emails do Rayume.",
    displayLead: "O idioma das páginas, botões e emails do Rayume nesta conta. Seus currículos mantêm o idioma deles.",
    names: { en: "Inglês", "pt-BR": "Português (Brasil)" },
  },
});

// each language in its own words, under its name when they differ (X's list)
const native: Record<Lang, string> = { en: "English", "pt-BR": "Português (Brasil)" };

// /settings/languages: the rows X has, one per language setting, each opening its own page
export function Languages() {
  const lang = useLang();
  const t = text[lang];
  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm text-ink/60">{t.lead}</p>
        <ul className="flex flex-col">
          <SettingsRow href="/settings/languages/display" Icon={Translate} title={t.display} hint={t.displayHint} value={t.names[lang]} />
        </ul>
      </main>
    </div>
  );
}

// /settings/languages/display: a radio per language; picking one switches the whole app at once, saved to the
// account (switchLanguage), so there's no Save
export function DisplayLanguage() {
  const lang = useLang();
  const t = text[lang];
  const [picked, setPicked] = useState<Lang | null>(null);
  const pick = (l: Lang) => {
    if (l === lang || picked) return;
    setPicked(l);
    switchLanguage(l);
  };
  return (
    <div className="text-ink">
      <SettingsHeader title={t.display} back="/settings/languages" />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p id="display-lead" className="px-3 pb-3 text-sm leading-relaxed text-ink/60">{t.displayLead}</p>
        <div role="radiogroup" aria-labelledby="display-lead" className="flex flex-col">
          {langs.map((l) => (
            <label key={l} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-ink/[0.05] has-disabled:cursor-default has-disabled:hover:bg-transparent">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{t.names[l]}</span>
                {native[l] !== t.names[l] && (
                  <span lang={l} className="block text-sm text-ink/55">
                    {native[l]}
                  </span>
                )}
              </span>
              {picked === l && <CircleNotch aria-hidden className="size-4 animate-spin text-ink/50 motion-reduce:animate-none" />}
              <input
                type="radio"
                name="display-language"
                value={l}
                checked={(picked ?? lang) === l}
                disabled={!!picked && picked !== l}
                onChange={() => pick(l)}
                className="size-5 shrink-0 cursor-[inherit] appearance-none rounded-full border-2 border-ink/35 transition-[border] duration-200 ease-out checked:border-[6px] checked:border-accent-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text motion-reduce:transition-none"
              />
            </label>
          ))}
        </div>
      </main>
    </div>
  );
}
