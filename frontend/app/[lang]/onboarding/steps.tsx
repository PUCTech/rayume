"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowSquareOut, Check, CircleNotch, FileArrowUp, FileText, LinkSimple, Plus, NotePencil, X } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { copy, type Lang } from "@/lib/i18n";
import type { CareerStage, Link } from "@/lib/auth";
import type { Experience } from "@/lib/experiences";
import { GitHub, input } from "../(auth)/form";
import { stages } from "../career";
import { useLang } from "../lang";
import { isWebUrl, PORTFOLIO, shown, siteOf, withScheme } from "../settings/profile/links";
import { Words } from "../words";
import { ACCEPT, readFile } from "./cv";
import { choices, isTech, nameOf, pasts, pastName, starts, type Past, type Q } from "./questions";

const text = copy({
  en: {
    back: "Back",
    next: "Continue",
    skip: "Skip",
    start: "Start with what you already have",
    lead: "Rayume turns it into a resume and asks only about what's missing.",
    drop: "Drop your CV here",
    dropping: "Let go to read it",
    choose: "or choose a PDF, Lattes or text file",
    add: "Add your CV",
    kinds: "PDF, Lattes or text file",
    opening: "Opening your file",
    isIn: "Your CV is in. Add anything else below, then continue.",
    replace: "Replace",
    remove: "Remove this file",
    linkedin: "I have LinkedIn",
    linkedinHow: ["Open your profile on a computer", "Under your name, open More or Resources", "Pick Save to PDF, then drop the file above"],
    linkedinOpen: "Open my profile",
    lattes: "I have a Lattes",
    lattesHow: ["Open your Lattes on a computer", "At the top right, click XML to download it", "Drop the .zip file above, without unzipping it"],
    lattesOpen: "Find my Lattes",
    github: { "": "I have projects on GitHub", reading: "Reading your GitHub", ready: "Choose which GitHub projects to add", none: "Nothing new on your GitHub", failed: "Your GitHub wasn't read. Try again", added: "GitHub projects added" },
    paste: "Paste it or say it",
    pasteHint: "Your old CV, or a few lines: where you study, what you built, any job",
    nothing: "I don't have a CV yet",
    links: "Where can people find you?",
    linksHint: "These go at the top of your resume. Leave empty any you don't have.",
    linksCv: "Your CV is in. Check your links, or add one it doesn't have. Then Rayume reads the rest.",
    readCv: "Read my CV",
    portfolio: "Portfolio",
    linkExample: { LinkedIn: "linkedin.com/in/you", GitHub: "github.com/you", other: "yoursite.com" },
    badLink: "That isn't a web address. Check it, or leave it empty.",
    stage: "Where are you right now?",
    stageHint: "This stays off your resume.",
    role: "What are you going for?",
    roleHint: "This stays off your resume too. You can change it later.",
    roleOther: "Something else",
    language: (from: string) => `Your CV is in ${from}. Which language should the resume be in?`,
    keep: (from: string) => `Keep it in ${from}`,
    translate: (to: string) => `Write it in ${to}`,
    when: { education: (n: string) => `When were you at ${n}?`, project: (n: string) => `When did you make ${n}?`, other: (n: string) => `When were you at ${n}?` },
    from: "Started",
    to: "Ended",
    finish: "Finishes",
    now: "Still there",
    notYet: "Not sure yet",
    earlier: "Earlier",
    month: "Month (optional)",
    what: { project: (n: string) => `What did you do in ${n}?`, other: (n: string) => `What did you do at ${n}?` },
    whatHint: "Tap everything that's true.",
    whatMore: "A detail makes it stronger: which feature, for whom, with what",
    number: (n: string) => `How many people used your work in ${n}?`,
    numberHint: "A rough size is fine.",
    numberMore: "Or another number: time saved, a grade, downloads",
    intro: "Your CV opens with an introduction. Should your resumes too?",
    introHint: "It goes under the heading Summary, rewritten for each job. You can change this in Settings.",
    introKeep: "Open with a summary",
    introDrop: "Leave it out",
    city: "Which city are you in?",
    cityHint: "Recruiters filter by it.",
    cityExample: "São Paulo, Brazil",
    missing: "Is any of this missing from your CV?",
    nothingYet: "Which of these have you done?",
    missingHint: "It all counts, paid or not. Tap what's true and you'll tell me about each one.",
    tellHint: "One or two lines, the way you'd tell a friend.",
  },
  "pt-BR": {
    back: "Voltar",
    next: "Continuar",
    skip: "Pular",
    start: "Comece com o que você já tem",
    lead: "O Rayume transforma em currículo e só pergunta o que estiver faltando.",
    drop: "Solte seu CV aqui",
    dropping: "Pode soltar para eu ler",
    choose: "ou escolha um PDF, Lattes ou arquivo de texto",
    add: "Adicionar meu CV",
    kinds: "PDF, Lattes ou arquivo de texto",
    opening: "Abrindo seu arquivo",
    isIn: "Seu CV chegou. Junte o que mais quiser abaixo e continue.",
    replace: "Trocar",
    remove: "Tirar este arquivo",
    linkedin: "Tenho LinkedIn",
    linkedinHow: ["Abra seu perfil num computador", "Embaixo do seu nome, abra Mais ou Recursos", "Escolha Salvar como PDF e solte o arquivo ali em cima"],
    linkedinOpen: "Abrir meu perfil",
    lattes: "Tenho Lattes",
    lattesHow: ["Abra seu Lattes num computador", "No canto superior direito, clique em XML para baixar", "Solte o arquivo .zip ali em cima, sem descompactar"],
    lattesOpen: "Achar meu Lattes",
    github: { "": "Tenho projetos no GitHub", reading: "Lendo seu GitHub", ready: "Escolher quais projetos do GitHub entram", none: "Nada novo no seu GitHub", failed: "Não deu para ler seu GitHub. Tente de novo", added: "Projetos do GitHub adicionados" },
    paste: "Quero colar ou falar",
    pasteHint: "Seu CV antigo, ou algumas linhas: onde você estuda, o que construiu, algum emprego",
    nothing: "Ainda não tenho CV",
    links: "Onde as pessoas encontram você?",
    linksHint: "Vão no topo do seu currículo. Deixe vazio o que você não tiver.",
    linksCv: "Seu CV chegou. Confira seus links, ou coloque um que falta. Depois o Rayume lê o resto.",
    readCv: "Ler meu CV",
    portfolio: "Portfólio",
    linkExample: { LinkedIn: "linkedin.com/in/voce", GitHub: "github.com/voce", other: "seusite.com" },
    badLink: "Isso não é um endereço da web. Confira, ou deixe vazio.",
    stage: "Qual é o seu momento?",
    stageHint: "Isso não entra no currículo.",
    role: "Que vaga você procura?",
    roleHint: "Isso também não entra no currículo. Dá para mudar depois.",
    roleOther: "Outra coisa",
    language: (from: string) => `Seu CV está em ${from}. Em que idioma fica o currículo?`,
    keep: (from: string) => `Manter em ${from}`,
    translate: (to: string) => `Escrever em ${to}`,
    when: { education: (n: string) => `${n}: quando foi?`, project: (n: string) => `${n}: em que ano você fez?`, other: (n: string) => `${n}: de quando a quando?` },
    from: "Começou",
    to: "Terminou",
    finish: "Termina",
    now: "Ainda estou lá",
    notYet: "Ainda não sei",
    earlier: "Antes",
    month: "Mês (opcional)",
    what: { project: (n: string) => `${n}: o que você fez?`, other: (n: string) => `${n}: o que você fazia lá?` },
    whatHint: "Toque em tudo que for verdade.",
    whatMore: "Um detalhe ajuda muito: qual funcionalidade, para quem, com o quê",
    number: (n: string) => `${n}: quantas pessoas usaram o seu trabalho?`,
    numberHint: "Pode ser aproximado.",
    numberMore: "Ou outro número: tempo economizado, uma nota, downloads",
    intro: "Seu CV abre com uma apresentação. Seus currículos também devem abrir?",
    introHint: "Ela fica na seção Resumo, reescrita para cada vaga. Dá para mudar nas Configurações.",
    introKeep: "Abrir com um resumo",
    introDrop: "Deixar de fora",
    city: "Em que cidade você está?",
    cityHint: "Recrutadores filtram por ela.",
    cityExample: "São Paulo, Brasil",
    missing: "Algo disso ficou de fora do seu CV?",
    nothingYet: "O que você já fez desta lista?",
    missingHint: "Tudo conta, pago ou não. Toque no que for verdade e depois me conte sobre cada um.",
    tellHint: "Uma ou duas linhas, como contaria a um amigo.",
  },
});

export type Dates = { start: string; end: string | null };
// drop: the introduction stays off the resumes
export type Answer = { picks: string[]; words: string; dates?: Dates; drop?: boolean; links?: Link[] };
export const noAnswer: Answer = { picks: [], words: "" };

const tap =
  "ob-tap relative flex min-h-11 items-center gap-2.5 text-left text-[15px] leading-snug text-ink shadow-card transition-[background-color,box-shadow,transform] duration-200 ease-out hover:bg-ink/[0.03] active:scale-[0.98] aria-checked:bg-tint aria-checked:text-accent-text aria-checked:shadow-[0_0_0_1.5px_var(--color-accent-text)] motion-reduce:transition-none";
const pill = `${tap} rounded-full px-4 py-2`;
const row = `${tap} w-full rounded-card px-4 py-3.5`;

function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full transition-colors duration-200 ${on ? "bg-accent-deep text-white" : "shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--color-ink)_22%,transparent)]"}`}>
      {on && <Check weight="bold" className="ob-pop size-3" />}
    </span>
  );
}

function Taps({ label, options, picked, onPick, many = false, rows = false }: { label: string; options: string[]; picked: string[]; onPick: (o: string) => void; many?: boolean; rows?: boolean }) {
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    if (!by) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
    e.preventDefault();
    all[(all.indexOf(document.activeElement as HTMLElement) + by + all.length) % all.length]?.focus();
  };
  return (
    <div role={many ? "group" : "radiogroup"} aria-label={label} onKeyDown={move} className={rows ? "grid gap-2" : "flex flex-wrap gap-2"}>
      {options.map((o, i) => {
        const on = picked.includes(o);
        return (
          <button key={o} type="button" role={many ? "checkbox" : "radio"} aria-checked={on} onClick={() => onPick(o)} style={{ "--d": `${i * 28}ms` } as CSSProperties} className={rows ? row : pill}>
            {rows && <Tick on={on} />}
            {o}
            {many && on && (
              <span aria-hidden className="ob-pop absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-accent-deep text-white ring-2 ring-paper">
                <Check weight="bold" className="size-3" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Frame({ title, hint, children, foot, onBack, aside }: { title: string; hint?: string; children?: ReactNode; foot?: ReactNode; onBack?: () => void; aside?: ReactNode }) {
  const t = text[useLang()];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-6 sm:px-8 lg:pt-[max(2rem,9dvh)]">
        <div className="mx-auto max-w-[30rem]">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h1 tabIndex={-1} data-step-title className="font-heading text-[27px] leading-[1.12] tracking-[-0.02em] text-balance outline-none [overflow-wrap:anywhere] sm:text-[31px]">
                {title}
              </h1>
              {hint && <p className="mt-2.5 text-[15px] leading-relaxed text-ink/70">{hint}</p>}
            </div>
            {aside}
          </div>
          {children && <div className="mt-6">{children}</div>}
        </div>
      </div>
      {(foot || onBack) && (
        <div className="shrink-0 border-t border-ink/10 bg-paper px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-8">
          <div className="mx-auto flex max-w-[30rem] items-center gap-2">
            {onBack && (
              <button type="button" onClick={onBack} className="-ml-3 flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium text-ink/70 transition hover:bg-ink/5 hover:text-ink">
                <ArrowLeft aria-hidden className="size-4" />
                {t.back}
              </button>
            )}
            <div className={`ml-auto flex flex-wrap-reverse items-center justify-end gap-2 ${onBack ? "" : "max-sm:w-full max-sm:[&>button:nth-child(2)]:flex-1 max-sm:has-[>button:nth-child(2)]:[&>button]:flex-1"}`}>{foot}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export type Doc = { name: string; text: string };
export type Hub = "" | "reading" | "ready" | "none" | "failed" | "added";

// how the GitHub import is going, on the button that opens it
export function HubState({ hub, children }: { hub: Hub; children?: ReactNode }) {
  const t = text[useLang()];
  return (
    <>
      <span aria-hidden className={`grid size-5 shrink-0 place-items-center ${hub === "ready" || hub === "added" ? "text-accent-text" : "text-ink/65"}`}>
        {hub === "reading" ? <CircleNotch className="size-5 animate-spin motion-reduce:animate-none" /> : hub === "added" ? <Check weight="bold" className="ob-pop size-5" /> : <GitHub />}
      </span>
      <span>{(!hub && children) || t.github[hub]}</span>
    </>
  );
}

// Everything they have goes in here, in any order, and nothing moves on until they press Continue
export function Start({ over, doc, words, hub, ready, onDoc, onWords, onGitHub, onNothing, onNext, problem }: { over: boolean; doc: Doc | null; words: string; hub: Hub; ready: boolean; onDoc: (doc: Doc | null) => void; onWords: (words: string) => void; onGitHub: () => void; onNothing: () => void; onNext: () => void; problem: string }) {
  const lang = useLang();
  const t = text[lang];
  const file = useRef<HTMLInputElement>(null);
  const [opening, setOpening] = useState(false);
  const [bad, setBad] = useState("");
  const [open, setOpen] = useState<"" | "linkedin" | "lattes" | "paste">(words ? "paste" : "");
  const panel = useId();
  const take = (f?: File) => {
    if (!f) return;
    setBad("");
    setOpening(true);
    readFile(f)
      .then((text) => onDoc({ name: f.name, text }), (e: Error) => setBad(e.message))
      .finally(() => setOpening(false));
  };
  const latest = useRef(take);
  useEffect(() => {
    latest.current = take;
  });
  useEffect(() => {
    const got = (e: Event) => latest.current((e as CustomEvent<File>).detail);
    addEventListener("rayume:file", got);
    return () => removeEventListener("rayume:file", got);
  }, []);
  const item = "flex min-h-13 w-full items-center gap-3 px-4 py-3 text-left text-[15px] font-medium transition-colors duration-150 hover:bg-ink/[0.03] -outline-offset-2";
  const said = bad || problem;
  return (
    <Frame
      title={t.start}
      hint={t.lead}
      foot={
        <button type="button" disabled={!ready || opening} onClick={onNext} className={`${buttonClass({ size: "lg" })} max-sm:w-full disabled:opacity-50`}>
          {t.next}
        </button>
      }
    >
      {doc ? (
        <div className={`ob-tap flex items-center gap-3 rounded-card p-4 shadow-card transition-colors duration-200 motion-reduce:transition-none ${over ? "bg-tint" : "bg-surface"}`}>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-deep text-white">
            {opening ? <CircleNotch className="size-5 animate-spin motion-reduce:animate-none" /> : <Check weight="bold" className="ob-pop size-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium">{doc.name}</span>
            <span role="status" className="mt-0.5 block text-[14px] leading-snug text-ink/70">{opening ? t.opening : over ? t.dropping : t.isIn}</span>
          </span>
          <button type="button" disabled={opening} onClick={() => file.current?.click()} className="min-h-9 shrink-0 px-1 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline pointer-coarse:min-h-11">
            {t.replace}
          </button>
          <button type="button" disabled={opening} aria-label={t.remove} title={t.remove} onClick={() => onDoc(null)} className="-mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-ink/60 transition hover:bg-ink/5 hover:text-ink pointer-coarse:size-11">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => file.current?.click()}
          disabled={opening}
          className={`ob-tap flex w-full flex-col items-center rounded-card border-[1.5px] border-dashed px-5 py-9 text-center transition duration-200 ease-out motion-reduce:transition-none ${over ? "scale-[1.01] border-accent-text bg-tint" : "border-ink/20 bg-surface hover:border-accent-text hover:bg-tint/60"}`}
        >
          <span aria-hidden className={`grid size-12 place-items-center rounded-full transition duration-300 ${over ? "-translate-y-1 bg-accent-deep text-white" : "bg-tint text-accent-text"}`}>
            {opening ? <CircleNotch className="size-6 animate-spin motion-reduce:animate-none" /> : <FileArrowUp className="size-6" />}
          </span>
          <span className="mt-3 text-[17px] font-medium">
            {opening ? (
              t.opening
            ) : over ? (
              t.dropping
            ) : (
              <>
                <span className="pointer-coarse:hidden">{t.drop}</span>
                <span className="hidden pointer-coarse:inline">{t.add}</span>
              </>
            )}
          </span>
          <span className="mt-0.5 text-[14px] text-ink/70">
            <span className="pointer-coarse:hidden">{t.choose}</span>
            <span className="hidden pointer-coarse:inline">{t.kinds}</span>
          </span>
        </button>
      )}
      <input
        ref={file}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {said && (
        <p role="alert" className="mt-3 rounded-xl bg-error/[0.06] px-4 py-3 text-[14px] leading-snug text-error-text">
          {said}
        </p>
      )}
      <p role="status" className="sr-only">
        {hub && t.github[hub]}
      </p>
      <ul className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-card bg-surface shadow-card">
        {(
          [
            ["linkedin", t.linkedin, t.linkedinHow, t.linkedinOpen, "https://www.linkedin.com/in/me/"],
            ["lattes", t.lattes, t.lattesHow, t.lattesOpen, "https://buscatextual.cnpq.br/buscatextual/busca.do"],
          ] as const
        ).map(([from, label, how, go, href], i) => (
          <li key={from} className="ob-tap" style={{ "--d": `${60 + 20 * i}ms` } as CSSProperties}>
            <button type="button" aria-expanded={open === from} aria-controls={`${panel}-${from}`} onClick={() => setOpen((o) => (o === from ? "" : from))} className={item}>
              <LinkSimple aria-hidden className="size-5 shrink-0 text-ink/65" />
              <span className="flex-1">{label}</span>
              <Plus aria-hidden className={`size-4 shrink-0 text-ink/50 transition-transform duration-200 motion-reduce:transition-none ${open === from ? "rotate-45" : ""}`} />
            </button>
            <Fold id={`${panel}-${from}`} open={open === from}>
              <ol className="grid gap-2 px-4 pb-3 pl-12 text-[14px] leading-snug text-ink/75">
                {how.map((s, n) => (
                  <li key={s} className="flex gap-2.5">
                    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-[12px] font-medium text-accent-text">{n + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <a href={href} target="_blank" rel="noreferrer noopener" className="mb-3 ml-12 inline-flex min-h-9 items-center gap-1.5 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline pointer-coarse:min-h-11">
                {go}
                <ArrowSquareOut aria-hidden className="size-4" />
              </a>
            </Fold>
          </li>
        ))}
        <li className="ob-tap" style={{ "--d": "100ms" } as CSSProperties}>
          <button type="button" onClick={onGitHub} className={item}>
            <HubState hub={hub} />
          </button>
        </li>
        <li className="ob-tap" style={{ "--d": "140ms" } as CSSProperties}>
          <button type="button" aria-expanded={open === "paste"} aria-controls={`${panel}-p`} onClick={() => setOpen((o) => (o === "paste" ? "" : "paste"))} className={item}>
            <NotePencil aria-hidden className="size-5 shrink-0 text-ink/65" />
            <span className="flex-1">{t.paste}</span>
            <Plus aria-hidden className={`size-4 shrink-0 text-ink/50 transition-transform duration-200 motion-reduce:transition-none ${open === "paste" ? "rotate-45" : ""}`} />
          </button>
          <Fold id={`${panel}-p`} open={open === "paste"}>
            <div className="px-4 pb-4">
              <Words value={words} onChange={onWords} label={t.paste} placeholder={t.pasteHint} focus={open === "paste"} tall />
            </div>
          </Fold>
        </li>
        {!doc && (
          <li className="ob-tap" style={{ "--d": "180ms" } as CSSProperties}>
            <button type="button" onClick={onNothing} className={item}>
              <FileText aria-hidden className="size-5 shrink-0 text-ink/65" />
              {t.nothing}
            </button>
          </li>
        )}
      </ul>
    </Frame>
  );
}

function Fold({ id, open, children }: { id: string; open: boolean; children: ReactNode }) {
  return (
    <div id={id} inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="overflow-hidden px-1 -mx-1 [&>*:first-child]:pt-1">{children}</div>
    </div>
  );
}

function When({ entry, value, onChange, onDone }: { entry: Experience; value?: Dates; onChange: (d: Dates | undefined) => void; onDone: (d: Dates) => void }) {
  const lang = useLang();
  const t = text[lang];
  const year = new Date().getFullYear();
  const once = entry.type === "project" || entry.type === "certification";
  const study = entry.type === "education";
  const [far, setFar] = useState(false);
  const [draft, setDraft] = useState<Dates | undefined>(value);
  const [startYear, startMonth] = (draft?.start ?? "").split("-");
  const [endYear, endMonth] = (draft?.end ?? "").split("-");
  const [ended, setEnded] = useState(!!value);
  const put = (d: Dates, done: boolean) => {
    setDraft(d);
    setEnded(done);
    onChange(done ? d : undefined);
  };
  const back = Array.from({ length: far ? 24 : 8 }, (_, i) => String(year - i));
  const until = startYear ? Array.from({ length: year + (study ? 6 : 0) - Number(startYear) + 1 }, (_, i) => String(Number(startYear) + i)).slice(study ? -9 : -12) : [];
  const months = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(Date.UTC(2020, i, 1)));
  const open = study ? t.notYet : t.now;
  const month = (which: string, y: string, m: string | undefined, put: (v: string) => void) => (
    <select aria-label={`${which}: ${t.month}`} value={m ?? ""} onChange={(e) => put(e.target.value ? `${y}-${e.target.value}` : y)} className="ob-tap mt-2.5 h-11 rounded-full bg-surface px-4 text-[14px] text-ink shadow-card">
      <option value="">{t.month}</option>
      {months.map((name, i) => (
        <option key={name} value={String(i + 1).padStart(2, "0")}>
          {name}
        </option>
      ))}
    </select>
  );
  const head = "mb-2 text-[14px] font-medium text-ink/75";
  if (once)
    return (
      <>
        <Taps label={t.from} options={back} picked={startYear ? [startYear] : []} onPick={(y) => onDone({ start: y, end: y })} />
        {!far && <More onClick={() => setFar(true)}>{t.earlier}</More>}
      </>
    );
  return (
    <div className="grid gap-6">
      <div>
        <p className={head}>{t.from}</p>
        <Taps
          label={t.from}
          options={back}
          picked={startYear ? [startYear] : []}
          onPick={(y) => {
            const keep = ended && (!draft?.end || draft.end.slice(0, 4) >= y);
            put({ start: y, end: keep ? draft!.end : null }, keep);
          }}
        />
        {!far && <More onClick={() => setFar(true)}>{t.earlier}</More>}
        {startYear && <div>{month(t.from, startYear, startMonth, (start) => put({ start, end: draft!.end }, ended))}</div>}
      </div>
      {startYear && (
        <div className="ob-tap">
          <p className={head}>{study ? t.finish : t.to}</p>
          <Taps
            label={study ? t.finish : t.to}
            options={[...(study ? [] : [open]), ...until.toReversed(), ...(study ? [open] : [])]}
            picked={ended ? [endYear || open] : []}
            onPick={(y) => put({ start: draft!.start, end: y === open ? null : y }, true)}
          />
          {ended && endYear && <div>{month(study ? t.finish : t.to, endYear, endMonth, (end) => put({ start: draft!.start, end }, true))}</div>}
        </div>
      )}
    </div>
  );
}

function More({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mt-1 min-h-9 px-1 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline pointer-coarse:min-h-11">
      {children}
    </button>
  );
}

// "raul" alone in the LinkedIn or GitHub field is a handle
const homes: Record<string, string> = { LinkedIn: "https://www.linkedin.com/in/", GitHub: "https://github.com/" };
const linkOf = (label: string, typed: string): Link => {
  const url = homes[label] && /^@?[\p{L}\d_-]+$/u.test(typed) ? homes[label] + typed.replace("@", "") : withScheme(typed);
  return { label: siteOf(url) ?? label, url };
};

function Links({ links, held, onDone, onBack, aside }: { links: Link[]; held: boolean; onDone: (links: Link[]) => void; onBack?: () => void; aside?: ReactNode }) {
  const t = text[useLang()];
  const id = useId();
  const [rows, setRows] = useState(() => {
    const left = [...links];
    const row = (label: string, was?: Link) => ({ label, was, typed: shown(was?.url ?? "") });
    const take = (is: (l: Link) => boolean) => {
      const i = left.findIndex(is);
      return i < 0 ? undefined : left.splice(i, 1)[0];
    };
    const known = ["LinkedIn", "GitHub"].map((site) => row(site, take((l) => siteOf(l.url) === site)));
    const own = take((l) => !siteOf(l.url));
    return [...known, row(own?.label ?? PORTFOLIO, own), ...left.map((l) => row(l.label, l))];
  });
  const [bad, setBad] = useState(-1);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const all = rows.map(({ label, was, typed }) => (was && typed === shown(was.url) ? was : typed.trim() ? linkOf(label, typed.trim()) : null));
    const wrong = all.findIndex((l) => l && !isWebUrl(l.url));
    setBad(wrong);
    if (wrong >= 0) return document.getElementById(`${id}-${wrong}`)?.focus();
    onDone(all.filter((l) => l !== null));
  };
  return (
    <Frame
      title={t.links}
      hint={held ? t.linksCv : t.linksHint}
      onBack={onBack}
      aside={aside}
      foot={
        <button type="submit" form={id} className={buttonClass({ size: "lg" })}>
          {held ? t.readCv : t.next}
        </button>
      }
    >
      <form id={id} onSubmit={submit} noValidate className="grid gap-5">
        {rows.map((r, i) => (
          <div key={i} className="ob-tap" style={{ "--d": `${i * 40}ms` } as CSSProperties}>
            <label htmlFor={`${id}-${i}`} className="text-[14px] font-medium">
              {r.label === PORTFOLIO ? t.portfolio : r.label}
            </label>
            <input
              id={`${id}-${i}`}
              type="url"
              inputMode="url"
              value={r.typed}
              maxLength={300}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={t.linkExample[r.label as "LinkedIn" | "GitHub"] ?? t.linkExample.other}
              aria-invalid={bad === i || undefined}
              aria-describedby={bad === i ? `${id}-bad` : undefined}
              onChange={(e) => {
                setBad(-1);
                setRows((was) => was.map((x, j) => (j === i ? { ...x, typed: e.target.value } : x)));
              }}
              className={input}
            />
            {bad === i && (
              <p id={`${id}-bad`} role="alert" className="mt-2 text-[14px] text-error-text">
                {t.badLink}
              </p>
            )}
          </div>
        ))}
      </form>
    </Frame>
  );
}

const inLang = (tag: string, lang: Lang) => new Intl.DisplayNames([lang], { type: "language" }).of(tag.split("-")[0].toLowerCase()) ?? tag;

export function Question({ q, saved, held, stage, onAnswer, onBack, aside }: { q: Q; saved: Answer; held: boolean; stage?: CareerStage; onAnswer: (a: Answer) => void; onBack?: () => void; aside?: ReactNode }) {
  const lang = useLang();
  const t = text[lang];
  const c = choices[lang];
  const [a, setA] = useState<Answer>(saved);
  const going = useRef(false);
  const put = (more: Partial<Answer>) => setA((was) => ({ ...was, ...more }));
  const send = (last: Answer) => {
    if (going.current) return;
    going.current = true;
    onAnswer({ ...last, words: last.words.trim() });
  };
  // a beat to see the tap land before the next question slides in
  const pickOne = (picks: string[], more: Partial<Answer> = {}) => {
    const last = { ...a, words: "", ...more, picks };
    setA(last);
    setTimeout(() => send(last), 260);
  };
  const toggle = (o: string) => setA((was) => ({ ...was, picks: was.picks.includes(o) ? was.picks.filter((x) => x !== o) : [...was.picks, o] }));
  const filled = a.picks.length > 0 || !!a.words.trim() || !!a.dates;
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    send(a);
  };
  const foot = (
    <button type="button" onClick={() => submit()} className={filled ? buttonClass({ size: "lg" }) : buttonClass({ variant: "secondary", size: "lg" })}>
      {filled ? t.next : t.skip}
    </button>
  );
  const frame = { onBack, foot, aside };

  if (q.kind === "links") return <Links links={saved.links ?? []} held={held} onDone={(links) => send({ ...a, links })} onBack={onBack} aside={aside} />;
  if (q.kind === "stage") {
    const all = stages(lang);
    return (
      <Frame {...frame} title={t.stage} hint={t.stageHint}>
        <Taps rows label={t.stage} options={all.map(([, n]) => n)} picked={a.picks} onPick={(o) => pickOne([o])} />
      </Frame>
    );
  }
  if (q.kind === "role") {
    const options = c.areas.map((x) => c.role(stage, x));
    return (
      <Frame {...frame} title={t.role} hint={t.roleHint}>
        <Taps label={t.role} options={options.map((o) => o[0].toUpperCase() + o.slice(1))} picked={a.picks} onPick={(o) => pickOne([o])} />
        <form onSubmit={submit}>
          <input aria-label={t.roleOther} placeholder={t.roleOther} value={a.words} maxLength={100} onChange={(e) => put({ words: e.target.value, picks: [] })} className={`${input} mt-4`} />
        </form>
      </Frame>
    );
  }
  if (q.kind === "language")
    return (
      <Frame title={t.language(inLang(q.from, lang))} aside={aside}>
        <Taps rows label={t.language(inLang(q.from, lang))} options={[t.translate(inLang(lang, lang)), t.keep(inLang(q.from, lang))]} picked={a.picks} onPick={(o) => pickOne([o])} />
      </Frame>
    );
  if (q.kind === "intro")
    return (
      <Frame {...frame} title={t.intro} hint={t.introHint}>
        <blockquote className="mb-5 border-l-2 border-ink/15 pl-4 text-[15px] leading-relaxed text-ink/70 [overflow-wrap:anywhere]">{q.was}</blockquote>
        <Taps rows label={t.intro} options={[t.introKeep, t.introDrop]} picked={a.picks} onPick={(o) => pickOne([o], { drop: o === t.introDrop })} />
      </Frame>
    );
  if (q.kind === "city")
    return (
      <Frame {...frame} title={t.city} hint={t.cityHint}>
        <form onSubmit={submit}>
          <input aria-label={t.city} placeholder={t.cityExample} value={a.words} maxLength={120} autoComplete="address-level2" onChange={(e) => put({ words: e.target.value })} className={input} />
        </form>
      </Frame>
    );
  if (q.kind === "missing") {
    const list: readonly Past[] = q.from === "cv" ? pasts : starts;
    return (
      <Frame {...frame} title={q.from === "cv" ? t.missing : t.nothingYet} hint={t.missingHint}>
        <Taps many label={q.from === "cv" ? t.missing : t.nothingYet} options={list.map((p) => pastName(lang, p))} picked={a.picks} onPick={toggle} />
      </Frame>
    );
  }
  if (q.kind === "tell") {
    const [, ask, example] = c.pasts[q.past];
    return (
      <Frame {...frame} title={ask} hint={t.tellHint}>
        <Words value={a.words} onChange={(words) => put({ words })} label={ask} placeholder={example} focus tall onEnter={() => a.words.trim() && submit()} />
      </Frame>
    );
  }
  const { entry, gap } = q.ask;
  const n = nameOf(entry);
  const type = entry.type === "project" ? "project" : "other";
  if (gap === "when")
    return (
      <Frame {...frame} title={(entry.type === "education" ? t.when.education : t.when[type])(n)}>
        <When entry={entry} value={a.dates} onChange={(dates) => put({ dates })} onDone={(dates) => pickOne([], { dates })} />
      </Frame>
    );
  if (gap === "what") {
    const label = t.what[type](n);
    return (
      <Frame {...frame} title={label} hint={t.whatHint}>
        <Taps many label={label} options={isTech(entry) ? c.tech : c.other} picked={a.picks} onPick={toggle} />
        <div className="mt-5">
          <Words value={a.words} onChange={(words) => put({ words })} label={t.whatMore} placeholder={t.whatMore} onEnter={() => submit()} />
        </div>
      </Frame>
    );
  }
  return (
    <Frame {...frame} title={t.number(n)} hint={t.numberHint}>
      <Taps label={t.number(n)} options={c.reach} picked={a.picks} onPick={(o) => pickOne([o])} />
      <div className="mt-5">
        <Words value={a.words} onChange={(words) => put({ words, picks: [] })} label={t.numberMore} placeholder={t.numberMore} onEnter={() => submit()} />
      </div>
    </Frame>
  );
}
