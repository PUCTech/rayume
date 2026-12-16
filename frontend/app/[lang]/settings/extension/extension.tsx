"use client";

import { useState, type ReactNode } from "react";
import { ArrowSquareOut, CircleNotch } from "@/components/icons";
import { say } from "@/lib/api";
import type { Preferences } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { toast } from "../../toast";
import { extensionUrl } from "../../resumes/shared";
import { updateMe, useMe } from "../../resumes/store";
import { templates } from "../../templates/data";
import { radio, RowsSkeleton, SettingsHeader } from "../frame";

const text = copy({
  en: {
    title: "Extension",
    lead: "How the browser extension works on a job page. These follow your account, so every browser you sign in on gets them.",
    template: "Template for new resumes",
    templateHint: "What a tailored resume starts in, from the extension or the site. You can switch it in the editor.",
    action: "On a job, show",
    actionHint: "The buttons under the job the extension picked up.",
    actions: {
      ask: ["Save and Tailor", "Pick each time."],
      tailor: ["Tailor only", "One click: it saves the job and writes the resume."],
      save: ["Save only", "Collect jobs now, tailor them later on the site."],
    } as Record<Preferences["tailor_action"], [string, string]>,
    install: "Get the extension",
    saved: "Saved",
  },
  "pt-BR": {
    title: "Extensão",
    lead: "Como a extensão do navegador funciona numa vaga. Isso fica na sua conta, então vale em todo navegador onde você entrar.",
    template: "Modelo dos novos currículos",
    templateHint: "O modelo em que um currículo adaptado começa, pela extensão ou pelo site. Dá para trocar no editor.",
    action: "Numa vaga, mostrar",
    actionHint: "Os botões abaixo da vaga que a extensão leu.",
    actions: {
      ask: ["Salvar e Adaptar", "Escolher a cada vez."],
      tailor: ["Só Adaptar", "Um clique: salva a vaga e escreve o currículo."],
      save: ["Só Salvar", "Junte vagas agora e adapte depois no site."],
    },
    install: "Baixar a extensão",
    saved: "Salvo",
  },
});

const row = "flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-ink/[0.05] has-disabled:cursor-default";

// /settings/extension: each pick saves to the account at once (PATCH /me preferences), like Display language
export function Extension() {
  const t = text[useLang()];
  const me = useMe();
  const [saving, setSaving] = useState<string | null>(null);
  const pick = (key: keyof Preferences, value: string) => {
    if (!me || saving || me.preferences?.[key] === value) return;
    setSaving(`${key}:${value}`);
    updateMe({ preferences: { [key]: value } })
      .then(() => toast(t.saved))
      .catch((e) => toast(say(e), { tone: "error" }))
      .finally(() => setSaving(null));
  };
  const picked = (key: keyof Preferences, value: string) => (saving?.startsWith(`${key}:`) ? saving === `${key}:${value}` : (me?.preferences?.[key] ?? { template: "classic", tailor_action: "ask" }[key]) === value);

  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} />
      <main className="mx-auto max-w-3xl px-2 pb-24 pt-2 sm:px-4">
        <p className="px-3 pb-3 text-sm leading-relaxed text-ink/65">{t.lead}</p>
        {!me ? (
          <RowsSkeleton rows={6} />
        ) : (
          <>
            <Group id="action" title={t.action} hint={t.actionHint}>
              {(["ask", "tailor", "save"] as const).map((a) => (
                <Option key={a} name="tailor_action" title={t.actions[a][0]} hint={t.actions[a][1]} checked={picked("tailor_action", a)} busy={saving === `tailor_action:${a}`} onPick={() => pick("tailor_action", a)} />
              ))}
            </Group>
            <Group id="template" title={t.template} hint={t.templateHint}>
              {templates.map((tpl) => (
                <Option
                  key={tpl.file}
                  name="template"
                  title={tpl.name}
                  hint={`${tpl.layout} · ${tpl.color}`}
                  thumb={`/resumes/${tpl.file}.png`}
                  checked={picked("template", tpl.file)}
                  busy={saving === `template:${tpl.file}`}
                  onPick={() => pick("template", tpl.file)}
                />
              ))}
            </Group>
          </>
        )}
        <a href={extensionUrl} target="_blank" rel="noreferrer noopener" className="mx-3 mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-[15px] font-medium text-accent-text hover:underline">
          {t.install}
          <ArrowSquareOut aria-hidden className="size-4" />
        </a>
      </main>
    </div>
  );
}

function Group({ id, title, hint, children }: { id: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="mt-4 first:mt-0">
      <h2 id={id} className="px-3 pt-2 text-[15px] font-medium">{title}</h2>
      <p className="px-3 pb-2 text-[13px] leading-snug text-ink/65">{hint}</p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-col">{children}</div>
    </section>
  );
}

function Option({ name, title, hint, thumb, checked, busy, onPick }: { name: string; title: string; hint: string; thumb?: string; checked: boolean; busy: boolean; onPick: () => void }) {
  return (
    <label className={row}>
      {thumb && <img src={thumb} alt="" className="h-14 w-11 shrink-0 rounded-md bg-white object-cover object-top ring-1 ring-ink/10" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{title}</span>
        <span className="block text-[13px] leading-snug text-ink/65">{hint}</span>
      </span>
      {busy && <CircleNotch aria-hidden className="size-4 animate-spin text-ink/65 motion-reduce:animate-none" />}
      <input type="radio" name={name} checked={checked} onChange={onPick} className={radio} />
    </label>
  );
}
