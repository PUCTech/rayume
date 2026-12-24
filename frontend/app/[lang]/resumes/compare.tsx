"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { copy } from "@/lib/i18n";
import { say, type ResumeContent } from "@/lib/api";
import { CaretDown, X } from "@/components/icons";
import { useLang } from "../lang";
import { LoadingLabel } from "../loading-label";
import { Changes, changesIn, type Asked } from "./changes";
import type { Edit } from "./edits";
import { diff, type Line, type Part } from "./diff";
import { loadMaster } from "./store";

const text = copy({
  en: {
    title: "Changes from your master resume",
    close: "Back to the page",
    added: "Added",
    removed: "Removed",
    summary: "Summary",
    skills: "Skills",
    addedHere: "Only on this resume",
    leftOut: "Left out",
    leftTitle: (n: number) => (n === 1 ? "1 entry left out of this resume" : `${n} entries left out of this resume`),
    unchanged: (n: number) => (n === 1 ? "1 unchanged line" : `${n} unchanged lines`),
    noChanges: "No changes",
    same: "This resume says everything your master does, word for word.",
    stat: (a: number, d: number) => `${a} ${a === 1 ? "line" : "lines"} added, ${d} removed`,
    retry: "Try again",
    onlyChanged: "Only what changed for this job",
  },
  "pt-BR": {
    title: "Mudanças em relação ao currículo mestre",
    close: "Voltar para a página",
    added: "Adicionado",
    removed: "Removido",
    summary: "Resumo",
    skills: "Habilidades",
    addedHere: "Só neste currículo",
    leftOut: "Ficou de fora",
    leftTitle: (n: number) => (n === 1 ? "1 item ficou fora deste currículo" : `${n} itens ficaram fora deste currículo`),
    unchanged: (n: number) => (n === 1 ? "1 linha sem mudança" : `${n} linhas sem mudança`),
    noChanges: "Sem mudanças",
    same: "Este currículo diz tudo o que o mestre diz, palavra por palavra.",
    stat: (a: number, d: number) => `${a} ${a === 1 ? "linha adicionada" : "linhas adicionadas"}, ${d} ${d === 1 ? "removida" : "removidas"}`,
    retry: "Tentar de novo",
    onlyChanged: "Só o que mudou para esta vaga",
  },
});
type Text = (typeof text)["en"];

// +3 −2 and five squares in their proportion, as GitHub sums up a file
function Stat({ adds, dels, t }: { adds: number; dels: number; t: Text }) {
  const all = adds + dels;
  const green = all <= 5 ? adds : Math.min(dels ? 4 : 5, Math.max(adds ? 1 : 0, Math.round((5 * adds) / all)));
  const red = all <= 5 ? dels : 5 - green;
  return (
    <span className="flex shrink-0 items-center gap-2 text-[12px] font-medium tabular-nums">
      <span className="sr-only">{t.stat(adds, dels)}</span>
      {adds > 0 && <span aria-hidden className="text-success-text">+{adds}</span>}
      {dels > 0 && <span aria-hidden className="text-error-text">−{dels}</span>}
      <span aria-hidden className="flex gap-0.5 max-sm:hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`size-2 rounded-[2px] ${i < green ? "bg-success" : i < green + red ? "bg-error" : "bg-ink/15"}`} />
        ))}
      </span>
    </span>
  );
}

const row = "grid grid-cols-[2.25rem_1.5rem_minmax(0,1fr)] sm:grid-cols-[2.5rem_2.5rem_1.5rem_minmax(0,1fr)]";
const looks = { same: "", add: "bg-success/[0.09]", del: "bg-error/[0.08]" };
// neighbouring words that both changed, as one mark
const runs = (words: Line["words"]) =>
  words.reduce<Line["words"]>((all, w) => {
    const last = all.at(-1);
    return last?.hit === w.hit ? [...all.slice(0, -1), { ...w, text: `${last.text} ${w.text}` }] : [...all, w];
  }, []);
const gutters = { same: "text-ink/65", add: "bg-success/[0.1] text-success-text", del: "bg-error/[0.09] text-error-text" };

function Row({ l, t }: { l: Line; t: Text }) {
  const gutter = `select-none py-1.5 pr-2 text-right text-[12px] leading-6 tabular-nums ${gutters[l.kind]}`;
  const hit = l.kind === "add" ? "bg-success/25" : "bg-error/20";
  return (
    <li className={`${row} ${looks[l.kind]}`}>
      {/* a phone has room for one number: the side the line is on */}
      <span aria-hidden className={`${gutter} max-sm:hidden`}>{l.old}</span>
      <span aria-hidden className={gutter}>
        <span className="sm:hidden">{l.now ?? l.old}</span>
        <span className="max-sm:hidden">{l.now}</span>
      </span>
      <span aria-hidden className={`select-none py-1.5 text-center text-[14px] leading-6 ${l.kind === "add" ? "text-success-text" : "text-error-text"}`}>{{ same: "", add: "+", del: "−" }[l.kind]}</span>
      <span className="py-1.5 pr-4 text-[14px] leading-6 [overflow-wrap:anywhere]">
        {l.kind !== "same" && <span className="sr-only">{l.kind === "add" ? t.added : t.removed}: </span>}
        {runs(l.words).map((r, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            {r.hit ? <span className={`box-decoration-clone rounded-[3px] px-0.5 ${hit}`}>{r.text}</span> : r.text}
          </Fragment>
        ))}
      </span>
    </li>
  );
}

// lines both say fold into one row when there are three or more of them in a run
type Chunk = { lines: Line[]; folds: boolean };
const chunks = (lines: Line[]) =>
  lines
    .reduce<Line[][]>((all, l) => {
      const last = all.at(-1);
      if (last && (last[0].kind === "same") === (l.kind === "same")) last.push(l);
      else all.push([l]);
      return all;
    }, [])
    .map((ls): Chunk => ({ lines: ls, folds: ls[0].kind === "same" && ls.length > 2 }));

function Entry({ p, t }: { p: Part; t: Text }) {
  const changed = p.adds + p.dels > 0;
  // what's the same, or left out whole, is folded: its header already says so
  const [open, setOpen] = useState(changed && p.state !== "left");
  const [shown, setShown] = useState<number[]>([]);
  const title = p.type === "summary" ? t.summary : p.type === "skills" ? t.skills : p.title;
  const pill = p.state === "added" && p.type !== "summary" ? t.addedHere : p.state === "left" ? t.leftOut : "";
  return (
    <li className="overflow-clip rounded-2xl bg-surface shadow-card">
      <h3>
        <button type="button" aria-expanded={open} disabled={!p.lines.length} onClick={() => setOpen((o) => !o)} className="flex min-h-12 w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-ink/[0.025] sm:px-4">
          <CaretDown aria-hidden className={`size-4 shrink-0 text-ink/50 transition-transform duration-200 motion-reduce:transition-none ${open ? "" : "-rotate-90"} ${p.lines.length ? "" : "invisible"}`} />
          <span className="min-w-0 flex-1 text-[14px] leading-snug">
            <span className="font-medium">{title}</span>
            {p.organization && <span className="text-ink/70"> · {p.organization}</span>}
          </span>
          {pill && <span className={`shrink-0 rounded-md px-2 py-0.5 text-[12px] ${p.state === "added" ? "bg-success/[0.12] text-success-text" : "bg-ink/[0.05] text-ink/70"}`}>{pill}</span>}
          {changed ? <Stat adds={p.adds} dels={p.dels} t={t} /> : !pill && <span className="shrink-0 text-[12px] text-ink/70">{t.noChanges}</span>}
        </button>
      </h3>
      {open && (
        <ul className="border-t border-ink/10 animate-in fade-in duration-200 motion-reduce:animate-none">
          {chunks(p.lines).map((c, i) =>
            c.folds && !shown.includes(i) ? (
              <li key={i}>
                <button type="button" onClick={() => setShown((s) => [...s, i])} className="flex h-9 w-full items-center gap-2 bg-accent/[0.06] px-4 text-[12px] text-accent-text transition hover:bg-accent/10 pointer-coarse:h-11">
                  <CaretDown aria-hidden className="size-3.5" />
                  {t.unchanged(c.lines.length)}
                </button>
              </li>
            ) : (
              c.lines.map((l, j) => <Row key={`${i}-${j}`} l={l} t={t} />)
            ),
          )}
        </ul>
      )}
    </li>
  );
}

// What changed: on a resume tailored to a job, what the tailoring did (changes.tsx), with the whole comparison a press
// away; on any other, the comparison.
export function Compare({ content, asked, onSwap, onClose }: { content: ResumeContent; asked?: Asked; onSwap: (edit: Edit, undo: boolean) => boolean; onClose: () => void }) {
  const edits = changesIn(content);
  const [all, setAll] = useState(!edits.length);
  if (!all && edits.length) return <Changes edits={edits} asked={asked} onSwap={onSwap} onAll={() => setAll(true)} onClose={onClose} />;
  return <Whole content={content} onBack={edits.length ? () => setAll(false) : undefined} onClose={onClose} />;
}

// The resume against the Master Resume as it is now, as GitHub shows a change (diff.ts): a card for each entry with
// what it added and took out, the words that changed lit inside a rewritten line, and the entries left out at the
// end. It follows the resume as it's edited or changed in the chat beside it.
function Whole({ content, onBack, onClose }: { content: ResumeContent; onBack?: () => void; onClose: () => void }) {
  const t = text[useLang()];
  const [master, setMaster] = useState<ResumeContent>();
  const [error, setError] = useState("");
  const load = () => loadMaster().then((m) => setMaster(m.content), (e) => setError(say(e)));
  useEffect(() => void load(), []);
  // the content is a new object at every render: compared by what it says
  const says = JSON.stringify(content);
  const parts = useMemo(() => (master ? diff(master, JSON.parse(says)) : null), [master, says]);
  const adds = parts?.reduce((n, p) => n + p.adds, 0) ?? 0;
  const dels = parts?.reduce((n, p) => n + p.dels, 0) ?? 0;
  const here = parts?.filter((p) => p.state !== "left") ?? [];
  const left = parts?.filter((p) => p.state === "left") ?? [];
  return (
    <section aria-labelledby="compare" className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10">
      <div className="flex items-start gap-3">
        <h2 id="compare" className="font-heading min-w-0 flex-1 text-[22px] leading-tight tracking-[-0.01em] sm:text-[26px]">
          {t.title}
        </h2>
        <button type="button" onClick={onClose} aria-label={t.close} title={t.close} className="-mt-1 grid size-9 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-95 pointer-coarse:size-11">
          <X aria-hidden className="size-[18px]" />
        </button>
      </div>
      {error ? (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 text-[14px] text-error-text">
          {error}
          <button type="button" onClick={() => (setError(""), load())} className="font-medium text-accent-text hover:underline">
            {t.retry}
          </button>
        </div>
      ) : !parts ? (
        <div role="status" aria-busy="true" className="mt-6 grid gap-3">
          <LoadingLabel />
          {["h-24", "h-40", "h-32"].map((h) => (
            <div key={h} aria-hidden className={`${h} animate-pulse rounded-2xl bg-surface shadow-card motion-reduce:animate-none`} />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-2 text-[14px] text-ink/70">{adds + dels ? <Stat adds={adds} dels={dels} t={t} /> : <p>{t.same}</p>}</div>
          {onBack && (
            <button type="button" onClick={onBack} className="mt-3 text-[14px] font-medium text-accent-text hover:underline pointer-coarse:min-h-11">
              {t.onlyChanged}
            </button>
          )}
          <ul className="mt-6 grid gap-3">
            {here.map((p) => (
              <Entry key={p.id} p={p} t={t} />
            ))}
          </ul>
          {left.length > 0 && (
            <>
              <h3 className="mt-10 text-[14px] font-medium">{t.leftTitle(left.length)}</h3>
              <ul className="mt-3 grid gap-3">
                {left.map((p) => (
                  <Entry key={p.id} p={p} t={t} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
