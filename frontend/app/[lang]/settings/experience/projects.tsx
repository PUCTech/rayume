"use client";

import { ArrowSquareOut } from "@/components/icons";
import { plain, type GitHubRead } from "@/lib/experiences";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: { open: (name: string) => `Open ${name} on GitHub` },
  "pt-BR": { open: (name: string) => `Abrir ${name} no GitHub` },
});
const years = (start: string | null, end: string | null) => [...new Set([start?.slice(0, 4), end?.slice(0, 4)])].filter(Boolean).join("–");

export function Projects({ proposals, off, disabled, onOff, className = "" }: { proposals: GitHubRead["proposals"]; off: string[]; disabled: boolean; onOff: (off: string[]) => void; className?: string }) {
  const t = text[useLang()];
  return (
    <ul className={`space-y-3 ${className}`}>
      {proposals.map((p) => {
        const on = !off.includes(p.url);
        return (
          <li key={p.url} className={`overflow-hidden rounded-xl shadow-card transition-opacity duration-200 motion-reduce:transition-none ${on ? "" : "opacity-60"}`}>
            <div className="flex items-center gap-1 pr-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-4 py-3">
                <input type="checkbox" checked={on} disabled={disabled} onChange={() => onOff(on ? [...off, p.url] : off.filter((u) => u !== p.url))} className="size-4 shrink-0 accent-accent-deep" />
                <span className="min-w-0 flex-1 text-[15px] font-medium [overflow-wrap:anywhere]">{p.data.title}</span>
                <span className="shrink-0 text-[13px] text-ink/65">{years(p.data.start, p.data.end)}</span>
              </label>
              <a href={p.url} target="_blank" rel="noreferrer noopener" aria-label={t.open(p.repository)} title={t.open(p.repository)} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
                <ArrowSquareOut aria-hidden className="size-4" />
              </a>
            </div>
            {p.data.bullets.map((b) => (
              <p key={b} className="grid grid-cols-[1.25rem_minmax(0,1fr)] bg-success/[0.08] px-4 py-2 text-[14px] leading-6 [overflow-wrap:anywhere]">
                <span aria-hidden className="select-none text-success-text">
                  +
                </span>
                {plain(b)}
              </p>
            ))}
            {p.data.hard_skills.length > 0 && <p className="px-4 py-2.5 text-[13px] leading-5 text-ink/70">{p.data.hard_skills.join(", ")}</p>}
          </li>
        );
      })}
    </ul>
  );
}
