"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DownloadSimple, PencilSimple, X } from "@/components/icons";
import type { Experience } from "@/lib/api";
import type { User } from "@/lib/auth";
import type { Lang } from "@/lib/i18n";
import type { Posting } from "../app/data";
import { useLang } from "../lang";
import { master, type Saved } from "../resumes/data";
import { Logo, localDay, tabButton, tabTrack } from "../resumes/shared";
import { myPdf, useMyContent } from "../templates/mine";
import { Pdf } from "../templates/pdf";
import { icon, IconButton } from "./button";
import { Paper } from "./paper";
import { text } from "./text";

export const daysAgo = (iso: string) => Math.round((Date.parse(localDay(new Date().toISOString())) - Date.parse(localDay(iso))) / 86_400_000);
const ago = (iso: string, lang: Lang) => text[lang].ago(daysAgo(iso));

// Beside the chat: the Master Resume typeset for real in your template, set again as lines go in, and the jobs that
// wait for a resume
export function Panel({ me, experiences, jobs, list, tab, onTab, onClose }: { me: User; experiences: Experience[]; jobs: Posting[]; list: Saved[]; tab: "resume" | "jobs"; onTab: (t: "resume" | "jobs") => void; onClose: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const content = useMyContent();
  const slug = me.preferences.template;
  const [pdf, setPdf] = useState<{ url?: string; of?: typeof content; failed?: boolean }>({});
  useEffect(() => {
    if (!content) return;
    let live = true;
    myPdf(slug, content).then(
      (b) => live && setPdf({ url: URL.createObjectURL(b), of: content }),
      () => live && setPdf({ of: content, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [slug, content]);
  const waiting = jobs
    .filter((p) => !p.applied)
    .map((p) => ({ p, r: list.find((r) => r.id !== master.id && r.job === p.id) }))
    .sort((a, b) => Number(!a.r) - Number(!b.r) || a.p.saved.localeCompare(b.p.saved));

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-0.5 border-b border-ink/10 px-3">
        <div role="group" className={`${tabTrack} mr-auto`}>
          {(["resume", "jobs"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => onTab(k)} className={tabButton(tab === k)}>
              {t[k]}
            </button>
          ))}
        </div>
        {tab === "resume" && (
          <>
            {pdf.url && (
              <a href={pdf.url} download={`${me.name}.pdf`} aria-label={t.download} title={t.download} className={icon}>
                <DownloadSimple aria-hidden className="size-[18px]" />
              </a>
            )}
            <Link href={`/resumes/${master.id}`} aria-label={t.editResume} title={t.editResume} className={icon}>
              <PencilSimple aria-hidden className="size-[18px]" />
            </Link>
          </>
        )}
        <IconButton label={t.closePanel} onClick={onClose}>
          <X aria-hidden className="size-[18px]" />
        </IconButton>
      </div>
      <div className={`min-h-0 flex-1 bg-ink/[0.035] ${tab === "resume" ? "" : "hidden"}`}>
        {!content ? (
          <p className="mx-auto max-w-[30ch] pt-24 text-center text-[14px] text-ink/70">{t.empty}</p>
        ) : pdf.url ? (
          <Pdf src={pdf.url} title={t.master} developing={pdf.of !== content} start={0.93} />
        ) : pdf.failed ? (
          <div className="h-full overflow-y-auto p-5">
            <Paper me={me} experiences={experiences} />
          </div>
        ) : (
          <div role="status" className="h-full p-6">
            <span className="sr-only">{t.typesetting}</span>
            <div data-theme="light" className="mx-auto aspect-[8.5/11] w-full animate-pulse rounded-sm bg-white shadow-card motion-reduce:animate-none" />
          </div>
        )}
      </div>
      {tab === "jobs" && (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {waiting.length === 0 && <p className="mx-auto max-w-[30ch] pt-24 text-center text-[14px] text-ink/70">{t.noJobs}</p>}
          <ul>
            {waiting.map(({ p, r }) => (
              <li key={p.id}>
                <Link href={r ? `/resumes/${r.id}` : `/jobs?job=${p.id}`} className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-ink/[0.04]">
                  <Logo p={p} className="size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px]">{p.title}</span>
                    <span className="block truncate text-[13px] text-ink/70">
                      {p.company}, {ago(p.saved, lang)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] text-ink/70">{r ? t.step.send : t.step.tailor}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/jobs" className="mx-3 mt-2 inline-flex min-h-9 items-center text-[13px] text-ink/70 transition hover:text-ink pointer-coarse:min-h-11">
            {t.allJobs}
          </Link>
        </div>
      )}
    </div>
  );
}
