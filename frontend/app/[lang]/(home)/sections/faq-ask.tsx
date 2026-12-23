"use client";

import { useState, type FormEvent } from "react";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    placeholder: "Ask something else",
    ask: "Ask",
    limit: "That's 10 questions in 6 hours. Ask again later, or write to support@rayume.com.",
    failed: "That one didn't go through. Try again.",
  },
  "pt-BR": {
    placeholder: "Pergunte outra coisa",
    ask: "Perguntar",
    limit: "São 10 perguntas em 6 horas. Pergunte de novo mais tarde, ou escreva para support@rayume.com.",
    failed: "Essa não foi. Tente de novo.",
  },
});

type Turn = { q: string; a?: string; error?: string };

// The FAQ's last rows: each question asked here joins the list, already open, with its answer from a small model
// that knows only the site's facts (POST /faq/ask, 10 per visitor every 6 hours), and the list ends in one more
// row to type into. Rendered inside the FAQ's <ul>.
export function Ask() {
  const lang = useLang();
  const t = text[lang];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const busy = turns.some((turn) => !turn.a && !turn.error);
  const ready = q.trim().length >= 3 && !busy;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const question = q.trim();
    if (!ready) return;
    setQ("");
    const i = turns.length;
    setTurns((all) => [...all, { q: question }]);
    const settle = (turn: Partial<Turn>) => setTurns((all) => all.map((x, j) => (j === i ? { ...x, ...turn } : x)));
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/faq/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, lang }),
      });
      if (res.ok) settle({ a: (await res.json()).answer });
      else settle({ error: res.status === 429 ? t.limit : t.failed });
    } catch {
      settle({ error: t.failed });
    }
  }

  return (
    <>
      {turns.map((turn, i) => (
        <li key={i} className="border-b border-ink/10 py-4 motion-safe:animate-rise [--rise:8px]" aria-live="polite">
          <p className="text-[17px] font-medium">{turn.q}</p>
          {turn.a ? (
            <p className="mt-3 max-w-[62ch] text-[16px] leading-[1.6] lg:ml-[41.666%] text-ink/75 motion-safe:animate-rise [--rise:6px]">{turn.a}</p>
          ) : turn.error ? (
            <p className="mt-3 text-[15px] text-error-text" role="alert">{turn.error}</p>
          ) : (
            <div className="mt-3.5 flex flex-col gap-2" aria-hidden>
              <span className="h-3.5 w-11/12 max-w-[56ch] animate-pulse rounded-full bg-ink/[0.07] motion-reduce:animate-none" />
              <span className="h-3.5 w-3/5 max-w-[34ch] animate-pulse rounded-full bg-ink/[0.07] motion-reduce:animate-none" />
            </div>
          )}
        </li>
      ))}
      <li className="border-b border-ink/10 transition-colors duration-200 focus-within:border-ink/60">
        <form onSubmit={submit} className="group/ask flex min-h-14 items-center gap-4">
          <label htmlFor="faq-question" className="sr-only">{t.placeholder}</label>
          <input
            id="faq-question"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.placeholder}
            maxLength={300}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none placeholder:text-ink/45 sm:text-[17px]"
          />
          <button
            type="submit"
            aria-label={t.ask}
            disabled={!ready}
            className="grid size-11 shrink-0 -mr-3.5 place-items-center rounded-full text-ink/40 transition duration-200 enabled:text-accent-text enabled:hover:bg-ink/[0.05] disabled:cursor-default"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4 transition-transform duration-200 group-focus-within/ask:translate-x-0.5 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </form>
      </li>
    </>
  );
}
