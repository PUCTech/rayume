import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";

// The footer's link to status.rayume.com (Better Stack, docs/services/README.md), saying what the page says.
// Calm is plain ink, no colour (design doc: status colour is absent from a calm screen); trouble gets its status
// colour and words. When the page doesn't answer, the link says nothing it can't know.
const page = "https://status.rayume.com";

const states = {
  operational: { text: "All systems normal", tone: "text-ink/60", dot: "bg-ink/30" },
  maintenance: { text: "Scheduled maintenance", tone: "text-ink/60", dot: "bg-accent" },
  degraded: { text: "Some services are slow", tone: "text-warning-text", dot: "bg-warning" },
  downtime: { text: "Some services are down", tone: "text-error-text", dot: "bg-error" },
} as const;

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

const link = "mt-4 inline-flex items-center gap-2 transition hover:text-ink";

// Read per request, after the shell: kept out of the prerender and the router's prefetch of every page that links
// here (a cached status in that prefetch left it pending in the browser on the next navigation). The data itself is
// cached for a minute in current().
async function Live() {
  await connection();
  const state = await current();
  if (!state) return <Plain />;
  const { text, tone, dot } = states[state];
  return (
    <a href={page} className={`${link} ${tone}`}>
      <span aria-hidden className={`size-2 rounded-full ${dot}`} />
      {text}
    </a>
  );
}

const Plain = () => (
  <a href={page} className={`${link} text-ink/60`}>
    Service status
  </a>
);

export function Status() {
  return (
    <Suspense fallback={<Plain />}>
      <Live />
    </Suspense>
  );
}
