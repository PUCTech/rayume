import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { copy, type Lang } from "@/lib/i18n";
import { getLang } from "./server-lang";

// The footer's link to status.rayume.com (Better Stack, docs/services/README.md), saying what the page says.
// Calm is plain ink, no colour (design doc: status colour is absent from a calm screen); trouble gets its status
// colour and words. When the page doesn't answer, the link says nothing it can't know.
const page = "https://status.rayume.com";

const states = {
  operational: { tone: "text-ink/65", dot: "bg-ink/30" },
  maintenance: { tone: "text-ink/65", dot: "bg-accent" },
  degraded: { tone: "text-warning-text", dot: "bg-warning" },
  downtime: { tone: "text-error-text", dot: "bg-error" },
} as const;

const words = copy<Record<keyof typeof states | "plain", string>>({
  en: { operational: "All systems normal", maintenance: "Scheduled maintenance", degraded: "Some services are slow", downtime: "Some services are down", plain: "Service status" },
  "pt-BR": { operational: "Tudo funcionando", maintenance: "Manutenção programada", degraded: "Alguns serviços estão lentos", downtime: "Alguns serviços estão fora do ar", plain: "Status dos serviços" },
});

type State = keyof typeof states;

async function current(): Promise<State | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${page}/index.json`, { signal: AbortSignal.timeout(3000) });
    const state = (await res.json())?.data?.attributes?.aggregate_state;
    return state in states ? state : null;
  } catch {
    return null;
  }
}

const link = "mt-4 inline-flex items-center gap-2 pointer-coarse:min-h-11 transition hover:text-ink";

// Read per request, after the shell: kept out of the prerender and the router's prefetch of every page that links
// here (a cached status in that prefetch left it pending in the browser on the next navigation). The data itself is
// cached for a minute in current().
async function Live({ lang }: { lang: Lang }) {
  await connection();
  const state = await current();
  if (!state) return <Plain lang={lang} />;
  const { tone, dot } = states[state];
  return (
    <a href={page} className={`${link} ${tone}`}>
      <span aria-hidden className={`size-2 rounded-full ${dot}`} />
      {words[lang][state]}
    </a>
  );
}

const Plain = ({ lang }: { lang: Lang }) => (
  <a href={page} className={`${link} text-ink/65`}>
    {words[lang].plain}
  </a>
);

export async function Status() {
  const lang = await getLang();
  return (
    <Suspense fallback={<Plain lang={lang} />}>
      <Live lang={lang} />
    </Suspense>
  );
}
