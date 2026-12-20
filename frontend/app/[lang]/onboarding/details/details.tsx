"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/site";
import { caps, listExperiences, refineExperience, updateExperience, type Experience, type Kind } from "@/lib/experiences";
import { input } from "../../(auth)/form";
import { dates } from "../../resumes/tex";
import { Actions, explain, heading, lede, next as button } from "../shell";
import { asks, withAnswers, type Ask, type Gap } from "./ask";
import { copy, type Lang } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    title: "A few questions",
    lede: "Your CV left a few things out. Answer in your own words, or skip any of them. Rayume only writes what you tell it.",
    ask: {
      when: (k: Kind, n: string) =>
        k === "education" ? `When did you start at ${n}, and when do you finish?`
        : k === "project" ? `When did you build ${n}? The year is enough.`
        : k === "certification" ? `When did you get ${n}?`
        : `When were you at ${n}? Month and year, or just the year, and whether you're still there.`,
      what: (k: Kind, n: string) => (k === "project" ? `What does ${n} do, and what part did you build?` : `What did you do at ${n}? A line or two, the way you'd tell a friend.`),
      number: (_: Kind, n: string) => `Is there a number that shows how ${n} went? Users, time saved, a percentage. Skip it if there isn't one.`,
    } as Record<Gap, (k: Kind, n: string) => string>,
    // how an answer joins the entry's text, for the AI to read
    said: { when: "When", what: "What I did", number: "Result" } as Record<Gap, string>,
    updated: (n: string, when: string | null) => `Updated ${n}${when ? `, ${when}` : ""}.`,
    done: "That's everything. Pick a template next.",
    nothing: "Your CV already had dates and details for everything. Pick a template next.",
    rayume: "Rayume",
    answer: "Your answer",
    send: "Send",
    skip: "Skip",
    updating: "Updating…",
    saving: "Saving…",
    next: "Continue",
  },
  "pt-BR": {
    title: "Algumas perguntas",
    lede: "Seu CV deixou algumas coisas de fora. Responda do seu jeito, ou pule qualquer uma. O Rayume só escreve o que você contar.",
    ask: {
      when: (k: Kind, n: string) =>
        // "n: …" leads with the name, so no article (na UFMG, no Nubank) has to be guessed
        k === "education" ? `${n}: quando você começou, e quando termina?`
        : k === "project" ? `${n}: quando você fez? O ano basta.`
        : k === "certification" ? `${n}: quando você tirou?`
        : `${n}: quando você entrou, e ainda está lá? Mês e ano, ou só o ano.`,
      what: (k: Kind, n: string) => (k === "project" ? `${n}: o que ele faz, e que parte você construiu?` : `${n}: o que você fazia lá? Uma ou duas linhas, como contaria a um amigo.`),
      number: (_: Kind, n: string) => `${n}: tem algum número que mostre o resultado? Usuários, tempo economizado, uma porcentagem. Pule se não tiver.`,
    },
    said: { when: "Quando", what: "O que fiz", number: "Resultado" },
    updated: (n: string, when: string | null) => `Atualizei ${n}${when ? `, ${when}` : ""}.`,
    done: "Era só isso. Agora escolha um modelo.",
    nothing: "Seu CV já tinha datas e detalhes de tudo. Agora escolha um modelo.",
    rayume: "Rayume",
    answer: "Sua resposta",
    send: "Enviar",
    skip: "Pular",
    updating: "Atualizando…",
    saving: "Salvando…",
    next: "Continuar",
  },
});

type Line = { from: "rayume" | "you"; text: string };
const nameOf = (e: Experience) => e.data.organization || e.data.title;
const question = (a: Ask, lang: Lang) => text[lang].ask[a.gap](a.entry.type, nameOf(a.entry));

// The step after the review: a chat, like the landing page's, asking for what the CV import left out (ask.ts), one
// question at a time. Each entry's answers join its text and the AI refines it (POST /experiences/{id}/refine) in
// the background, one call at a time (the API allows one in flight), while the next question is asked.
export function Details() {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [queue, setQueue] = useState<Ask[] | null>(null);
  const [at, setAt] = useState(0);
  const [log, setLog] = useState<Line[]>([]);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const said = useRef<string[]>([]);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const push = (l: Line) => setLog((was) => [...was, l]);

  useEffect(() => {
    listExperiences().then(
      (list) => {
        const q = asks(list);
        setQueue(q);
        setLog([{ from: "rayume", text: q.length ? question(q[0], lang) : t.nothing }]);
      },
      (e) => {
        setQueue([]);
        setLog([{ from: "rayume", text: explain(e) }]);
      },
    );
  }, [lang, t]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [log, pending]);

  // an entry's answers, once its last question is answered or skipped
  const refine = (e: Experience, lines: string[]) => {
    chain.current = chain.current.then(async () => {
      setPending((n) => n + 1);
      try {
        await updateExperience(e.public_id, { raw_text: withAnswers(e, lines, caps.raw) });
        const out = await refineExperience(e.public_id);
        push({ from: "rayume", text: t.updated(nameOf(out), out.data.start ? dates(out.data.start, out.data.end, lang) : null) });
      } catch (err) {
        push({ from: "rayume", text: explain(err) });
      }
      setPending((n) => n - 1);
    });
  };

  const reply = (answer: string) => {
    if (!queue || at >= queue.length) return;
    const now = queue[at];
    const words = answer.trim();
    push({ from: "you", text: words || t.skip });
    if (words) said.current.push(`${t.said[now.gap]}: ${words}`);
    const next = queue[at + 1];
    if (!next || next.entry.public_id !== now.entry.public_id) {
      if (said.current.length) refine(now.entry, said.current);
      said.current = [];
    }
    push({ from: "rayume", text: next ? question(next, lang) : t.done });
    setAt(at + 1);
    setTyped("");
    box.current?.focus();
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (typed.trim()) reply(typed);
  };
  const enter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };

  // what's still being refined lands before the resume is written from it
  const go = async () => {
    setLeaving(true);
    await chain.current;
    router.push("/onboarding/template");
  };

  const open = queue !== null && at < queue.length;
  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`font-heading ${heading}`}>{t.title}</h1>
      <p className={lede}>{t.lede}</p>

      {queue === null ? (
        <div aria-hidden className="mt-8 grid gap-2">
          <div className="ob-breathe h-12 w-4/5 rounded-2xl bg-ink/[0.05]" />
        </div>
      ) : (
        <div role="log" aria-live="polite" className="mt-8 flex flex-col gap-2.5">
          {log.map((l, i) =>
            l.from === "rayume" ? (
              <p
                key={i}
                className="mr-10 w-fit max-w-full rounded-2xl rounded-bl-md bg-tint px-4 py-2.5 text-[15px] leading-relaxed text-accent-text transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0"
              >
                <span className="sr-only">{t.rayume}: </span>
                {l.text}
              </p>
            ) : (
              <p
                key={i}
                className="ml-10 w-fit max-w-full self-end whitespace-pre-wrap rounded-2xl rounded-br-md bg-surface px-4 py-2.5 text-[15px] leading-relaxed text-ink/80 shadow-card transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0"
              >
                {l.text}
              </p>
            ),
          )}
          {pending > 0 && (
            <p className="ob-breathe w-fit rounded-2xl rounded-bl-md bg-tint px-4 py-2.5 text-[15px] text-accent-text">
              <span className="sr-only">{t.rayume}: </span>
              {t.updating}
            </p>
          )}
          {/* the sticky buttons cover the page's bottom: scroll the newest line clear of them */}
          <div ref={end} className="scroll-mb-40" />
        </div>
      )}

      {open && (
        <form onSubmit={send} className="mt-5">
          <label className="sr-only" htmlFor="answer">
            {t.answer}
          </label>
          <textarea
            id="answer"
            ref={box}
            autoFocus
            rows={2}
            maxLength={1000}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={enter}
            className={`${input} min-h-20 resize-none leading-relaxed`}
          />
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => reply("")} className={buttonClass({ variant: "ghost", size: "lg" })}>
              {t.skip}
            </button>
            <button type="submit" disabled={!typed.trim()} className={buttonClass({ variant: "secondary", size: "lg" })}>
              {t.send}
            </button>
          </div>
        </form>
      )}

      <Actions back="/onboarding/review">
        <button type="button" onClick={go} disabled={leaving || queue === null} className={button}>
          {leaving ? t.saving : t.next}
        </button>
      </Actions>
    </div>
  );
}
