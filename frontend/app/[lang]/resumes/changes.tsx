"use client";

import { useState } from "react";
import Link from "next/link";
import { copy } from "@/lib/i18n";
import type { ResumeContent } from "@/lib/api";
import { WarningCircle } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { useLang } from "../lang";
import { editsOf, lit, type Edit } from "./edits";
import { strip } from "./tex";

const text = copy({
  en: {
    title: "What changed for this job",
    lead: "Everything here is already on your resume. Undo what you wouldn't say.",
    close: "See the resume",
    summary: "Summary",
    before: "Before",
    now: "Now",
    asks: "The job asks for",
    implied: (what: string) => `You didn't write ${what}, but your tools imply it. Undo it if you couldn't explain it.`,
    undo: "Undo",
    redo: "Redo",
    undoLine: (line: string) => `Undo: ${line}`,
    redoLine: (line: string) => `Redo: ${line}`,
    yours: "Your line is back",
    back: "Back on the resume",
    left: "Left out",
    leftLead: "Cut to keep the resume short and about this job. Your master resume still has it.",
    add: "Add back",
    drop: "Take out",
    addLine: (line: string) => `Add back: ${line}`,
    dropLine: (line: string) => `Take out: ${line}`,
    full: "This one already has 8 lines on the resume. Delete one first.",
    ask: (skill: string) => `Have you used ${skill}?`,
    askWhy: "The job asks for it and your resume doesn't show it. If you have, even in class, tell Rayume and it writes the line.",
    tell: "Tell Rayume",
    all: "Compare with your whole master resume",
  },
  "pt-BR": {
    title: "O que mudou para esta vaga",
    lead: "Tudo aqui já está no seu currículo. Desfaça o que você não diria.",
    close: "Ver o currículo",
    summary: "Resumo",
    before: "Antes",
    now: "Agora",
    asks: "A vaga pede",
    implied: (what: string) => `Você não escreveu ${what}, mas suas ferramentas indicam isso. Desfaça se não souber explicar.`,
    undo: "Desfazer",
    redo: "Refazer",
    undoLine: (line: string) => `Desfazer: ${line}`,
    redoLine: (line: string) => `Refazer: ${line}`,
    yours: "Sua frase voltou",
    back: "De volta ao currículo",
    left: "Ficou de fora",
    leftLead: "Cortado para o currículo ficar curto e focado na vaga. Continua no seu currículo mestre.",
    add: "Incluir",
    drop: "Tirar",
    addLine: (line: string) => `Incluir: ${line}`,
    dropLine: (line: string) => `Tirar: ${line}`,
    full: "Este item já tem 8 linhas no currículo. Apague uma antes.",
    ask: (skill: string) => `Você já usou ${skill}?`,
    askWhy: "A vaga pede e seu currículo não mostra. Se já usou, mesmo na faculdade, conte ao Rayume e ele escreve a linha.",
    tell: "Contar ao Rayume",
    all: "Comparar com todo o currículo mestre",
  },
});
type Text = (typeof text)["en"];

// what the tailoring did that the resume prints: a headline is kept, never printed
export const changesIn = (content: ResumeContent, summary = ""): Edit[] => editsOf(content, { summary, headline: "" }).filter((e) => e.field !== "profession");

// a line with the words the other side doesn't have lit; when most of them are new, lighting them says nothing
function Words({ line, against, mark }: { line: string; against: string[]; mark: string }) {
  const runs = lit(strip(line), against.map(strip));
  const count = (on: boolean) => runs.reduce((n, r) => (r.hit === on ? n + r.text.split(" ").length : n), 0);
  if (count(true) > 2 * count(false)) return strip(line);
  return runs.map((r, i) => (
    <span key={i}>
      {i > 0 && " "}
      {r.hit ? <span className={`box-decoration-clone rounded-[3px] px-0.5 ${mark}`}>{r.text}</span> : r.text}
    </span>
  ));
}

const side = "grid grid-cols-[1.25rem_minmax(0,1fr)] px-4 py-2 text-[14px] leading-6 [overflow-wrap:anywhere]";

function Row({ edit, t, onSwap }: { edit: Edit; t: Text; onSwap: (undo: boolean) => boolean }) {
  const [full, setFull] = useState(false);
  const out = !edit.now.length;
  const undone = !!edit.undone;
  const line = strip(edit.whole ? edit.title : (undone || out ? edit.was : edit.now).join(" "));
  const [label, name] = out ? (undone ? [t.drop, t.dropLine] : [t.add, t.addLine]) : undone ? [t.redo, t.redoLine] : [t.undo, t.undoLine];
  const button = (
    <button
      type="button"
      aria-label={name(line)}
      onClick={() => setFull(!onSwap(!undone))}
      className="h-8 shrink-0 rounded-full px-3 text-[13px] font-medium text-accent-text transition hover:bg-accent/10 active:scale-[0.97] pointer-coarse:h-11"
    >
      {label}
    </button>
  );
  const said = "grid gap-1 text-[13px] leading-5 text-ink/70";
  const alert = full && <p role="alert" className="text-error-text">{t.full}</p>;
  if (out)
    return (
      <li className="flex items-start gap-3 py-2 pl-4 pr-2">
        <div className="min-w-0 flex-1 py-1 text-[14px] leading-6 [overflow-wrap:anywhere]">
          {edit.whole && <p className="font-medium">{edit.title}</p>}
          <div className={`transition-colors duration-300 motion-reduce:transition-none ${undone ? "" : "text-ink/70"}`}>
            {edit.was.map((l) => (
              <p key={l}>{strip(l)}</p>
            ))}
          </div>
          <div className={said}>
            {undone && <p>{t.back}</p>}
            {alert}
          </div>
        </div>
        {button}
      </li>
    );
  return (
    <li className="pb-2">
      {/* the lines fade in as they replace the others */}
      <div key={String(undone)} className="animate-in fade-in duration-300 motion-reduce:animate-none">
        {undone ? (
          <p className={side}>
            <span />
            <span>{line}</span>
          </p>
        ) : (
          <>
            {edit.was.map((l) => (
              <p key={l} className={`${side} bg-error/[0.06] text-ink/70`}>
                <span aria-hidden className="select-none text-error-text">−</span>
                <span>
                  <span className="sr-only">{t.before}: </span>
                  <Words line={l} against={edit.now} mark="bg-error/15" />
                </span>
              </p>
            ))}
            {edit.now.map((l) => (
              <p key={l} className={`${side} bg-success/[0.08]`}>
                <span aria-hidden className="select-none text-success-text">+</span>
                <span>
                  <span className="sr-only">{t.now}: </span>
                  <Words line={l} against={edit.was} mark="bg-success/20" />
                </span>
              </p>
            ))}
          </>
        )}
      </div>
      <div className="mt-2 flex items-start gap-3 pl-9 pr-2">
        <div className={`min-w-0 flex-1 py-1.5 ${said}`}>
          {undone && <p>{t.yours}</p>}
          {!undone && edit.why && (
            <p>
              {t.asks}: <span className="font-medium text-ink">{edit.why}</span>
            </p>
          )}
          {!undone && !!edit.implied?.length && (
            <p className="flex gap-1.5 text-warning-text">
              <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t.implied(edit.implied.join(", "))}
            </p>
          )}
          {alert}
        </div>
        {button}
      </div>
    </li>
  );
}

// neighbouring edits of one entry, under its name once
const groups = (edits: Edit[]) =>
  edits.reduce<Edit[][]>((all, e) => {
    const last = all.at(-1);
    if (last && last[0].title === e.title && !e.whole && !last[0].whole) last.push(e);
    else all.push([e]);
    return all;
  }, []);
const idOf = (e: Edit) => `${e.title}|${e.was.join("|")}`;

function Cards({ edits, t, onSwap }: { edits: Edit[]; t: Text; onSwap: (edit: Edit, undo: boolean) => boolean }) {
  return (
    <ul className="mt-5 grid gap-3">
      {groups(edits).map((g) => (
        <li key={idOf(g[0])} className="overflow-clip rounded-2xl bg-surface shadow-card">
          {!g[0].whole && <h4 className="px-4 pb-1.5 pt-3 text-[14px] font-medium">{g[0].title}</h4>}
          <ul className="divide-y divide-ink/[0.07]">
            {g.map((e) => (
              <Row key={idOf(e)} edit={e} t={t} onSwap={(undo) => onSwap(e, undo)} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// What tailoring did to the resume, a line at a time (edits.ts): what it said, what it says, what in the job that answers,
// and what it names that the person never wrote. All of it is on the resume already; Undo puts a line back and stays there
// to be done again, and what was left out comes back the same way.
export type Asked = { skill: string; href: string };
export function Changes({ edits: given, asked, onSwap, onAll, onClose }: { edits: Edit[]; asked?: Asked; onSwap: (edit: Edit, undo: boolean) => boolean; onAll: () => void; onClose: () => void }) {
  const t = text[useLang()];
  const edits = given.map((e) => (e.field ? { ...e, title: t.summary } : e));
  const changed = edits.filter((e) => e.now.length);
  const left = edits.filter((e) => !e.now.length);
  return (
    <section aria-labelledby="changes" className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-8 sm:pt-10">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h2 id="changes" className="font-heading text-[22px] leading-tight tracking-[-0.01em] sm:text-[26px]">
            {t.title}
          </h2>
          {changed.length > 0 && <p className="mt-1.5 text-[14px] leading-6 text-ink/70">{t.lead}</p>}
        </div>
        <button type="button" onClick={onClose} className={buttonClass({ size: "sm" })}>
          {t.close}
        </button>
      </div>
      {asked && (
        <aside aria-label={t.ask(asked.skill)} className="mt-5 flex animate-in flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-tint p-4 fade-in duration-300 motion-reduce:animate-none">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-[15px] font-medium">{t.ask(asked.skill)}</p>
            <p className="mt-0.5 text-[14px] leading-6 text-ink/70">{t.askWhy}</p>
          </div>
          <Link href={asked.href} className={buttonClass({ size: "sm", variant: "secondary" })}>
            {t.tell}
          </Link>
        </aside>
      )}
      {changed.length > 0 && <Cards edits={changed} t={t} onSwap={onSwap} />}
      {left.length > 0 && (
        <>
          <h3 className={`font-medium ${changed.length ? "mt-10" : "mt-6"}`}>{t.left}</h3>
          <p className="mt-1 text-[14px] leading-6 text-ink/70">{t.leftLead}</p>
          <Cards edits={left} t={t} onSwap={onSwap} />
        </>
      )}
      <button type="button" onClick={onAll} className="mt-8 text-[14px] font-medium text-accent-text hover:underline pointer-coarse:min-h-11">
        {t.all}
      </button>
    </section>
  );
}
