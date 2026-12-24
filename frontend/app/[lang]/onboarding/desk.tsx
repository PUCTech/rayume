"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { AssistantRuntimeProvider, ComposerPrimitive, WebSpeechDictationAdapter, useLocalRuntime, type ChatModelAdapter, type ThreadMessage } from "@assistant-ui/react";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { ArrowsOut, FileArrowUp, Paperclip, X } from "@/components/icons";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { TooltipProvider } from "@/components/ui/tooltip";
import { buttonClass } from "@/components/site";
import { ApiError, type ResumeContent } from "@/lib/api";
import { caps, deleteExperience, importCv, listExperiences, refineExperience, updateExperience, type Experience, type Kind } from "@/lib/experiences";
import { reducedMotion } from "@/lib/motion";
import { Mark } from "../logo";
import { LangSwitch } from "../lang-switch";
import { createResume, loadedMe, loadMaster, updateMe } from "../resumes/store";
import { dates } from "../resumes/tex";
import { typeset } from "../resumes/typeset";
import { templateOf, templates, type Fillable } from "../templates/data";
import { source } from "../templates/mine";
import { label } from "../templates/labels";
import { Pdf } from "../templates/pdf";
import { asks, withAnswers, type Ask, type Gap } from "./ask";
import { stages } from "../career";
import { CvFiles, MAX_CHARS } from "./cv";
import { explain, useSlow } from "./shell";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "./store";
import { firstPage } from "./thumb";
import { copy, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";

type Field = "profession" | "address" | "target_role";

const text = copy({
  en: {
    later: "Finish later",
    save: "Save my resume",
    saving: "Saving…",
    rayume: "Rayume",
    left: (n: number) => (n ? `${n} ${n === 1 ? "question" : "questions"} left` : "All set"),
    waiting: "Waiting for your CV",
    hello: "Hand Rayume your CV",
    lead: "Drop a PDF anywhere, paste it, or write a few lines about yourself. It comes back as a typeset resume, and then I ask about anything it left out.",
    choose: "Choose a PDF",
    write: "Write a few lines",
    hintCv: "Paste your CV, or a few lines: where you study, what you built, any job",
    hintAnswer: "Answer, or attach a file that says it",
    attach: "Attach a PDF or text file",
    notFile: "I read PDFs and text files only. Export it as a PDF, or paste the text.",
    phases: ["Reading your CV…", "Finding your jobs, projects and schools…", "Pulling out your skills…", "Setting it on the page…"],
    intro: (n: number, tpl: string) =>
      `Here's your resume, set in ${tpl}. Your CV left ${n === 1 ? "one thing" : `${n} things`} out; answer in your own words, attach a file that says it, or skip any.`,
    complete: (tpl: string) => `Here's your resume, set in ${tpl}. Your CV had everything I need. Try another look under the page, then save it.`,
    needCv: "I need something to start from: drop your CV, or tell me about a job, a project or your course.",
    stillEmpty: "I couldn't find any jobs, projects or schools in that. Tell me about one in a few lines: where, what you did, and when.",
    nothingNew: "Nothing new for the resume in that one.",
    found: (n: number) => `Found ${n === 1 ? "one entry" : `${n} entries`}. ${n === 1 ? "It's" : "They're"} on the page.`,
    profile: {
      profession: "What do you do, in a few words? It goes under your name.",
      address: "Which city are you in? Recruiters filter by it.",
      target_role: "What role are you going for? This one stays off your resume.",
    } as Record<Field, string>,
    set: {
      profession: "Added under your name.",
      address: "Added to your contact line.",
      target_role: "Got it. You can change it in Settings.",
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
      what: (k: Kind, n: string) =>
        k === "project" ? `What does ${n} do, and what part did you build? A README works too.` : `What did you do at ${n}? A line or two, the way you'd tell a friend.`,
      number: (_: Kind, n: string) => `Is there a number that shows how ${n} went? Users, time saved, a percentage. Skip it if there isn't one.`,
    } as Record<Gap, (k: Kind, n: string) => string>,
    said: { when: "When", what: "What I did", number: "Result" } as Record<Gap, string>,
    updated: (n: string, when: string | null) => `Updated ${n}${when ? `, ${when}` : ""}.`,
    updating: "Updating the page…",
    done: "That's everything. Pick a look under the page, then save it. Anything else you'd like on it, tell me or attach it.",
    writing: "Polishing the wording for your first resume. About ten seconds.",
    slow: "Taking longer than usual: the AI is busy right now, and I keep trying.",
    ready: "Saved. Opening your resumes.",
    emptySave: "There's nothing on the page to save yet. Tell me about a job, a project or your course first.",
    hidden: [
      "Your CV may be missing things you think don't count. What's something you made or fixed? A bot, a script, a spreadsheet, a class project. What did it do, and who used it?",
      "Who have you helped, paid or not? Tutoring, a family shop, a church, a friend's website. What did you do there?",
      "Have you helped run something? An event, a student club, a hackathon, a game server. What was your part?",
    ],
    hiddenSaid: ["Something I made", "Someone I helped", "Something I helped run"],
    none: "No problem.",
    added: (names: string) => `Added ${names}.`,
    skip: "Skip",
    stage: "Where are you right now? It stays off your resume and tells us who Rayume works for.",
    language: (from: string, to: string) => `Your CV is in ${from}. Keep the resume in ${from}, or write it in ${to}?`,
    keep: (from: string) => `Keep ${from}`,
    translate: (to: string) => `Write in ${to}`,
    kept: (from: string) => `It stays in ${from}.`,
    rewriting: (to: string) => `Writing it in ${to}…`,
    rewritten: (to: string) => `It's in ${to} now.`,
    letGo: "Let go: it goes to Rayume",
    blank: "Your resume appears here",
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
    waiting: "Esperando seu CV",
    hello: "Entregue seu CV ao Rayume",
    lead: "Solte um PDF em qualquer lugar, cole, ou escreva algumas linhas sobre você. Ele volta diagramado como currículo, e depois eu pergunto o que ficou de fora.",
    choose: "Escolher um PDF",
    write: "Escrever algumas linhas",
    hintCv: "Cole seu CV, ou algumas linhas: onde você estuda, o que construiu, algum emprego",
    hintAnswer: "Responda, ou anexe um arquivo que diga",
    attach: "Anexar um PDF ou arquivo de texto",
    notFile: "Eu leio só PDFs e arquivos de texto. Exporte como PDF, ou cole o texto.",
    phases: ["Lendo seu CV…", "Encontrando seus empregos, projetos e estudos…", "Separando suas habilidades…", "Colocando na página…"],
    intro: (n: number, tpl: string) =>
      `Aqui está seu currículo, no ${tpl}. Seu CV deixou ${n === 1 ? "uma coisa" : `${n} coisas`} de fora; responda do seu jeito, anexe um arquivo que diga, ou pule qualquer uma.`,
    complete: (tpl: string) => `Aqui está seu currículo, no ${tpl}. Seu CV já tinha tudo. Experimente outro visual embaixo da página e salve.`,
    needCv: "Preciso de algo para começar: solte seu CV, ou me conte sobre um emprego, um projeto ou seu curso.",
    stillEmpty: "Não encontrei empregos, projetos nem estudos nisso. Me conte sobre um em poucas linhas: onde, o que você fez, e quando.",
    nothingNew: "Nada novo para o currículo nesse.",
    found: (n: number) => `Encontrei ${n === 1 ? "um item" : `${n} itens`}. Já ${n === 1 ? "está" : "estão"} na página.`,
    profile: {
      profession: "O que você faz, em poucas palavras? Vai embaixo do seu nome.",
      address: "Em que cidade você está? Recrutadores filtram por ela.",
      target_role: "Que vaga você procura? Isso não entra no currículo.",
    },
    set: {
      profession: "Coloquei embaixo do seu nome.",
      address: "Coloquei na sua linha de contato.",
      target_role: "Anotado. Dá para mudar nas Configurações.",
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
        k === "project" ? `${n}: o que ele faz, e que parte você construiu? Um README também serve.` : `${n}: o que você fazia lá? Uma ou duas linhas, como contaria a um amigo.`,
      number: (_: Kind, n: string) => `${n}: tem algum número que mostre o resultado? Usuários, tempo economizado, uma porcentagem. Pule se não tiver.`,
    },
    said: { when: "Quando", what: "O que fiz", number: "Resultado" },
    updated: (n: string, when: string | null) => `Atualizei ${n}${when ? `, ${when}` : ""}.`,
    updating: "Atualizando a página…",
    done: "Era só isso. Escolha um visual embaixo da página e salve. Se quiser mais alguma coisa nele, me conte ou anexe.",
    writing: "Polindo o texto do seu primeiro currículo. Uns dez segundos.",
    slow: "Demorando mais que o normal: a IA está ocupada agora, e eu continuo tentando.",
    ready: "Salvo. Abrindo seus currículos.",
    emptySave: "Ainda não há nada na página para salvar. Me conte sobre um emprego, um projeto ou seu curso primeiro.",
    hidden: [
      "Seu CV pode estar sem coisas que você acha que não contam. O que você já fez ou consertou? Um bot, um script, uma planilha, um trabalho da faculdade. O que fazia, e quem usou?",
      "Quem você já ajudou, pago ou não? Monitoria, a loja da família, a igreja, o site de alguém. O que você fez lá?",
      "Você já ajudou a tocar alguma coisa? Um evento, uma atlética, um hackathon, um servidor de jogo. Qual foi a sua parte?",
    ],
    hiddenSaid: ["Algo que fiz", "Alguém que ajudei", "Algo que ajudei a tocar"],
    none: "Sem problema.",
    added: (names: string) => `Adicionei ${names}.`,
    skip: "Pular",
    stage: "Qual é o seu momento? Não entra no currículo; mostra para a gente para quem o Rayume funciona.",
    language: (from: string, to: string) => `Seu CV está em ${from}. Mantenho o currículo em ${from}, ou escrevo em ${to}?`,
    keep: (from: string) => `Manter em ${from}`,
    translate: (to: string) => `Escrever em ${to}`,
    kept: (from: string) => `Fica em ${from}.`,
    rewriting: (to: string) => `Escrevendo em ${to}…`,
    rewritten: (to: string) => `Pronto, está em ${to}.`,
    letGo: "Pode soltar: vai para o Rayume",
    blank: "Seu currículo aparece aqui",
    templates: "Modelos",
    setting: "Montando seu currículo",
    failed: "Não deu para montar este agora. Tente outro visual.",
    view: "Ver em tamanho real",
    pdf: (name: string) => `Seu currículo no ${name}`,
    close: "Fechar",
    myResume: "Meu currículo",
  },
});

// language: the CV's differs from the app's, so Rayume asks once which the resume is written in
// stage: where they are in their career, picked from four, which (like the role) stays off the resume
// hidden: what isn't on the CV at all, one place it hides at a time
type Q = { kind: "profile"; field: Field } | { kind: "hidden"; at: number } | { kind: "stage" } | { kind: "entry"; ask: Ask } | { kind: "language"; from: string };
// a template set with the resume as it was at rev: the PDF and a picture of its first page
type Made = { pdf: string; pic: string; rev: number };

const nameOf = (e: Experience) => e.data.organization || e.data.title;
const tplName = (file: string) => templateOf(file)?.name ?? file;
// the templates under the page: six, as many as a phone has room for, and the one picked in the gallery when
// it isn't among them
const six = templates.slice(0, 6);
const handOf = (file: string) => (six.some((x) => x.file === file) || !templateOf(file) ? six : [templateOf(file)!, ...six]);
const sleep = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const textOf = (m: ThreadMessage) => m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("");
// a language's name in the app's ("English", "inglês"), by its base: pt-BR and pt are both Portuguese
const base = (tag: string) => tag.split("-")[0].toLowerCase();
const nameIn = (tag: string, lang: Lang) => new Intl.DisplayNames([lang], { type: "language" }).of(base(tag)) ?? tag;
// "no", "não", "nothing really": nothing to read
const NO = /^(no|nope|nah|none|nothing|n[aã]o|nunca|nada|ningu[eé]m)\b[^\n]{0,20}$/i;
const entryQs = (list: Experience[]) => asks(list).map((ask): Q => ({ kind: "entry", ask }));

// What to ask, in order: what you do (it sits under your name, so the page changes at once), then what the CV left
// out of each entry (ask.ts), then what they never put on it, then the city, then what they're going for (users.career_stage, target_role).
function questions(p: ResumeContent["profile"], list: Experience[]): Q[] {
  const me = loadedMe();
  const profile = (f: Field): Q[] => ((f === "target_role" ? me?.[f] : p[f]) ? [] : [{ kind: "profile", field: f }]);
  // a thin CV is asked all three, a full one only the first
  const hidden = [0, 1, 2].slice(0, list.length < 5 ? 3 : 1).map((at): Q => ({ kind: "hidden", at }));
  return [...profile("profession"), ...entryQs(list), ...hidden, ...profile("address"), ...(me?.career_stage ? [] : [{ kind: "stage" } as Q]), ...profile("target_role")];
}
// what the CV left out: not the language, nor what they're going for, which no CV says
const gaps = (qs: Q[]) => qs.filter((q) => q.kind === "entry" || (q.kind === "profile" && q.field !== "target_role")).length;
function question(q: Q, lang: Lang) {
  const t = text[lang];
  if (q.kind === "profile") return t.profile[q.field];
  if (q.kind === "stage") return t.stage;
  if (q.kind === "hidden") return t.hidden[q.at];
  if (q.kind === "language") return t.language(nameIn(q.from, lang), nameIn(lang, lang));
  return t.ask[q.ask.gap](q.ask.entry.type, nameOf(q.ask.entry));
}

// what the chat's own pieces (its welcome and the buttons beside the composer) need from the desk
const DeskCtx = createContext<{ entries: number | null; asking: boolean; choices: string[]; language: boolean; reply: (words: string) => void; skip: () => void; write: () => void }>({
  entries: null,
  asking: false,
  choices: [],
  language: false,
  reply: () => {},
  skip: () => {},
  write: () => {},
});

// The one onboarding page. Rayume's chat (assistant-ui's Thread, the editor's chat kit) in the margin and the
// resume on the page beside it, from the first message to the save. The chat opens asking for a CV: a PDF or text
// file attached, dropped anywhere on the window or pasted (read on this device, cv.ts), or a few lines typed. It's
// read (POST /experiences/import) while the page scans it, and the resume, typeset for real, takes the page. Then
// Rayume asks for what the CV left out, one question at a time; each answer (typed, or a file that says it) lands
// on the page. The templates fan out under it, each the same resume set differently; picking one turns the page
// over. Save writes the first resume (POST /resumes) in the template on the page, and it drops into /resumes.
// Rayume is a model adapter whose run is respond(): what it says is ours, never a model's free text.
export function Desk({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [content, setContent] = useState<ResumeContent | null>(null);
  // the content's version: every change to it sets every template again
  const [rev, setRev] = useState(0);
  // how many entries the Master Resume has; null until known. None: the chat is asking for a CV
  const [entries, setEntries] = useState<number | null>(null);
  const [template, setTemplate] = useState(() => readOnboarding().template);
  const [hand] = useState(() => handOf(template));
  const [made, setMade] = useState<Record<string, Made>>({});
  const [failed, setFailed] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState({ at: 0, total: 0 });
  const [working, setWorking] = useState(false);
  // the CV's text while it's read, shown on the page under the scanning band
  const [reading, setReading] = useState("");
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [saving, setSaving] = useState<"" | "writing" | "done">("");
  const [id, setId] = useState("");
  const [full, setFull] = useState(false);
  // the answers to pick from, as buttons beside the composer: the language question's two, the stage's four
  const [choices, setChoices] = useState<string[]>([]);
  // cv and imported: the first CV's text and the entries it made, so "write it in Portuguese" can read it again
  const flow = useRef<{ queue: Q[]; at: number; said: string[]; cv: string; imported: string[]; filled: string[] }>({ queue: [], at: 0, said: [], cv: "", imported: [], filled: [] });
  const page = useRef<HTMLDivElement>(null);
  const slow = useSlow(saving === "writing");

  const reload = useCallback(async () => {
    const m = await loadMaster();
    setContent(m.content);
    setRev((r) => r + 1);
    return m.content;
  }, []);
  const asked = useCallback((at: number) => {
    flow.current.at = at;
    setProgress({ at, total: flow.current.queue.length });
    const q = flow.current.queue[at];
    setChoices(q?.kind === "language" ? [t.keep(nameIn(q.from, lang)), t.translate(nameIn(lang, lang))] : q?.kind === "stage" ? stages(lang).map(([, name]) => name) : []);
  }, [lang, t]);
  // a change landed: a note pins to the page for a moment (Rayume says it in the chat)
  const landed = (words: string) => setNote({ text: words, n: Date.now() });
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), 4200);
    return () => clearTimeout(id);
  }, [note]);

  // Rayume's turn: what was sent (typed, and the text of any files) changes the resume, then the next question.
  // Yields what Rayume says so far; the last one stays.
  async function* respond(words: string, files: string[]): AsyncGenerator<string> {
    const f = flow.current;
    const now = f.queue[f.at];
    const skip = !files.length && words.trim().toLowerCase() === t.skip.toLowerCase();
    const said = [skip ? "" : words.trim(), ...files].filter(Boolean).join("\n\n");
    setWorking(true);
    try {
      // material for the resume: the CV, more of it, or a file once the questions are done or about you
      if (!entries || !now || (files.length && now.kind !== "entry" && now.kind !== "hidden")) {
        if (!said) return yield entries ? (now ? question(now, lang) : t.done) : t.needCv;
        setReading(said);
        yield t.phases[0];
        const job = importCv(said.slice(0, MAX_CHARS));
        let out: Awaited<typeof job> | undefined;
        try {
          for (let i = 1; !(out = await Promise.race([job, sleep(2400).then(() => undefined)])); i++) if (i < t.phases.length) yield t.phases[i];
        } finally {
          setReading("");
        }
        const [c, list] = await Promise.all([reload(), listExperiences()]);
        setEntries(list.length);
        if (!out.experiences.length) return yield list.length ? [t.nothingNew, now ? question(now, lang) : ""].filter(Boolean).join("\n\n") : t.stillEmpty;
        const first = !entries;
        if (first) Object.assign(f, { cv: said.slice(0, MAX_CHARS), imported: out.experiences.map((e) => e.public_id), filled: out.profile });
        // an English CV in a Portuguese app: which language the resume is in is asked first, once
        const other = first && c.language && base(c.language) !== base(lang) ? [{ kind: "language", from: c.language } as Q] : [];
        f.queue = first ? [...other, ...questions(c.profile, list)] : [...f.queue, ...entryQs(out.experiences)];
        asked(first ? 0 : f.at);
        landed(t.found(out.experiences.length));
        const next = f.queue[f.at];
        const left = gaps(f.queue);
        const intro = first ? (left ? t.intro(left, tplName(template)) : t.complete(tplName(template))) : "";
        return yield [t.found(out.experiences.length), intro, next ? question(next, lang) : t.done].filter(Boolean).join("\n\n");
      }

      if (now.kind === "language") {
        const to = nameIn(lang, lang);
        if (said.trim().toLowerCase() !== t.translate(to).toLowerCase() && !said.toLowerCase().includes(to.toLowerCase())) {
          asked(f.at + 1);
          const next = f.queue[f.at];
          return yield [t.kept(nameIn(now.from, lang)), next ? question(next, lang) : t.done].join("\n\n");
        }
        // the same CV read again, written in the app's language: the new entries go in first, and the first read's
        // only go once they're saved, so a failure loses nothing. The fields that read filled are cleared so the new
        // read fills them in the new language.
        yield t.rewriting(to);
        setReading(f.cv);
        const before = await reload();
        const cleared = { ...(f.filled.includes("profession") ? { profession: null } : {}), ...(f.filled.includes("summary") ? { summary: null } : {}) };
        await updateMe({ ...cleared, resume_language: lang });
        let out: Awaited<ReturnType<typeof importCv>>;
        try {
          out = await importCv(f.cv, lang);
        } catch (e) {
          await updateMe({ profession: before.profile.profession ?? null, summary: before.profile.summary ?? null, resume_language: now.from });
          throw e;
        } finally {
          setReading("");
        }
        if (out.experiences.length) await Promise.all(f.imported.map(deleteExperience));
        const [c, list] = await Promise.all([reload(), listExperiences()]);
        setEntries(list.length);
        f.imported = out.experiences.map((e) => e.public_id);
        f.queue = questions(c.profile, list);
        asked(0);
        landed(t.rewritten(to));
        const next = f.queue[0];
        return yield [t.rewritten(to), next ? question(next, lang) : t.done].join("\n\n");
      }

      let changed = "";
      if (now.kind === "hidden" && NO.test(said)) changed = t.none;
      else if (now.kind === "hidden" && said) {
        yield t.updating;
        const out = await importCv(`${t.hiddenSaid[now.at]}: ${said}`.slice(0, MAX_CHARS), content?.language ?? undefined);
        if (out.experiences.length) {
          await reload();
          setEntries((entries ?? 0) + out.experiences.length);
          // what the answer left out of it is asked next, while it's fresh
          f.queue.splice(f.at + 1, 0, ...entryQs(out.experiences));
          changed = t.added(new Intl.ListFormat(lang).format(out.experiences.map((e) => nameOf(e))));
          landed(changed);
        } else changed = t.nothingNew;
      }
      if (now.kind === "profile" && said) {
        yield t.updating;
        await updateMe({ [now.field]: said.slice(0, now.field === "target_role" ? 100 : 120) });
        if (now.field !== "target_role") await reload();
        changed = t.set[now.field];
      }
      if (now.kind === "stage" && said) {
        const picked = stages(lang).find(([, name]) => name.toLowerCase() === said.toLowerCase());
        if (!picked) return yield question(now, lang);
        await updateMe({ career_stage: picked[0] });
      }
      if (now.kind === "entry") {
        if (said) f.said.push(`${t.said[now.ask.gap]}: ${said}`);
        const after = f.queue[f.at + 1];
        // an entry's answers go together, once its last question is answered or skipped
        if ((after?.kind !== "entry" || after.ask.entry.public_id !== now.ask.entry.public_id) && f.said.length) {
          const lines = f.said;
          const e = now.ask.entry;
          f.said = [];
          yield t.updating;
          await updateExperience(e.public_id, { raw_text: withAnswers(e, lines, caps.raw) });
          const out = await refineExperience(e.public_id);
          await reload();
          changed = t.updated(nameOf(out), out.data.start ? dates(out.data.start, out.data.end, lang) : null);
        }
      }
      if (changed && now.kind !== "hidden" && !(now.kind === "profile" && now.field === "target_role")) landed(changed);
      asked(f.at + 1);
      const next = f.queue[f.at];
      yield [changed, next ? question(next, lang) : t.done].filter(Boolean).join("\n\n");
    } catch (e) {
      const m = explain(e);
      yield [m === "empty" ? t.stillEmpty : m, entries && now ? question(now, lang) : ""].filter(Boolean).join("\n\n");
    } finally {
      setWorking(false);
    }
  }

  // assistant-ui's local runtime, made once; the run and the file errors call the latest render's functions
  const latest = useRef(respond);
  const [adapters] = useState(() => {
    const model: ChatModelAdapter = {
      async *run({ messages, abortSignal }) {
        const last = messages.at(-1);
        if (last?.role !== "user") return;
        const files = (last.attachments ?? []).flatMap((a) => a.content?.flatMap((p) => (p.type === "text" ? [p.text] : [])) ?? []);
        for await (const said of latest.current(textOf(last), files)) {
          if (abortSignal.aborted) return;
          yield { content: [{ type: "text", text: said }] };
        }
      },
    };
    return { model, attachments: new CvFiles(), dictation: WebSpeechDictationAdapter.isSupported() ? new WebSpeechDictationAdapter({ language: lang }) : undefined };
  });
  const runtime = useLocalRuntime(adapters.model, { adapters: { attachments: adapters.attachments, dictation: adapters.dictation } });
  // Rayume says something outside a turn (the opening, a file that can't be read, saving)
  const say = useCallback(
    (words: string) => {
      if (!runtime.thread.getState().isRunning) runtime.thread.append({ role: "assistant", content: [{ type: "text", text: words }] });
    },
    [runtime],
  );
  useEffect(() => {
    latest.current = respond;
  });
  // a file that couldn't be read: its chip says so, and Rayume says why
  useEffect(() => runtime.thread.composer.unstable_on("attachmentAddError", (e) => say(e.reason === "adapter-error" ? e.message : t.notFile)), [runtime, say, t]);

  // What's there already: someone with entries (a reload, a second visit) opens on their resume with the questions
  // still open; nobody else has any, and the chat asks for a CV
  useEffect(() => {
    let gone = false;
    Promise.all([loadMaster(), listExperiences()]).then(
      ([m, list]) => {
        if (gone) return;
        setContent(m.content);
        setRev((r) => r + 1);
        setEntries(list.length);
        if (!list.length) return;
        const q = questions(m.content.profile, list);
        flow.current = { queue: q, at: 0, said: [], cv: "", imported: [], filled: [] };
        const name = tplName(readOnboarding().template);
        asked(0);
        say([gaps(q) ? t.intro(gaps(q), name) : t.complete(name), q.length ? question(q[0], lang) : ""].filter(Boolean).join("\n\n"));
      },
      (e) => {
        if (gone) return;
        setEntries(0);
        say(explain(e));
      },
    );
    return () => {
      gone = true;
    };
  }, [lang, t, say, asked]);

  // A file dragged anywhere over the window goes to the chat: the page straightens up for it, and a drop anywhere
  // attaches it (the composer takes its own drops). One copied in Finder or Explorer and pasted outside the composer
  // (which takes its own pastes) lands the same way.
  useEffect(() => {
    let depth = 0;
    const take = (f: File | undefined) => f && runtime.thread.composer.addAttachment(f).catch(() => {});
    const enter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      depth++;
      setOver(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    };
    const dragover = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      depth = 0;
      setOver(false);
      if (e.defaultPrevented && (e.target as Element | null)?.closest?.("[data-slot=aui_composer-shell]")) return;
      e.preventDefault();
      take(e.dataTransfer?.files[0]);
    };
    const paste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files[0];
      if (!f || (e.target as Element | null)?.closest?.(".aui-composer-input")) return;
      e.preventDefault();
      take(f);
    };
    addEventListener("dragenter", enter);
    addEventListener("dragleave", leave);
    addEventListener("dragover", dragover);
    addEventListener("drop", drop);
    addEventListener("paste", paste);
    return () => {
      removeEventListener("dragenter", enter);
      removeEventListener("dragleave", leave);
      removeEventListener("dragover", dragover);
      removeEventListener("drop", drop);
      removeEventListener("paste", paste);
    };
  }, [runtime]);

  // Every template set with the resume, the one on the page first, one at a time (the live preview allows a few a
  // second; a 429 waits a second and tries again). A template already set at this rev is skipped, so switching
  // templates or a new answer only sets what's out of date. Two answers in a row can set one twice; the newer stays.
  const kept = useRef(made);
  useEffect(() => {
    kept.current = made;
  }, [made]);
  useEffect(() => {
    if (!content || !entries) return;
    let gone = false;
    (async () => {
      const order = [template, ...hand.map((x) => x.file).filter((f) => f !== template)];
      for (const file of order) {
        if (gone) return;
        if ((kept.current[file]?.rev ?? 0) >= rev) continue;
        for (let tries = 0; tries < 3 && !gone; tries++) {
          try {
            const pdf = await typeset(content, file, tex[file] ?? (await source(file)));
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
  }, [content, rev, template, hand, tex, entries]);

  const pick = (file: string) => {
    setTemplate(file);
    saveOnboarding({ template: file });
  };

  // Save: the AI writes the first resume from the Master Resume, in the template on the page
  const save = async () => {
    setSaving("writing");
    say(t.writing);
    saveOnboarding({ template });
    try {
      const r = await createResume({ title: t.myResume, template });
      saveOnboarding({ resume: r.public_id });
      await markOnboarded();
      setId(r.public_id);
      setSaving("done");
      say(t.ready);
    } catch (e) {
      setSaving("");
      const m = explain(e);
      say(m === "empty" ? t.emptySave : m);
    }
  };
  useEffect(() => {
    if (slow) say(t.slow);
  }, [slow, say, t]);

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

  const shown = entries ? made[template] : undefined;
  const stale = !!shown && shown.rev < rev;
  const broke = !shown && failed[template] === rev;
  const left = Math.max(0, progress.total - progress.at);
  const busy = working || stale;
  const ctx = {
    entries,
    asking: !!entries && progress.at < progress.total && !working && !saving,
    choices: working || saving ? [] : choices,
    language: choices.length === 2,
    reply: (words: string) => runtime.thread.append({ role: "user", content: [{ type: "text", text: words }] }),
    skip: () => runtime.thread.append({ role: "user", content: [{ type: "text", text: t.skip }] }),
    write: () => document.querySelector<HTMLTextAreaElement>(".aui-composer-input")?.focus(),
  };
  const lines = reading
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 22);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <TooltipProvider>
        <DeskCtx value={ctx}>
          <div className="flex h-dvh flex-col overflow-hidden">
            <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-ink/10 px-4 sm:px-6">
              <span className="flex items-center gap-2">
                <Mark className="h-6 w-auto text-ink" />
                <span className={`${GeistSerifRegular.className} text-[21px] leading-none max-sm:hidden`}>Rayume</span>
              </span>
              <div className="flex items-center gap-1 sm:gap-2">
                <LangSwitch className="text-[13px] text-ink/70 max-md:hidden" />
                <Link href="/resumes" className="grid h-11 place-items-center rounded-full px-3 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink">
                  {t.later}
                </Link>
                {!!entries && (
                  <button type="button" onClick={save} disabled={!content || !!saving || working} className={`${buttonClass({ size: "lg" })} animate-in fade-in duration-500`}>
                    {saving ? t.saving : t.save}
                  </button>
                )}
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              {/* Rayume: the left margin on a desktop, a sheet under the page on a phone (the whole screen until a CV is in) */}
              <aside
                aria-label={t.rayume}
                className={`order-last flex min-h-0 flex-col bg-paper lg:order-first lg:w-[26rem] lg:shrink-0 lg:border-r lg:border-ink/10 xl:w-[28rem] ${entries ? "max-lg:h-[46dvh] max-lg:shrink-0 max-lg:rounded-t-3xl max-lg:shadow-[0_-12px_32px_-18px_rgb(22_27_34/0.35)]" : "max-lg:flex-1"}`}
              >
                <div className="flex shrink-0 items-center gap-3 px-5 pt-4 pb-2 lg:px-6 lg:pt-5">
                  <Progress done={entries ? (progress.total ? progress.at / progress.total : 1) : 0} />
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium leading-tight">{t.rayume}</p>
                    <p className="text-[13px] text-ink/70">{busy ? t.updating : entries ? t.left(left) : t.waiting}</p>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <Thread autoFocus={false} components={{ plain: true, Welcome: Hello, ComposerExtra: Extra, placeholder: entries ? t.hintAnswer : t.hintCv }} />
                </div>
              </aside>

              <section
                aria-label={t.setting}
                className={`relative flex min-h-0 flex-1 flex-col bg-mist/60 ${entries ? "" : "max-lg:hidden"}`}
                onPointerMove={lean}
                onPointerLeave={rest}
              >
                {/* the page, as large as the room allows: width from the box's height through the sheet's proportions */}
                <div className="relative min-h-0 flex-1 [container-type:size]">
                  <div className="absolute inset-0 grid place-items-center p-4 lg:p-8">
                    <div
                      ref={page}
                      data-theme="light"
                      className={`ob-page relative aspect-[8.5/11] w-[min(100cqw_-_2rem,(100cqh_-_2rem)*0.7727)] transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:w-[min(100cqw_-_4rem,(100cqh_-_4rem)*0.7727)] ${!entries && !over && !reading ? "lg:rotate-[-1.5deg]" : ""} ${over ? "scale-[1.02]" : ""}`}
                      style={saving === "done" && id ? ({ viewTransitionName: `resume-${id}`, viewTransitionClass: "resume" } as CSSProperties) : undefined}
                    >
                      {/* keyed by the template: picking another turns the page over to it */}
                      <div
                        key={template}
                        className={`ob-turn absolute inset-0 overflow-hidden rounded-[3px] bg-white transition-shadow duration-300 ${over ? "shadow-[0_0_0_2px_var(--color-accent-deep),0_30px_60px_-24px_rgb(22_27_34/0.4)]" : "shadow-float"}`}
                      >
                        {reading ? (
                          // the CV's own lines, while it's read
                          <div
                            aria-hidden
                            className="absolute inset-0 px-[9%] pt-[9%] font-serif text-[9px] leading-[1.6] text-ink/70 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]"
                          >
                            {lines.map((l, i) => (
                              <p
                                key={i}
                                className={`ob-dim truncate ${i === 0 ? "mb-1 text-center text-[15px] font-semibold text-ink" : ""}`}
                                style={{ "--d": `${i * 0.06}s` } as CSSProperties}
                              >
                                {l}
                              </p>
                            ))}
                          </div>
                        ) : shown ? (
                          <button type="button" onClick={() => setFull(true)} aria-label={t.view} className="group absolute inset-0 cursor-zoom-in">
                            {/* keyed by the picture: a new version inks in behind a band sweeping across */}
                            <span key={shown.pic} className="absolute inset-0">
                              {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL drawn here, nothing for next/image to optimise */}
                              <img src={shown.pic} alt={t.pdf(tplName(template))} className="ob-fresh absolute inset-0 size-full object-cover object-top" />
                              {shown.rev > 1 && (
                                <span aria-hidden className="ob-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-accent/[0.12] to-transparent" />
                              )}
                            </span>
                            <span
                              aria-hidden
                              className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-ink/70 opacity-0 shadow-card backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100"
                            >
                              <ArrowsOut className="size-4" />
                            </span>
                          </button>
                        ) : entries === 0 ? (
                          <Waiting over={over} words={over ? t.letGo : t.blank} />
                        ) : (
                          <Blank broke={broke} label={broke ? t.failed : t.setting} />
                        )}
                        {(stale || reading || saving === "writing") && (
                          <span
                            aria-hidden
                            className="ob-scan pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-accent/[0.08] to-transparent"
                          >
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

                {!!entries && <Fan hand={hand} template={template} made={made} pick={pick} disabled={!!saving} />}
              </section>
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
        </DeskCtx>
      </TooltipProvider>
    </AssistantRuntimeProvider>
  );
}

// The chat before a CV is in (assistant-ui's welcome slot): what to do, and the two ways to start
function Hello() {
  const t = text[useLang()];
  const { entries, write } = use(DeskCtx);
  if (entries !== 0) return null;
  return (
    <div className="mb-6 flex flex-col gap-3 px-2">
      <h1 className="max-w-[14ch] font-heading text-[32px] leading-[1.04] tracking-[-0.02em] text-balance animate-in fade-in slide-in-from-bottom-1 duration-500 fill-mode-both sm:text-[38px]">
        {t.hello}
      </h1>
      <p className="max-w-[44ch] text-[15px] leading-relaxed text-ink/70 animate-in fade-in slide-in-from-bottom-1 duration-500 fill-mode-both [animation-delay:80ms]">{t.lead}</p>
      <div className="mt-2 flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-1 duration-500 fill-mode-both [animation-delay:160ms]">
        <ComposerPrimitive.AddAttachment render={<button type="button" className={buttonClass({ className: "gap-2" })} />}>
          <FileArrowUp aria-hidden className="size-4.5" />
          {t.choose}
        </ComposerPrimitive.AddAttachment>
        <button type="button" onClick={write} className={buttonClass({ variant: "secondary" })}>
          {t.write}
        </button>
      </div>
    </div>
  );
}

// beside the composer's send button: attach a file, and skip the question being asked
function Extra() {
  const t = text[useLang()];
  const { asking, choices, language, reply, skip } = use(DeskCtx);
  return (
    <>
      <ComposerPrimitive.AddAttachment
        render={
          <button
            type="button"
            aria-label={t.attach}
            title={t.attach}
            className="grid size-9 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink active:scale-95 pointer-coarse:size-11"
          />
        }
      >
        <Paperclip aria-hidden className="size-4.5" />
      </ComposerPrimitive.AddAttachment>
      {asking &&
        choices.map((c) => (
          <button key={c} type="button" onClick={() => reply(c)} className="h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-ink/75 shadow-card transition animate-in fade-in hover:bg-ink/[0.04] hover:text-ink active:scale-[0.98] motion-reduce:animate-none pointer-coarse:h-11">
            {c}
          </button>
        ))}
      {asking && !language && (
        <button type="button" onClick={skip} className="h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-ink/75 shadow-card transition animate-in fade-in hover:bg-ink/[0.04] hover:text-ink active:scale-[0.98] motion-reduce:animate-none pointer-coarse:h-11">
          {t.skip}
        </button>
      )}
    </>
  );
}

// the page before a CV is in: faint rules, waiting to be written; a click opens the file picker, and a file dragged
// over the window lights it up
function Waiting({ over, words }: { over: boolean; words: string }) {
  return (
    <ComposerPrimitive.AddAttachment render={<button type="button" className="group absolute inset-0 flex cursor-pointer flex-col justify-start px-[9%] pt-[9%] text-left" />}>
      <span aria-hidden className="grid gap-[3%] opacity-60">
        {[38, 56, 0, 100, 92, 84, 0, 100, 76, 88, 0, 64, 90].map((w, i) =>
          w ? <span key={i} className={`block h-1.5 rounded-full bg-ink/10 lg:h-2 ${i < 2 ? "mx-auto" : ""}`} style={{ width: `${w}%` }} /> : <span key={i} className="h-1" />,
        )}
      </span>
      <span className="absolute inset-x-0 top-[46%] flex flex-col items-center gap-2.5 text-center text-[14px] text-ink/65">
        <span
          aria-hidden
          className={`grid size-12 place-items-center rounded-full transition duration-300 ${over ? "-translate-y-1 bg-accent-deep text-white" : "bg-tint text-accent-text group-hover:-translate-y-0.5"}`}
        >
          <FileArrowUp className="size-6" />
        </span>
        {words}
      </span>
    </ComposerPrimitive.AddAttachment>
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
function Fan({ hand, template, made, pick, disabled }: { hand: Fillable[]; template: string; made: Record<string, Made>; pick: (file: string) => void; disabled: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const mid = (hand.length - 1) / 2;
  const at = hand.findIndex((x) => x.file === template);
  const tpl = hand[at] ?? hand[0];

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
          const i = (at + by + hand.length) % hand.length;
          pick(hand[i].file);
          (e.currentTarget.children[i] as HTMLElement).focus();
        }}
        className="flex justify-center"
      >
        {hand.map((x, i) => {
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
