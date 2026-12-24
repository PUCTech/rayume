"use client";

import { useState } from "react";
import { ArrowCounterClockwise } from "@/components/icons";
import { say, type JobNews } from "@/lib/api";
import { copy } from "@/lib/i18n";
import type { Posting } from "../app/data";
import { sayDay, sayFromNow } from "../calendar/parts";
import { useLang } from "../lang";
import { undoNews } from "../resumes/store";
import { toast } from "../toast";
import { fromToday } from "./sent";

const text = copy({
  en: {
    title: "What the company answered",
    kinds: { received: "They got your application", reply: "They wrote back", assessment: "They sent a test", interview: "They want an interview", cancelled: "They called it off", offer: "They made an offer", rejected: "They said no", other: "News" },
    undo: "Undo",
    undoOf: (what: string) => `Undo: ${what}`,
    undone: "Taken back, with what it changed",
  },
  "pt-BR": {
    title: "O que a empresa respondeu",
    kinds: { received: "Receberam sua candidatura", reply: "Responderam", assessment: "Mandaram um teste", interview: "Querem uma entrevista", cancelled: "Cancelaram", offer: "Fizeram uma proposta", rejected: "Disseram não", other: "Novidade" },
    undo: "Desfazer",
    undoOf: (what: string) => `Desfazer: ${what}`,
    undone: "Desfeito, com o que tinha mudado",
  },
});

const dot = (kind: JobNews["kind"]) => (kind === "interview" || kind === "offer" ? "bg-success" : kind === "rejected" || kind === "cancelled" ? "bg-error" : "bg-accent");
// "yesterday", then the date once it's two weeks old
const said = (day: string) => (day >= fromToday(-13) ? sayFromNow(day) : sayDay(day, { month: "short", day: "numeric" }));

// The company's answers, newest first, as the user's AI app told them from their email. Undo takes one back with the
// stage and the date it brought: an app can read an email wrong.
export function News({ j }: { j: Posting }) {
  const t = text[useLang()];
  const [leaving, setLeaving] = useState("");
  if (!j.news?.length) return null;
  const undo = (n: JobNews) => {
    setLeaving(n.public_id);
    undoNews(j.id, n.public_id)
      .then(() => toast(t.undone), (e) => toast(say(e), { tone: "error" }))
      .finally(() => setLeaving(""));
  };
  return (
    <section className="mb-7">
      <h3 className="text-[14px] font-medium">{t.title}</h3>
      <ol className="mt-3">
        {j.news.map((n) => (
          <li
            key={n.public_id}
            aria-busy={leaving === n.public_id}
            className="group/news relative flex items-start gap-3 pb-5 transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0 aria-busy:opacity-50 motion-reduce:transition-none"
          >
            <span aria-hidden className="absolute bottom-0 left-[3.5px] top-4 w-px bg-ink/10 group-last/news:hidden" />
            <span aria-hidden className={`mt-[7px] size-2 shrink-0 rounded-full ${dot(n.kind)}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium leading-snug">
                {t.kinds[n.kind]}{" "}
                <time dateTime={n.happened_on} className="ml-1 text-[13px] font-normal text-ink/70">
                  {said(n.happened_on)}
                </time>
              </p>
              <p className="mt-0.5 break-words text-[14px] leading-relaxed text-ink/70">{n.summary}</p>
            </div>
            <button
              type="button"
              disabled={!!leaving}
              aria-label={t.undoOf(t.kinds[n.kind])}
              onClick={() => undo(n)}
              className="-my-1 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-ink/70 transition duration-200 hover:bg-ink/[0.06] hover:text-ink active:scale-[0.97] disabled:pointer-events-none pointer-coarse:h-11"
            >
              <ArrowCounterClockwise aria-hidden className="size-3.5" />
              {t.undo}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
