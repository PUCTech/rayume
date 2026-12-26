"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Popover } from "@base-ui/react/popover";
import { Bell as BellIcon, PaperPlaneTilt } from "@/components/icons";
import { say } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { kindIcon, kindTile, sayTime } from "./calendar/parts";
import { useLang } from "./lang";
import { isNew, newsOf, type News } from "./news-of";
import { reloadCalendar, updateMe, useCalendar, useJobs, useJobsError, useMe } from "./resumes/store";
import { toast } from "./toast";

const DAY = 86_400_000;
const text = copy({
  en: {
    title: "Notifications",
    fresh: (n: number) => `${n} new`,
    isNew: "New",
    empty: "Nothing due. Interviews, dates and jobs to follow up on show up here.",
    failed: "Couldn't load your notifications. Reload to try again.",
    kinds: { interview: "Interview tomorrow", follow_up: "Follow up today", deadline: "Due today", other: "On your calendar today", quiet: "Time to follow up" },
    ago: (n: number) => `applied ${n} days ago`,
  },
  "pt-BR": {
    title: "Notificações",
    fresh: (n: number) => (n === 1 ? "1 nova" : `${n} novas`),
    isNew: "Nova",
    empty: "Nada por agora. Entrevistas, datas e vagas para cobrar resposta aparecem aqui.",
    failed: "Não deu para carregar suas notificações. Recarregue para tentar de novo.",
    kinds: { interview: "Entrevista amanhã", follow_up: "Cobrar resposta hoje", deadline: "Prazo hoje", other: "Hoje no seu calendário", quiet: "Hora de cobrar resposta" },
    ago: (n: number) => `candidatura enviada há ${n} dias`,
  },
});

// The bell in the shell: at the top of the sidebar, and in a phone's bar. Opening it marks everything as seen
export function Bell({ compact }: { compact?: boolean }) {
  const t = text[useLang()];
  const me = useMe();
  const jobs = useJobs();
  const jobsError = useJobsError();
  const { data: calendar, error } = useCalendar();
  const [open, setOpen] = useState(false);
  // when it was last opened before this time, so what's new keeps its dot while the panel is open
  const [before, setBefore] = useState<string | null>(null);

  // no live connection: read again when the person comes back to the tab
  useEffect(() => {
    const back = () => document.visibilityState === "visible" && reloadCalendar();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);

  const news = me && jobs && calendar ? newsOf(jobs, calendar) : undefined;
  const seen = me?.preferences.bell_seen_at ?? null;
  const fresh = news?.filter((n) => isNew(n, seen)).length ?? 0;
  const change = (now: boolean) => {
    setOpen(now);
    if (!now) return;
    setBefore(seen);
    if (fresh) updateMe({ preferences: { bell_seen_at: new Date().toISOString() } }).catch((e) => toast(say(e), { tone: "error" }));
  };

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger
        aria-label={fresh ? `${t.title}, ${t.fresh(fresh)}` : t.title}
        className={`relative grid shrink-0 place-items-center rounded-full text-ink/70 transition duration-200 hover:bg-ink/5 hover:text-ink active:scale-95 data-popup-open:bg-ink/5 data-popup-open:text-ink ${compact ? "size-11" : "size-9 pointer-coarse:size-11"}`}
      >
        <BellIcon aria-hidden weight={open ? "fill" : "regular"} className={compact ? "size-5" : "size-[18px]"} />
        {fresh > 0 && (
          <span aria-hidden className={`absolute size-2 rounded-full bg-accent ring-2 ring-paper transition duration-300 ease-out motion-reduce:transition-none starting:scale-0 ${compact ? "right-3 top-2.5" : "right-2 top-1.5 pointer-coarse:right-3 pointer-coarse:top-2.5"}`} />
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align={compact ? "end" : "start"} sideOffset={6} collisionPadding={12} className="z-60 outline-none">
          <Popover.Popup className="w-[min(22rem,calc(100vw-1.5rem))] origin-(--transform-origin) rounded-2xl bg-surface p-1.5 text-ink shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Popover.Title className="px-2.5 pb-1.5 pt-2 text-[14px] font-medium">{t.title}</Popover.Title>
            {news?.length ? (
              <ul className="max-h-[min(26rem,60dvh)] overflow-y-auto">
                {news.map((n) => (
                  <li key={n.id}>
                    <Item n={n} fresh={isNew(n, before)} onGo={() => setOpen(false)} />
                  </li>
                ))}
              </ul>
            ) : news || error || jobsError ? (
              <p className="px-2.5 pb-3 text-[14px] leading-snug text-ink/70">{news ? t.empty : t.failed}</p>
            ) : (
              <Skeleton />
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Item({ n: { kind, j, e }, fresh, onGo }: { n: News; fresh: boolean; onGo: () => void }) {
  const t = text[useLang()];
  const Icon = kind === "quiet" ? PaperPlaneTilt : kindIcon[kind];
  const detail = kind === "quiet" ? t.ago(Math.round((Date.parse(new Date().toLocaleDateString("en-CA")) - Date.parse(j.applied!)) / DAY)) : e && sayTime(e);
  return (
    <Link
      href={kind === "interview" ? `/prep/${j.id}` : `/jobs?job=${j.id}`}
      onClick={onGo}
      className="flex items-start gap-3 rounded-xl p-2.5 outline-none transition-colors duration-150 hover:bg-ink/5 focus-visible:bg-ink/5"
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${kindTile(kind === "quiet" ? "follow_up" : kind)}`}>
        <Icon aria-hidden className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium leading-snug [overflow-wrap:anywhere]">{`${t.kinds[kind]}: ${j.company}`}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-ink/70 [overflow-wrap:anywhere]">{detail ? `${j.title}, ${detail}` : j.title}</span>
      </span>
      {fresh && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent">
          <span className="sr-only">{t.isNew}</span>
        </span>
      )}
    </Link>
  );
}

const Skeleton = () => (
  <div aria-hidden className="space-y-1 pb-1">
    {[0, 1].map((i) => (
      <div key={i} className="flex animate-pulse items-start gap-3 p-2.5 motion-reduce:animate-none">
        <span className="size-8 shrink-0 rounded-lg bg-mist" />
        <span className="flex-1 space-y-2 pt-1">
          <span className="block h-3.5 w-3/5 rounded bg-mist" />
          <span className="block h-3 w-2/5 rounded bg-mist" />
        </span>
      </div>
    ))}
  </div>
);
