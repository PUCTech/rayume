"use client";

import { useState, type ReactNode } from "react";
import { ArrowSquareOut, Briefcase, CircleNotch, CursorClick, FileText, SidebarSimple, type Icon } from "@/components/icons";
import { say } from "@/lib/api";
import type { Preferences } from "@/lib/auth";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { toast } from "../../toast";
import { extensionUrl } from "@/lib/extension";
import { updateMe, useMe } from "../../resumes/store";
import { templates } from "../../templates/data";
import { label } from "../../templates/labels";
import { radio, RowsSkeleton, SettingsHeader, SwitchRow, group, settingsMain } from "../frame";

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
    pages: "On job pages",
    pageButton: "Rayume button on job pages",
    pageButtonHint: "A Tailor with Rayume button on LinkedIn, Greenhouse, Lever, Ashby, Workday, Indeed and Gupy jobs, so you don't need the toolbar.",
    sidePanel: "Open in the side panel",
    sidePanelHint: "Rayume stays open beside the page and follows the job you're on, instead of a popup that closes when you click away.",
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
    pages: "Nas páginas de vagas",
    pageButton: "Botão do Rayume nas vagas",
    pageButtonHint: "Um botão Adaptar com o Rayume nas vagas do LinkedIn, Greenhouse, Lever, Ashby, Workday, Indeed e Gupy, sem precisar da barra do navegador.",
    sidePanel: "Abrir no painel lateral",
    sidePanelHint: "O Rayume fica aberto ao lado da página e acompanha a vaga em que você está, em vez de um pop-up que fecha quando você clica fora.",
    install: "Baixar a extensão",
    saved: "Salvo",
  },
});

// what an account that never picked gets (backend Preferences)
const defaults: Preferences = { template: "classic", master_setup: null, skill_groups: [], tailor_action: "ask", page_button: true, side_panel: false, summary: true, past_jobs_until: null, usage_events: null, reminder_emails: true, bell_seen_at: null };
const row = "flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 transition-colors duration-200 first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.025] has-checked:bg-accent/[0.04] has-disabled:cursor-default";

// /settings/extension: each pick saves to the account at once (PATCH /me preferences), like Display language
export function Extension() {
  const lang = useLang();
  const t = text[lang];
  const me = useMe();
  const [saving, setSaving] = useState<string | null>(null);
  const pick = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    if (!me || saving || me.preferences?.[key] === value) return;
    setSaving(`${key}:${value}`);
    updateMe({ preferences: { [key]: value } })
      .then(() => toast(t.saved))
      .catch((e) => toast(say(e), { tone: "error" }))
      .finally(() => setSaving(null));
  };
  const picked = <K extends keyof Preferences>(key: K, value: Preferences[K]) => (saving?.startsWith(`${key}:`) ? saving === `${key}:${value}` : (me?.preferences?.[key] ?? defaults[key]) === value);

  return (
    <div className="text-ink">
      <SettingsHeader title={t.title} lead={t.lead} />
      <main className={settingsMain}>
        {!me ? (
          <RowsSkeleton rows={6} />
        ) : (
          <>
            <section>
              <h2 className="pb-3 text-[15px] font-medium">{t.pages}</h2>
              <div className={group}>
              <SwitchRow id="page-button" Icon={CursorClick} title={t.pageButton} hint={t.pageButtonHint} on={picked("page_button", true)} onChange={(on) => pick("page_button", on)} />
              <SwitchRow id="side-panel" Icon={SidebarSimple} title={t.sidePanel} hint={t.sidePanelHint} on={picked("side_panel", true)} onChange={(on) => pick("side_panel", on)} />
              </div>
            </section>
            <Group id="action" Icon={Briefcase} title={t.action} hint={t.actionHint}>
              {(["ask", "tailor", "save"] as const).map((a) => (
                <Option key={a} name="tailor_action" title={t.actions[a][0]} hint={t.actions[a][1]} checked={picked("tailor_action", a)} busy={saving === `tailor_action:${a}`} onPick={() => pick("tailor_action", a)} />
              ))}
            </Group>
            <Group id="template" Icon={FileText} title={t.template} hint={t.templateHint}>
              {templates.map((tpl) => (
                <Option
                  key={tpl.file}
                  name="template"
                  title={tpl.name}
                  hint={`${label(lang, tpl.layout)} · ${label(lang, tpl.color)}`}
                  thumb={`/resumes/${tpl.file}.png`}
                  checked={picked("template", tpl.file)}
                  busy={saving === `template:${tpl.file}`}
                  onPick={() => pick("template", tpl.file)}
                />
              ))}
            </Group>
          </>
        )}
        <a href={extensionUrl} target="_blank" rel="noreferrer noopener" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full text-[15px] font-medium text-accent-text hover:underline">
          {t.install}
          <ArrowSquareOut aria-hidden className="size-4" />
        </a>
      </main>
    </div>
  );
}

// a set of radios under its heading: the icon on the heading's line, as on SettingsRow
function Group({ id, Icon, title, hint, children }: { id: string; Icon: Icon; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="flex items-start gap-3 pb-3">
        <Icon aria-hidden className="size-5 shrink-0 translate-y-px text-ink/75" />
        <div>
          <h2 id={id} className="text-[15px] font-medium leading-[22px]">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-snug text-ink/70">{hint}</p>
        </div>
      </div>
      <div role="radiogroup" aria-labelledby={id} className={group}>{children}</div>
    </section>
  );
}

function Option({ name, title, hint, thumb, checked, busy, onPick }: { name: string; title: string; hint: string; thumb?: string; checked: boolean; busy: boolean; onPick: () => void }) {
  return (
    <label className={row}>
      {thumb && <img src={thumb} alt="" className="h-14 w-11 shrink-0 rounded-md bg-white object-cover object-top shadow-card" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{title}</span>
        <span className="block text-[13px] leading-snug text-ink/70">{hint}</span>
      </span>
      {busy && <CircleNotch aria-hidden className="size-4 animate-spin text-ink/65 motion-reduce:animate-none" />}
      <input type="radio" name={name} checked={checked} onChange={onPick} className={radio} />
    </label>
  );
}
