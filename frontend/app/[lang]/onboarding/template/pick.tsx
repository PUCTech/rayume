"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { serif } from "../../resumes/shared";
import { templates } from "../../templates/data";
import { Actions, heading, lede, next as button } from "../shell";
import { readOnboarding, saveOnboarding } from "../store";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { label } from "../../templates/labels";

const text = copy({
  en: { title: "Pick a look", lead: "Every one of them reads cleanly to an ATS. You can switch any time.", template: "Template", write: (name?: string) => `Write it in ${name}` },
  "pt-BR": { title: "Escolha um visual", lead: "Todos são lidos sem problema por um ATS. Dá para trocar quando quiser.", template: "Modelo", write: (name?: string) => `Escrever no ${name}` },
});

// One template to start in, picked from the gallery's real renders. "Use this template" on /templates arrives with
// it already picked (signup keeps it for here). Every one of them can be switched later, in the editor.
export function Template() {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [picked, setPicked] = useState(() => readOnboarding().template);
  const next = () => {
    saveOnboarding({ template: picked });
    router.push("/onboarding/write");
  };
  const name = templates.find((t) => t.file === picked)?.name;

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>{t.title}</h1>
      <p className={lede}>{t.lead}</p>
      <fieldset className="mt-7">
        <legend className="sr-only">{t.template}</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6">
          {templates.map((tpl, i) => {
            const on = picked === tpl.file;
            return (
              <label
                key={tpl.file}
                style={{ transitionDelay: `${i * 40}ms` }}
                className="group cursor-pointer transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
              >
                <input type="radio" name="template" value={tpl.file} checked={on} onChange={() => setPicked(tpl.file)} className="peer sr-only" />
                <span
                  className={`relative block aspect-[8.5/11] overflow-hidden rounded-xl bg-white transition duration-300 ease-out peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-text motion-reduce:transition-none ${on ? "-translate-y-1 shadow-[0_18px_40px_-16px_color-mix(in_srgb,var(--color-accent)_60%,transparent)] ring-2 ring-accent-deep" : "shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10 group-hover:-translate-y-0.5 group-hover:ring-ink/25"}`}
                >
                  <Image src={`/resumes/${tpl.file}.png`} alt="" fill draggable={false} sizes="(min-width: 1024px) 210px, 45vw" className={`object-cover object-top transition duration-500 motion-reduce:transition-none ${on ? "scale-[1.03]" : ""}`} />
                  {on && (
                    <span className="ob-pop absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-accent-deep text-white shadow-[0_4px_12px_-4px_color-mix(in_srgb,var(--color-accent)_70%,transparent)]">
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    </span>
                  )}
                </span>
                <span className={`mt-2.5 block text-sm font-medium transition-colors ${on ? "text-accent-text" : ""}`}>{tpl.name}</span>
                <span className="block text-xs text-ink/60">
                  {label(lang, tpl.layout)}, {label(lang, tpl.color).toLowerCase()}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Actions back="/onboarding/review">
        <button type="button" onClick={next} className={button}>
          {t.write(name)}
        </button>
      </Actions>
    </div>
  );
}
