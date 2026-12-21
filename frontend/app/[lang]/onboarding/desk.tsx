"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { ArrowsOut, PaperPlaneTilt, X } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { ApiError, type ResumeContent } from "@/lib/api";
import { caps, importCv, listExperiences, refineExperience, updateExperience, type Experience, type Kind } from "@/lib/experiences";
import { reducedMotion } from "@/lib/motion";
import { Mark } from "../logo";
import { createResume, loadMaster, updateMe } from "../resumes/store";
import { dates } from "../resumes/tex";
import { typeset } from "../resumes/typeset";
import { templates } from "../templates/data";
import { label } from "../templates/labels";
import { Pdf } from "../templates/pdf";
import { asks, withAnswers, type Ask, type Gap } from "./ask";
import { explain, useSlow } from "./shell";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "./store";
import { firstPage } from "./thumb";
import { copy, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";

type Field = "profession" | "address";

const text = copy({
  en: {
    later: "Finish later",
    save: "Save my resume",
    saving: "Saving…",
    rayume: "Rayume",
    left: (n: number) => (n ? `${n} ${n === 1 ? "question" : "questions"} left` : "All set"),
    intro: (n: number, tpl: string) => `Here's your resume, set in ${tpl}. Your CV left ${n === 1 ? "one thing" : `${n} things`} out; answer in your own words, or skip any.`,
    complete: (tpl: string) => `Here's your resume, set in ${tpl}. Your CV had everything I need. Try another look below, then save it.`,
    empty: "I couldn't find any jobs, projects or schools in that. Tell me about one in a few lines: where, what you did, and when.",
    stillEmpty: "Still nothing I can put on a resume. Try a job, a project or your course, with the place and the year.",
    found: (n: number) => `Found ${n === 1 ? "one entry" : `${n} entries`}. It's on the page.`,
    profile: {
      profession: "What do you do, in a few words? It goes under your name.",
      address: "Which city are you in? Recruiters filter by it.",
    } as Record<Field, string>,
    set: {
      profession: "Added under your name.",
      address: "Added to your contact line.",
    } as Record<Field, string>,
    ask: {
      when: (k: Kind, n: string) =>
        k === "education"
          ? `When did you start at ${n}, and when do you finish?`
          : k === "project"
            ? `When did you build ${n}? The year is enough.`
            : k === "certification"
              ? `When did you get ${n}?`
              : `When were you at ${n}? Month and year, or just the year, and whether you're still there.`,
      what: (k: Kind, n: string) => (k === "project" ? `What does ${n} do, and what part did you build?` : `What did you do at ${n}? A line or two, the way you'd tell a friend.`),
      number: (_: Kind, n: string) => `Is there a number that shows how ${n} went? Users, time saved, a percentage. Skip it if there isn't one.`,
    } as Record<Gap, (k: Kind, n: string) => string>,
    said: { when: "When", what: "What I did", number: "Result" } as Record<Gap, string>,
    updated: (n: string, when: string | null) => `Updated ${n}${when ? `, ${when}` : ""}.`,
    done: "That's everything. Pick a look below, then save it.",
    writing: "Polishing the wording for your first resume. About ten seconds.",
    slow: "Taking longer than usual: the AI is busy right now, and I keep trying.",
    ready: "Saved. Opening your resumes.",
    emptySave: "There's nothing on the page to save yet. Tell me about a job, a project or your course first.",
    answer: "Your answer",
    send: "Send",
    skip: "Skip",
    skipped: "Skip",
    updating: "Updating the page…",
    templates: "Templates",
    setting: "Setting your resume",
    failed: "This one couldn't be set right now. Try another look.",
    view: "View it full size",
    pdf: (name: string) => `Your resume in ${name}`,
    close: "Close",
    myResume: "My resume",
  },
  "pt-BR": {
    later: "Terminar depois",
    save: "Salvar meu currículo",
    saving: "Salvando…",
    rayume: "Rayume",
    left: (n: number) => (n ? `${n} ${n === 1 ? "pergunta" : "perguntas"} faltando` : "Tudo pronto"),
    intro: (n: number, tpl: string) =>
      `Aqui está seu currículo, no ${tpl}. Seu CV deixou ${n === 1 ? "uma coisa" : `${n} coisas`} de fora; responda do seu jeito, ou pule qualquer uma.`,
    complete: (tpl: string) => `Aqui está seu currículo, no ${tpl}. Seu CV já tinha tudo. Experimente outro visual abaixo e salve.`,
    empty: "Não encontrei empregos, projetos nem estudos nisso. Me conte sobre um em poucas linhas: onde, o que você fez, e quando.",
    stillEmpty: "Ainda nada que dê para pôr num currículo. Tente um emprego, um projeto ou seu curso, com o lugar e o ano.",
    found: (n: number) => `Encontrei ${n === 1 ? "um item" : `${n} itens`}. Já está na página.`,
    profile: {
      profession: "O que você faz, em poucas palavras? Vai embaixo do seu nome.",
      address: "Em que cidade você está? Recrutadores filtram por ela.",
    },
    set: {
      profession: "Coloquei embaixo do seu nome.",
      address: "Coloquei na sua linha de contato.",
    },
    ask: {
      when: (k: Kind, n: string) =>
        // "n: …" leads with the name, so no article (na UFMG, no Nubank) has to be guessed
        k === "education"
          ? `${n}: quando você começou, e quando termina?`
          : k === "project"
            ? `${n}: quando você fez? O ano basta.`
            : k === "certification"
              ? `${n}: quando você tirou?`
              : `${n}: quando você entrou, e ainda está lá? Mês e ano, ou só o ano.`,
      what: (k: Kind, n: string) =>
        k === "project" ? `${n}: o que ele faz, e que parte você construiu?` : `${n}: o que você fazia lá? Uma ou duas linhas, como contaria a um amigo.`,
      number: (_: Kind, n: string) => `${n}: tem algum número que mostre o resultado? Usuários, tempo economizado, uma porcentagem. Pule se não tiver.`,
    },
    said: { when: "Quando", what: "O que fiz", number: "Resultado" },
    updated: (n: string, when: string | null) => `Atualizei ${n}${when ? `, ${when}` : ""}.`,
    done: "Era só isso. Escolha um visual abaixo e salve.",
    writing: "Polindo o texto do seu primeiro currículo. Uns dez segundos.",
    slow: "Demorando mais que o normal: a IA está ocupada agora, e eu continuo tentando.",
    ready: "Salvo. Abrindo seus currículos.",
    emptySave: "Ainda não há nada na página para salvar. Me conte sobre um emprego, um projeto ou seu curso primeiro.",
    answer: "Sua resposta",
    send: "Enviar",
    skip: "Pular",
    skipped: "Pular",
    updating: "Atualizando a página…",
    templates: "Modelos",
    setting: "Montando seu currículo",
    failed: "Não deu para montar este agora. Tente outro visual.",
    view: "Ver em tamanho real",
    pdf: (name: string) => `Seu currículo no ${name}`,
    close: "Fechar",
    myResume: "Meu currículo",
  },
});

type Line = { from: "rayume" | "you"; text: string };
type Q = { kind: "profile"; field: Field } | { kind: "entry"; ask: Ask } | { kind: "tell" };
// a template set with the resume as it was at rev: the PDF and a picture of its first page
type Made = { pdf: string; pic: string; rev: number };

const nameOf = (e: Experience) => e.data.organization || e.data.title;
const tplName = (file: string) => templates.find((x) => x.file === file)?.name ?? file;
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

// What to ask, in order: what you do (it sits under your name, so the page changes at once), then what the CV left
// out of each entry (ask.ts), then the city. Nothing found: a few lines about anything, read like a CV.
function questions(p: ResumeContent["profile"], list: Experience[]): Q[] {
  if (!list.length) return [{ kind: "tell" }];
  const profile = (f: Field): Q[] => (p[f] ? [] : [{ kind: "profile", field: f }]);
  return [...profile("profession"), ...asks(list).map((ask): Q => ({ kind: "entry", ask })), ...profile("address")];
}
function question(q: Q, lang: Lang) {
  const t = text[lang];
  if (q.kind === "profile") return t.profile[q.field];
  if (q.kind === "tell") return t.empty;
  return t.ask[q.ask.gap](q.ask.entry.type, nameOf(q.ask.entry));
}

// The desk: the resume, typeset for real (the Master Resume through the live preview), in the middle; Rayume in the
// margin asking for what the CV left out, each answer landing on the page; and the templates fanned out below it,
// each one the same resume set differently. Picking one turns the page over to it. Save writes the first resume
// (POST /resumes, the AI polishing the wording) in the template on the page, and it drops into /resumes.
export function Desk({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [content, setContent] = useState<ResumeContent | null>(null);
  // the content's version: every change to it sets every template again
  const [rev, setRev] = useState(0);
  const [template, setTemplate] = useState(() => readOnboarding().template);
  const [made, setMade] = useState<Record<string, Made>>({});
  const [failed, setFailed] = useState<Record<string, number>>({});
  const [queue, setQueue] = useState<Q[] | null>(null);
  const [at, setAt] = useState(0);
  const [log, setLog] = useState<Line[]>([]);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(0);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [saving, setSaving] = useState<"" | "writing" | "done">("");
  const [id, setId] = useState("");
  const [full, setFull] = useState(false);
  const said = useRef<string[]>([]);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const box = useRef<HTMLTextAreaElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const slow = useSlow(saving === "writing");
  const push = (l: Line) => setLog((was) => [...was, l]);

  const reload = useCallback(async () => {
    const m = await loadMaster();
    setContent(m.content);
    setRev((r) => r + 1);
    return m.content;
  }, []);

  useEffect(() => {
    Promise.all([loadMaster(), listExperiences()]).then(
      ([m, list]) => {
        setContent(m.content);
        setRev((r) => r + 1);
        const q = questions(m.content.profile, list);
        const name = tplName(readOnboarding().template);
        setQueue(q);
        setLog(
          !list.length
            ? [{ from: "rayume", text: question(q[0], lang) }]
            : q.length
              ? [
                  { from: "rayume", text: t.intro(q.length, name) },
                  { from: "rayume", text: question(q[0], lang) },
                ]
              : [{ from: "rayume", text: t.complete(name) }],
        );
      },
      (e) => {
        setQueue([]);
        setLog([{ from: "rayume", text: explain(e) }]);
      },
    );
  }, [lang, t]);

  // Every template set with the resume, the one on the page first, one at a time (the live preview allows a few a
  // second; a 429 waits a second and tries again). A template already set at this rev is skipped, so switching
  // templates or a new answer only sets what's out of date. Two answers in a row can set one twice; the newer stays.
  const kept = useRef(made);
  useEffect(() => {
    kept.current = made;
  }, [made]);
  useEffect(() => {
    if (!content) return;
    let gone = false;
    (async () => {
      const order = [template, ...templates.map((x) => x.file).filter((f) => f !== template)];
      for (const file of order) {
        if (gone) return;
        if ((kept.current[file]?.rev ?? 0) >= rev) continue;
        for (let tries = 0; tries < 3 && !gone; tries++) {
          try {
            const pdf = await typeset(content, file, tex[file]);
            const pic = await firstPage(pdf, 720);
            setMade((was) => {
              if ((was[file]?.rev ?? 0) > rev) return was;
              return { ...was, [file]: { pdf, pic, rev } };
            });
            break;
          } catch (e) {
            if (!(e instanceof ApiError && e.status === 429)) {
              setFailed((was) => ({ ...was, [file]: rev }));
              break;
            }
            await sleep(1000);
          }
        }
      }
    })();
    return () => {
      gone = true;
    };
  }, [content, rev, template, tex]);

  // what Rayume does with an answer runs one at a time, in order (the API allows one AI call in flight)
  const run = (job: () => Promise<void>) => {
    chain.current = chain.current.then(async () => {
      setPending((n) => n + 1);
      try {
        await job();
      } catch (e) {
        push({ from: "rayume", text: explain(e) });
      }
      setPending((n) => n - 1);
    });
  };
  // a change landed: Rayume says so, and a note pins to the page for a moment
  const landed = (words: string) => {
    push({ from: "rayume", text: words });
    setNote({ text: words, n: Date.now() });
  };
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 4200);
    return () => clearTimeout(id);
  }, [note]);

  const reply = (answer: string) => {
    if (!queue || at >= queue.length || saving) return;
    const now = queue[at];
    const words = answer.trim();
    push({ from: "you", text: words || t.skipped });
    setTyped("");
    box.current?.focus();

    if (now.kind === "tell") {
      if (!words) return push({ from: "rayume", text: t.done });
      return run(async () => {
        await importCv(words);
        const [c, list] = await Promise.all([reload(), listExperiences()]);
        if (!list.length) return push({ from: "rayume", text: t.stillEmpty });
        const q = questions(c.profile, list);
        landed(t.found(list.length));
        setQueue(q);
        setAt(0);
        push({
          from: "rayume",
          text: q.length ? question(q[0], lang) : t.done,
        });
      });
    }

    if (now.kind === "profile" && words) {
      const field = now.field;
      run(async () => {
        await updateMe({ [field]: words.slice(0, 120) });
        await reload();
        landed(t.set[field]);
      });
    }
    if (now.kind === "entry") {
      if (words) said.current.push(`${t.said[now.ask.gap]}: ${words}`);
      const next = queue[at + 1];
      // an entry's answers go together, once its last question is answered or skipped
      if (next?.kind !== "entry" || next.ask.entry.public_id !== now.ask.entry.public_id) {
        const lines = said.current;
        const e = now.ask.entry;
        said.current = [];
        if (lines.length)
          run(async () => {
            await updateExperience(e.public_id, {
              raw_text: withAnswers(e, lines, caps.raw),
            });
            const out = await refineExperience(e.public_id);
            await reload();
            landed(t.updated(nameOf(out), out.data.start ? dates(out.data.start, out.data.end, lang) : null));
          });
      }
    }
    const next = queue[at + 1];
    push({ from: "rayume", text: next ? question(next, lang) : t.done });
    setAt(at + 1);
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (typed.trim()) reply(typed);
  };
  const enter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };

  const pick = (file: string) => {
    setTemplate(file);
    saveOnboarding({ template: file });
  };

  // Save: what's still being refined lands first, then the AI writes the first resume from it
  const save = async () => {
    setSaving("writing");
    push({ from: "rayume", text: t.writing });
    await chain.current;
    saveOnboarding({ template });
    try {
      const r = await createResume({ title: t.myResume, template });
      saveOnboarding({ resume: r.public_id });
      await markOnboarded();
      setId(r.public_id);
      setSaving("done");
      push({ from: "rayume", text: t.ready });
    } catch (e) {
      setSaving("");
      const m = explain(e);
      push({ from: "rayume", text: m === "empty" ? t.emptySave : m });
    }
  };

  // Saved: a beat to see the tick, then /resumes opens with ?new= so the card says it's new. Where the browser has
  // View Transitions, the page becomes that card: both are named resume-<id>, and the browser morphs one into the
  // other. A MutationObserver, not requestAnimationFrame: a transition pauses rendering while this runs, so frames
  // never come, and the browser gives up after 4 s with the page frozen.
  useEffect(() => {
    if (saving !== "done") return;
    const url = `/resumes?${new URLSearchParams({ new: id })}`;
    const morph = !reducedMotion() && !!document.startViewTransition;
    const timer = setTimeout(() => {
      clearOnboarding();
      if (!morph) return router.replace(url);
      const card = `[data-resume-card="${CSS.escape(id)}"]`;
      document.startViewTransition(
        () =>
          new Promise<void>((done) => {
            const watch = new MutationObserver(() => document.querySelector(card) && finish());
            const limit = setTimeout(() => finish(), 1500);
            const finish = () => {
              watch.disconnect();
              clearTimeout(limit);
              done();
            };
            watch.observe(document.body, { childList: true, subtree: true });
            router.replace(url);
          }),
      );
    }, 1400);
    return () => clearTimeout(timer);
  }, [saving, id, router]);

  // the page leans a little toward the pointer, like paper picked up off a desk (not on touch, not with reduced motion)
  const lean = (e: PointerEvent) => {
    const el = page.current;
    if (!el || e.pointerType !== "mouse" || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(x * 5).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-y * 4).toFixed(2)}deg`);
  };
  const rest = () => {
    page.current?.style.setProperty("--ry", "0deg");
    page.current?.style.setProperty("--rx", "0deg");
  };

  const shown = made[template];
  const stale = !!shown && shown.rev < rev;
  const broke = !shown && failed[template] === rev;
  const total = queue?.length ?? 0;
  const open = queue !== null && at < total && !saving;
  const left = Math.max(0, total - at);
  const busy = pending > 0 || stale;

  const chat = (
    <section aria-label={t.rayume} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 px-5 pt-4 pb-3 lg:px-6 lg:pt-6">
        <Progress done={total ? at / total : 1} />
        <div className="min-w-0">
          <p className="text-[15px] font-medium leading-tight">{t.rayume}</p>
          <p className="text-[13px] text-ink/70">{busy ? t.updating : t.left(queue ? left : 0)}</p>
        </div>
      </div>
      {/* column-reverse keeps the scroll at the newest line, whatever the box's height does */}
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto [scrollbar-width:thin]">
        <div role="log" aria-live="polite" className="flex flex-col gap-2.5 px-5 pb-3 lg:px-6">
          {log.map((l, i) =>
            l.from === "rayume" ? (
              <p
                key={i}
                className="mr-8 w-fit max-w-full rounded-2xl rounded-bl-md bg-tint px-4 py-2.5 text-[15px] leading-relaxed text-accent-text transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0"
              >
                <span className="sr-only">{t.rayume}: </span>
                {l.text}
              </p>
            ) : (
              <p
                key={i}
                className="ml-8 w-fit max-w-full self-end whitespace-pre-wrap rounded-2xl rounded-br-md bg-surface px-4 py-2.5 text-[15px] leading-relaxed text-ink/80 shadow-card transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-1.5 starting:opacity-0"
              >
                {l.text}
              </p>
            ),
          )}
          {(pending > 0 || saving === "writing") && (
            <p aria-hidden className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-tint px-4 py-3.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="ob-dot size-1.5 rounded-full bg-accent-text" style={{ "--d": `${i * 0.15}s` } as CSSProperties} />
              ))}
            </p>
          )}
          {slow && <p className="text-[13px] text-ink/70">{t.slow}</p>}
        </div>
      </div>
      {open && (
        <form onSubmit={send} className="px-4 pt-1 pb-4 lg:px-5 lg:pb-5">
          <label className="sr-only" htmlFor="answer">
            {t.answer}
          </label>
          <div className="flex items-end gap-1 rounded-[26px] bg-surface p-1.5 pl-4 shadow-card transition focus-within:shadow-[0_0_0_2px_var(--color-accent-text)]">
            <textarea
              id="answer"
              ref={box}
              rows={1}
              maxLength={1000}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={enter}
              className="block max-h-36 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-normal outline-none [field-sizing:content]"
            />
            <button
              type="button"
              onClick={() => reply("")}
              className="h-11 shrink-0 rounded-full px-3.5 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink"
            >
              {t.skip}
            </button>
            <button
              type="submit"
              disabled={!typed.trim()}
              aria-label={t.send}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition hover:bg-ink/85 disabled:opacity-30"
            >
              <PaperPlaneTilt aria-hidden weight="fill" className="size-4.5" />
            </button>
          </div>
        </form>
      )}
    </section>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-ink/10 px-4 sm:px-6">
        <span className="flex items-center gap-2">
          <Mark className="h-6 w-auto text-ink" />
          <span className={`${GeistSerifRegular.className} text-[21px] leading-none max-sm:hidden`}>Rayume</span>
        </span>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/resumes" className="grid h-11 place-items-center rounded-full px-3 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink">
            {t.later}
          </Link>
          <button type="button" onClick={save} disabled={!content || !!saving || queue === null} className={buttonClass({ size: "lg" })}>
            {saving ? t.saving : t.save}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* desktop: Rayume in the left margin */}
        <aside className="flex min-h-0 w-[25rem] shrink-0 flex-col border-r border-ink/10 max-lg:hidden xl:w-[27rem]">{chat}</aside>

        <section aria-label={t.setting} className="relative flex min-h-0 flex-1 flex-col bg-mist/60" onPointerMove={lean} onPointerLeave={rest}>
          {/* the page, as large as the room allows: width from the box's height through the sheet's proportions */}
          <div className="relative min-h-0 flex-1 [container-type:size]">
            <div className="absolute inset-0 grid place-items-center p-4 lg:p-8">
              <div
                ref={page}
                data-theme="light"
                className="ob-page relative aspect-[8.5/11] w-[min(100cqw_-_2rem,(100cqh_-_2rem)*0.7727)] lg:w-[min(100cqw_-_4rem,(100cqh_-_4rem)*0.7727)]"
                style={
                  saving === "done" && id
                    ? ({
                        viewTransitionName: `resume-${id}`,
                        viewTransitionClass: "resume",
                      } as CSSProperties)
                    : ({ viewTransitionName: "ob-sheet" } as CSSProperties)
                }
              >
                {/* keyed by the template: picking another turns the page over to it */}
                <div key={template} className="ob-turn absolute inset-0 overflow-hidden rounded-[3px] bg-white shadow-float">
                  {shown ? (
                    <button type="button" onClick={() => setFull(true)} aria-label={t.view} className="group absolute inset-0 cursor-zoom-in">
                      {/* keyed by the picture: a new version inks in behind a band sweeping across */}
                      <span key={shown.pic} className="absolute inset-0">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL drawn here, nothing for next/image to optimise */}
                        <img src={shown.pic} alt={t.pdf(tplName(template))} className="ob-fresh absolute inset-0 size-full object-cover object-top" />
                        {shown.rev > 1 && <span aria-hidden className="ob-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-accent/[0.12] to-transparent" />}
                      </span>
                      <span
                        aria-hidden
                        className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-ink/70 opacity-0 shadow-card backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100"
                      >
                        <ArrowsOut className="size-4" />
                      </span>
                    </button>
                  ) : (
                    <Blank broke={broke} label={broke ? t.failed : t.setting} />
                  )}
                  {(stale || saving === "writing") && (
                    <span aria-hidden className="ob-scan pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-accent/[0.08] to-transparent">
                      <span className="absolute inset-x-0 top-1/2 h-px bg-accent/40" />
                    </span>
                  )}
                </div>
                {/* a margin note: what the last answer changed, pinned to the page's edge for a moment */}
                {note && (
                  <p
                    key={note.n}
                    aria-hidden
                    className="ob-note absolute top-[12%] left-full z-10 ml-4 w-48 rounded-xl bg-surface px-3.5 py-2.5 text-[13px] leading-snug text-ink shadow-float max-xl:hidden"
                  >
                    <span className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 bg-surface" />
                    {note.text}
                  </p>
                )}
                {saving === "done" && (
                  <span className="ob-pop absolute -top-3 -right-3 grid size-11 place-items-center rounded-full bg-accent-deep text-white ring-4 ring-paper">
                    <svg aria-hidden viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  </span>
                )}
              </div>
            </div>
          </div>
          <p role="status" className="sr-only">
            {saving === "done" ? t.ready : busy ? t.updating : ""}
          </p>

          <Fan template={template} made={made} pick={pick} disabled={!!saving} />
        </section>

        {/* phones: Rayume in a sheet under the page */}
        <aside className="flex max-h-[42dvh] min-h-48 flex-col rounded-t-3xl bg-paper shadow-[0_-12px_32px_-18px_rgb(22_27_34/0.35)] lg:hidden">{chat}</aside>
      </div>

      <Dialog.Root open={full && !!shown} onOpenChange={setFull}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40 transition duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-card bg-paper shadow-float transition duration-200 ease-out data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 sm:inset-6 lg:inset-x-[max(1.5rem,calc(50vw-34rem))]">
            <div className="flex items-center gap-2 border-b border-ink/10 py-2 pr-2 pl-5">
              <Dialog.Title className="min-w-0 flex-1 truncate font-heading text-[22px] leading-tight">{tplName(template)}</Dialog.Title>
              <Dialog.Close aria-label={t.close} className="grid size-11 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                <X aria-hidden className="size-5" />
              </Dialog.Close>
            </div>
            <div className="flex min-h-0 flex-1 flex-col bg-mist">
              {shown && <Pdf src={shown.pdf} title={t.pdf(tplName(template))} start={typeof innerWidth === "number" && innerWidth < 640 ? 1 : 0.75} />}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

// a page not set yet: the shape of a resume, breathing; or, when it couldn't be set, saying so
function Blank({ broke, label: words }: { broke: boolean; label: string }) {
  return (
    <div className="absolute inset-0 px-[9%] pt-[9%]">
      {broke ? (
        <p className="pt-[30%] text-center text-[14px] text-ink/70">{words}</p>
      ) : (
        <div className="grid gap-[3%]">
          <span className="sr-only">{words}</span>
          {[36, 58, 0, 100, 94, 86, 70, 0, 100, 80, 90, 0, 100, 66].map((w, i) =>
            w ? (
              <span
                key={i}
                className={`ob-breathe block h-1.5 rounded-full lg:h-2 bg-ink/10 ${i < 2 ? "mx-auto" : ""}`}
                style={{ width: `${w}%`, "--d": `${i * 0.08}s` } as CSSProperties}
              />
            ) : (
              <span key={i} className="h-1" />
            ),
          )}
        </div>
      )}
    </div>
  );
}

// Rayume's mark in a ring that fills as the questions are answered
function Progress({ done }: { done: number }) {
  const c = 2 * Math.PI * 21;
  return (
    <span aria-hidden className="relative grid size-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-ink/10" />
        <circle
          cx="24"
          cy="24"
          r="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - done)}
          className="text-accent-deep transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        />
      </svg>
      <span className="grid size-9 place-items-center rounded-full bg-tint text-accent-text">
        <Mark className="h-5 w-auto" />
      </span>
    </span>
  );
}

// The templates, fanned out like a hand of cards under the page, each the same resume set in it. The one on the
// page is lifted out of the hand; a card rises as the pointer passes over it. Arrow keys move along the hand.
function Fan({ template, made, pick, disabled }: { template: string; made: Record<string, Made>; pick: (file: string) => void; disabled: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const mid = (templates.length - 1) / 2;
  const at = templates.findIndex((x) => x.file === template);
  const tpl = templates[at] ?? templates[0];

  return (
    <div className="shrink-0 pt-1 pb-3 lg:pb-5">
      <div
        role="radiogroup"
        aria-label={t.templates}
        onKeyDown={(e) => {
          const by = (
            {
              ArrowLeft: -1,
              ArrowUp: -1,
              ArrowRight: 1,
              ArrowDown: 1,
            } as Record<string, number>
          )[e.key];
          if (!by) return;
          e.preventDefault();
          const i = (at + by + templates.length) % templates.length;
          pick(templates[i].file);
          (e.currentTarget.children[i] as HTMLElement).focus();
        }}
        className="flex justify-center"
      >
        {templates.map((x, i) => {
          const on = x.file === template;
          const off = i - mid;
          return (
            <button
              key={x.file}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={x.name}
              tabIndex={on ? 0 : -1}
              disabled={disabled}
              onClick={() => pick(x.file)}
              style={
                {
                  "--ob-r": `${off * 4}deg`,
                  "--ob-y": `${Math.abs(off) ** 2 * 1.6}px`,
                  zIndex: on ? 20 : 10 - Math.round(Math.abs(off)),
                } as CSSProperties
              }
              className={`ob-card relative -mx-1.5 aspect-[8.5/11] w-12 shrink-0 overflow-hidden rounded-[3px] bg-white transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-text disabled:pointer-events-none motion-reduce:transition-none sm:-mx-2 sm:w-14 lg:w-[4.5rem] ${on ? "ob-card-on shadow-[0_0_0_2px_var(--color-accent-deep),0_14px_28px_-14px_rgb(22_27_34/0.45)]" : "shadow-card hover:z-30"}`}
              data-theme="light"
            >
              {made[x.file] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a blob URL
                <img src={made[x.file].pic} alt="" className="ob-fresh size-full object-cover object-top" />
              ) : (
                <span className="ob-breathe block size-full bg-ink/[0.04]" style={{ "--d": `${i * 0.12}s` } as CSSProperties} />
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[13px] text-ink/70" aria-hidden>
        <span className="font-medium text-ink">{tpl.name}</span>
        {", "}
        {label(lang, tpl.layout).toLowerCase()}
      </p>
    </div>
  );
}
