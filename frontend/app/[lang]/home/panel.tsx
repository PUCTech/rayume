"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DownloadSimple, PencilSimple, X } from "@/components/icons";
import type { Experience } from "@/lib/api";
import type { User } from "@/lib/auth";
import { useLang } from "../lang";
import { master } from "../resumes/data";
import { localDay } from "../resumes/shared";
import { myPdf, useMyContent } from "../templates/mine";
import { Pdf } from "../templates/pdf";
import { icon, IconButton } from "./button";
import { Paper } from "./paper";
import { text } from "./text";

export const daysAgo = (iso: string) => Math.round((Date.parse(localDay(new Date().toISOString())) - Date.parse(localDay(iso))) / 86_400_000);

// Beside the chat: the Master Resume typeset for real in your template, set again as lines go in
export function Panel({ me, experiences, onClose }: { me: User; experiences: Experience[]; onClose: () => void }) {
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

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center gap-0.5 border-b border-ink/10 px-3">
        <h2 className="mr-auto truncate pl-2 text-[14px]">{t.master}</h2>
        {pdf.url && (
          <a href={pdf.url} download={`${me.name}.pdf`} aria-label={t.download} title={t.download} className={icon}>
            <DownloadSimple aria-hidden className="size-[18px]" />
          </a>
        )}
        <Link href={`/resumes/${master.id}`} aria-label={t.editResume} title={t.editResume} className={icon}>
          <PencilSimple aria-hidden className="size-[18px]" />
        </Link>
        <IconButton label={t.closePanel} onClick={onClose}>
          <X aria-hidden className="size-[18px]" />
        </IconButton>
      </div>
      <div className="flex min-h-0 flex-1 flex-col bg-ink/[0.035]">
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
    </div>
  );
}
