"use client";

import { useState } from "react";
import { CircleNotch, Translate } from "@/components/icons";
import { copy, langs, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";
import { switchLanguage } from "../../language";
import { radio, SettingsHeader, SettingsRow, group, settingsMain } from "../frame";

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
      <SettingsHeader title={t.title} lead={t.lead} />
      <main className={settingsMain}>
        <ul className={group}>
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
      <main className={settingsMain}>
        <p id="display-lead" className="max-w-[52ch] pb-6 text-[15px] leading-relaxed text-ink/70">{t.displayLead}</p>
        <div role="radiogroup" aria-labelledby="display-lead" className={group}>
          {langs.map((l) => (
            <label key={l} className="flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 transition-colors duration-200 first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.025] has-disabled:cursor-default has-disabled:hover:bg-transparent">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{t.names[l]}</span>
                {native[l] !== t.names[l] && (
                  <span lang={l} className="block text-[13px] text-ink/70">
                    {native[l]}
                  </span>
                )}
              </span>
              {picked === l && <CircleNotch aria-hidden className="size-4 animate-spin text-ink/65 motion-reduce:animate-none" />}
              <input
                type="radio"
                name="display-language"
                value={l}
                checked={(picked ?? lang) === l}
                disabled={!!picked && picked !== l}
                onChange={() => pick(l)}
                className={radio}
              />
            </label>
          ))}
        </div>
      </main>
    </div>
  );
}
