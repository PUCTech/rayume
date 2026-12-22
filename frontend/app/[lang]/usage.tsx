"use client";

import Link from "next/link";
import { api, say } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";
import { loadedMe, updateMe, useMe } from "./resumes/store";
import { secondary } from "./resumes/shared";
import { toast } from "./toast";

const text = copy({
  en: {
    title: "Can Rayume learn from how you use it?",
    body: "Which features you use, never what you write. You can change this in Settings.",
    allow: "Allow",
    no: "No thanks",
    policy: "Privacy Policy",
  },
  "pt-BR": {
    title: "O Rayume pode aprender com o seu uso?",
    body: "Quais recursos você usa, nunca o que você escreve. Dá para mudar em Configurações.",
    allow: "Permitir",
    no: "Não permitir",
    policy: "Política de Privacidade",
  },
});

type Report = { name: "suggestion.added"; suggestion: string; edited: boolean } | { name: "suggestion.undone"; suggestion: string } | { name: "resume.downloaded"; resume_id: string };

// What only the browser sees (docs/backend/endpoints/events.md). It never gets in the way: a failure is dropped
export function report(event: Report) {
  if (loadedMe()?.preferences.usage_events) api("/events", { method: "POST", body: event }).catch(() => {});
}

// An account from before usage was in the Privacy Policy is asked once; until it answers, nothing is recorded.
export function UsageNotice({ className = "" }: { className?: string }) {
  const t = text[useLang()];
  const me = useMe();
  if (!me || me.preferences.usage_events != null) return null;
  const answer = (usage_events: boolean) => updateMe({ preferences: { usage_events } }).catch((e) => toast(say(e), { tone: "error" }));
  return (
    <section aria-label={t.title} className={`rounded-2xl bg-surface p-3.5 text-[13px] shadow-card transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0 ${className}`}>
      <p className="font-medium leading-snug text-ink">{t.title}</p>
      <p className="mt-1 leading-snug text-ink/70">
        {t.body}{" "}
        <Link href="/legal/privacy#use" className="text-accent-text underline underline-offset-2">
          {t.policy}
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => answer(true)} className={`${secondary} px-3! text-[13px]! pointer-fine:h-8!`}>
          {t.allow}
        </button>
        <button type="button" onClick={() => answer(false)} className="h-8 rounded-full px-3 font-medium text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink pointer-coarse:h-11">
          {t.no}
        </button>
      </div>
    </section>
  );
}
