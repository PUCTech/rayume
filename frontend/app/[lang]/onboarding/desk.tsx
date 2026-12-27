"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Check, CircleNotch } from "@/components/icons";
import { buttonClass } from "@/components/site";
import type { ResumeContent } from "@/lib/api";
import type { Link as Address } from "@/lib/auth";
import { caps, deleteExperience, importCv, listExperiences, refineExperience, updateExperience, type Experience, type GitHubRead } from "@/lib/experiences";
import { copy, type Lang } from "@/lib/i18n";
import { reducedMotion } from "@/lib/motion";
import { stages } from "../career";
import { useLang } from "../lang";
import { LangSwitch } from "../lang-switch";
import { Mark } from "../logo";
import { master } from "../resumes/data";
import { loadedMe, loadMaster, updateMe } from "../resumes/store";
import { GitHubImport } from "../settings/experience/github";
import { repoOf, sameProject } from "../settings/experience/same";
import { templateOf, templates } from "../templates/data";
import { source } from "../templates/mine";
import { asks, split, withAnswers } from "./ask";
import { linksIn, sameLink, shown as address, siteOf } from "../settings/profile/links";
import { MAX_CHARS } from "./cv";
import { fitted } from "./fit";
import { Fan, FullSize, Mini, Paper, tplName, type Made } from "./paper";
import { choices, keyOf, nameOf, pastName, starts, type Past, type Q } from "./questions";
import { explain } from "./shell";
import { Frame, HubState, noAnswer, Question, Start, type Answer, type Dates, type Doc, type Hub } from "./steps";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "./store";

const text = copy({
  en: {
    later: "Finish later",
    save: "Save my resume",
    progress: "Your progress",
    steps: ["Account", "Your CV", "Questions", "Your look"],
    left: (n: number) => (n === 1 ? "Last one" : `${n} left`),
    phases: ["Reading your CV", "Finding your jobs, projects and schools", "Pulling out your skills", "Setting it on the page"],
    readingHint: "It takes a few seconds.",
    readingAfter: "It starts as soon as your GitHub is read, which takes up to a minute.",
    rewriting: (to: string) => `Writing it in ${to}`,
    found: (n: number) => (n === 1 ? "Found one thing, and it's already a resume" : `Found ${n} things, and it's already a resume`),
    more: (n: number) => (n === 1 ? "and 1 more" : `and ${n} more`),
    foundHint: (n: number) => (n === 1 ? "One quick question makes it stronger. You can skip it." : `${n} quick questions make it stronger. Most are a tap, and you can skip any.`),
    foundFull: "Nothing is missing. Pick how it looks, then save it.",
    answer: (n: number) => (n === 1 ? "Answer 1 question" : `Answer ${n} questions`),
    look: "Pick a look",
    finish: "Pick how it looks",
    finishHint: (name: string) => `It's in ${name} now. You can change it any time.`,
    updating: "Adding your last answers",
    extra: (n: number) => (n === 1 ? "Answer 1 more" : `Answer ${n} more`),
    writing: "Saving your resume",
    projects: "Add my GitHub projects",
    ready: "Saved. Opening your resumes.",
    stillEmpty: "I couldn't find any jobs, projects or schools in that. Tell me about one in a few lines: where, what you did, and when.",
    onPage: (n: string) => `${n} is on the page.`,
    updated: (n: string) => `Updated ${n}.`,
    trouble: "One answer didn't go in.",
    retry: "Try again",
    drop: "Leave it out",
    said: { when: "When", what: "What I did", number: "Who used it" },
    present: "now",
  },
  "pt-BR": {
    later: "Terminar depois",
    save: "Salvar meu currículo",
    progress: "Seu progresso",
    steps: ["Conta", "Seu CV", "Perguntas", "Visual"],
    left: (n: number) => (n === 1 ? "Última" : `Faltam ${n}`),
    phases: ["Lendo seu CV", "Encontrando seus empregos, projetos e estudos", "Separando suas habilidades", "Colocando na página"],
    readingHint: "Leva alguns segundos.",
    readingAfter: "Começa assim que seu GitHub for lido, o que leva até um minuto.",
    rewriting: (to: string) => `Escrevendo em ${to}`,
    found: (n: number) => (n === 1 ? "Encontrei uma coisa, e já virou currículo" : `Encontrei ${n} coisas, e já virou currículo`),
    more: (n: number) => `e mais ${n}`,
    foundHint: (n: number) => (n === 1 ? "Uma pergunta rápida deixa ele mais forte. Dá para pular." : `${n} perguntas rápidas deixam ele mais forte. A maioria é só um toque, e dá para pular qualquer uma.`),
    foundFull: "Não falta nada. Escolha o visual e salve.",
    answer: (n: number) => (n === 1 ? "Responder 1 pergunta" : `Responder ${n} perguntas`),
    look: "Escolher o visual",
    finish: "Escolha o visual",
    finishHint: (name: string) => `Agora está no ${name}. Dá para mudar quando quiser.`,
    updating: "Colocando suas últimas respostas",
    extra: (n: number) => (n === 1 ? "Responder mais 1" : `Responder mais ${n}`),
    writing: "Salvando seu currículo",
    projects: "Adicionar meus projetos do GitHub",
    ready: "Salvo. Abrindo seus currículos.",
    stillEmpty: "Não encontrei empregos, projetos nem estudos nisso. Me conte sobre um em poucas linhas: onde, o que você fez, e quando.",
    onPage: (n: string) => `${n} já está na página.`,
    updated: (n: string) => `Atualizei ${n}.`,
    trouble: "Uma resposta não entrou.",
    retry: "Tentar de novo",
    drop: "Deixar de fora",
    said: { when: "Quando", what: "O que fiz", number: "Quem usou" },
    present: "hoje",
  },
});

type View = "start" | "ask" | "reading" | "found" | "finish";
type Part = "before" | "language" | "questions";
type Flow = { view: View; part: Part; queue: Q[]; at: number; way: 1 | -1 };

const six = templates.slice(0, 6);
const handOf = (file: string) => (six.some((x) => x.file === file) || !templateOf(file) ? six : [templateOf(file)!, ...six]);
// one page for anyone who isn't experienced, as the API has it (one_page.py)
const onePage = () => loadedMe()?.career_stage !== "experienced";
const base = (tag: string) => tag.split("-")[0].toLowerCase();
const nameIn = (tag: string, lang: Lang) => new Intl.DisplayNames([lang], { type: "language" }).of(base(tag)) ?? tag;
const entryQ = (ask: ReturnType<typeof asks>[number]): Q => ({ kind: "entry", ask });

export function Desk({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const lang = useLang();
  const t = text[lang];
  const [content, setContent] = useState<ResumeContent | null>(null);
  const [rev, setRev] = useState(0);
  const [list, setList] = useState<Experience[] | null>(null);
  const [template, setTemplate] = useState(() => readOnboarding().template);
  const [hand] = useState(() => handOf(template));
  const [made, setMade] = useState<Record<string, Made>>({});
  const [failed, setFailed] = useState<Record<string, number>>({});
  const [flow, setFlow] = useState<Flow>({ view: "start", part: "before", queue: [], at: 0, way: 1 });
  const [rest, setRest] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [reading, setReading] = useState("");
  // what they hand over on the first card stays there, so going back or trying again never means doing it again
  const [doc, setDoc] = useState<Doc | null>(null);
  const [words, setWords] = useState("");
  const [hubState, setHubState] = useState<Hub>("");
  const [hubName, setHubName] = useState("");
  const [phase, setPhase] = useState(0);
  const [rewriting, setRewriting] = useState(false);
  const [problem, setProblem] = useState("");
  const [trouble, setTrouble] = useState<{ why: string; again: () => void } | null>(null);
  const [pending, setPending] = useState(0);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [saving, setSaving] = useState<"" | "writing" | "done">("");
  const [full, setFull] = useState(false);
  const [github, setGithub] = useState(false);
  // a CV handed over waits for their links: nothing is read until they continue
  const [held, setHeld] = useState("");
  const [began, setBegan] = useState(false);
  const now = useRef(flow);
  const jobs = useRef(Promise.resolve());
  // what each entry was before any answer, and what's been said about it: a changed answer replaces, never piles up
  const about = useRef(new Map<string, { was: Experience; cur: Experience; said: Partial<Record<"when" | "what" | "number", string>>; dates?: Dates }>());
  const told = useRef(new Map<Past, string[]>());
  const first = useRef<{ cv: string; made: string[]; filled: string[]; from: string | null }>({ cv: "", made: [], filled: [], from: null });
  const entries = list?.length ?? 0;

  const go = useCallback((to: Partial<Flow>) => {
    now.current = { ...now.current, way: 1, ...to };
    setFlow(now.current);
  }, []);
  const reload = useCallback(async () => {
    const [m, all] = await Promise.all([loadMaster(), listExperiences()]);
    setContent(m.content);
    setList(all);
    setRev((r) => r + 1);
    return { content: m.content, all };
  }, []);
  const landed = (words: string) => setNote({ text: words, n: Date.now() });
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 4200);
    return () => clearTimeout(timer);
  }, [note]);

  const work = (job: () => Promise<void>) => {
    setPending((n) => n + 1);
    jobs.current = jobs.current.then(async () => {
      try {
        await job();
      } catch (e) {
        const why = explain(e);
        setTrouble({ why: why === "empty" ? t.stillEmpty : why, again: () => (setTrouble(null), work(job)) });
      } finally {
        setPending((n) => n - 1);
      }
    });
  };

  const showFound = useCallback(
    (c: ResumeContent, all: Experience[]) => {
      const { first: few, rest: others } = split(asks(all));
      setRest(others.map(entryQ));
      const intro: Q[] = c.profile.summary ? [{ kind: "intro", was: c.profile.summary }] : [];
      const queue: Q[] = [...intro, ...few.map(entryQ), ...(c.profile.address ? [] : [{ kind: "city" } as Q]), { kind: "missing", from: "cv" }];
      go({ view: "found", part: "questions", queue, at: 0 });
    },
    [go],
  );
  const afterReading = async () => {
    const m = await loadMaster();
    const all = await listExperiences();
    const from = first.current.from;
    first.current.from = null;
    if (from) return go({ view: "ask", part: "language", queue: [{ kind: "language", from }], at: 0 });
    showFound(m.content, all);
  };
  const importing = useRef(false);
  // the API runs one AI call a person at a time: whatever comes after waits for it instead of being refused
  const onRead = (read: Promise<GitHubRead>) => {
    setHubState("reading");
    const done = read.then(
      (got) => setHubState(got.proposals.length ? "ready" : "none"),
      () => setHubState("failed"),
    );
    jobs.current = jobs.current.then(() => done);
  };

  const aboutYou = (): Q[] => {
    const me = loadedMe();
    return [...(me?.career_stage ? [] : [{ kind: "stage" } as Q]), ...(me?.target_role ? [] : [{ kind: "role" } as Q])];
  };
  // the links first, with the ones their CV or GitHub already gave
  const askLinks = (cv: string, given: Address[]) => {
    const mine = loadedMe()?.links ?? [];
    const links = [...mine, ...given.filter((l) => !mine.some((m) => sameLink(m.url, l.url)))].slice(0, 10);
    setAnswers((all) => ({ ...all, links: { ...noAnswer, links } }));
    setHeld(cv);
    setBegan(false);
    setProblem("");
    go({ view: "ask", part: "before", queue: [{ kind: "links" }, ...aboutYou()], at: 0 });
  };

  const next = () => {
    const said = words.trim();
    const cv = [doc?.text.slice(0, Math.max(0, MAX_CHARS - said.length - 2)), said].filter(Boolean).join("\n\n").slice(0, MAX_CHARS);
    const given = linksIn(cv);
    askLinks(cv, hubName && !given.some((l) => siteOf(l.url) === "GitHub") ? [...given, { label: "GitHub", url: `https://github.com/${hubName}` }] : given);
  };

  const readCv = async (words: string, into?: Lang) => {
    const cv = words.slice(0, MAX_CHARS);
    importing.current = true;
    setProblem("");
    setReading(cv);
    setPhase(0);
    setBegan(true);
    if (into) go({ view: "reading", part: "before", queue: [], at: 0 });
    await jobs.current; // their links are in first: the CV's fill only an empty list
    const ticking = setInterval(() => setPhase((p) => Math.min(p + 1, t.phases.length - 1)), 2600);
    try {
      const out = await importCv(cv, into);
      // a project they already took from GitHub is on the page
      const twice = out.experiences.filter((e) => list?.some((x) => repoOf(x) && sameProject(x, e)));
      await Promise.all(twice.map((e) => deleteExperience(e.public_id)));
      if (into && out.experiences.length) await Promise.all(first.current.made.map(deleteExperience));
      const { content: c, all } = await reload();
      if (!all.length) {
        setProblem(t.stillEmpty);
        return go({ view: "start", queue: [], at: 0 });
      }
      const from = !into && c.language && base(c.language) !== base(lang) ? c.language : null;
      first.current = { cv, made: out.experiences.filter((e) => !twice.includes(e)).map((e) => e.public_id), filled: out.profile, from };
      importing.current = false;
      if (now.current.view === "reading") await afterReading();
    } catch (e) {
      const why = explain(e);
      if (into) throw e;
      setProblem(why === "empty" ? t.stillEmpty : why);
      go({ view: "start", queue: [], at: 0 });
    } finally {
      clearInterval(ticking);
      importing.current = false;
      setReading("");
    }
  };

  const translate = async (from: string) => {
    const { profile } = (await loadMaster()).content;
    const lines = loadedMe()?.preferences.skill_groups ?? [];
    const { filled, cv } = first.current;
    setRewriting(true);
    try {
      await updateMe({ ...(filled.includes("profession") ? { profession: null } : {}), ...(filled.includes("summary") ? { summary: null } : {}), resume_language: lang, preferences: { skill_groups: [] } });
      await readCv(cv, lang);
    } catch (e) {
      const why = explain(e);
      await updateMe({ profession: profile.profession ?? null, summary: profile.summary ?? null, resume_language: from, preferences: { skill_groups: lines } }).catch(() => {});
      setTrouble({ why, again: () => (setTrouble(null), void translate(from)) });
      await afterReading().catch(() => {});
    } finally {
      setRewriting(false);
    }
  };

  const tellAbout = (e: Experience, gap: "when" | "what" | "number", said: string, dates?: Dates) => {
    const a = about.current.get(e.public_id) ?? { was: e, cur: e, said: {} };
    if (said) a.said[gap] = `${t.said[gap]}: ${said}`;
    else delete a.said[gap];
    if (gap === "when") a.dates = dates;
    about.current.set(e.public_id, a);
    work(async () => {
      const raw_text = withAnswers(a.was, Object.values(a.said), caps.raw);
      if (gap === "when") {
        a.cur = await updateExperience(e.public_id, { raw_text, data: { ...a.cur.data, start: a.dates?.start ?? a.was.data.start, end: a.dates ? a.dates.end : a.was.data.end } });
      } else {
        await updateExperience(e.public_id, { raw_text });
        a.cur = await refineExperience(e.public_id);
        if (a.dates && (a.cur.data.start !== a.dates.start || a.cur.data.end !== a.dates.end)) a.cur = await updateExperience(e.public_id, { data: { ...a.cur.data, ...a.dates } });
      }
      await reload();
      landed(t.updated(nameOf(a.cur)));
    });
  };

  const apply = (q: Q, a: Answer) => {
    const words = [...a.picks, a.words].filter(Boolean).join(". ");
    if (q.kind === "stage") {
      const picked = stages(lang).find(([, name]) => name === a.picks[0]);
      if (picked) work(async () => void (await updateMe({ career_stage: picked[0] })));
    } else if (q.kind === "role") {
      if (words) work(async () => void (await updateMe({ target_role: words.slice(0, 100) })));
    } else if (q.kind === "intro") {
      work(async () => {
        await updateMe({ preferences: { summary: !a.drop } });
        await reload();
      });
    } else if (q.kind === "city") {
      if (words)
        work(async () => {
          await updateMe({ address: words.slice(0, 120) });
          await reload();
          landed(t.onPage(words));
        });
    } else if (q.kind === "tell") {
      if (!words && !told.current.has(q.past)) return;
      const known = content?.language ?? undefined;
      work(async () => {
        const old = told.current.get(q.past) ?? [];
        const out = words ? await importCv(`${pastName(lang, q.past)}: ${words}`.slice(0, MAX_CHARS), known) : { experiences: [] };
        await Promise.all(old.map(deleteExperience));
        told.current.set(q.past, out.experiences.map((e) => e.public_id));
        await reload();
        if (!out.experiences.length) return;
        landed(t.onPage(new Intl.ListFormat(lang).format(out.experiences.map(nameOf))));
        const when = asks(out.experiences).filter((x) => x.gap === "when").map(entryQ);
        setRest((was) => [...was.filter((x) => x.kind !== "entry" || !old.includes(x.ask.entry.public_id)), ...when]);
      });
    } else if (q.kind === "entry") {
      const { entry, gap } = q.ask;
      if (gap === "when") {
        if (a.dates || about.current.get(entry.public_id)?.dates) {
          const d = a.dates;
          tellAbout(entry, "when", d ? (d.start === d.end ? d.start : `${d.start} – ${d.end ?? t.present}`) : "", d);
        }
      } else {
        const alone = gap === "number" && a.picks[0] === choices[lang].reach[0];
        const said = alone ? a.words : words;
        if (said || about.current.get(entry.public_id)?.said[gap]) tellAbout(entry, gap, said);
      }
    }
  };

  const onAnswer = (a: Answer) => {
    const { queue, at, part } = now.current;
    const q = queue[at];
    const was = answers[keyOf(q)];
    setAnswers((all) => ({ ...all, [keyOf(q)]: a }));
    if (q.kind === "language") {
      if (a.picks[0]?.includes(nameIn(lang, lang))) return void translate(q.from);
      if (content && list) showFound(content, list);
      return;
    }
    if (q.kind === "links") {
      const links = a.links ?? [];
      if (JSON.stringify(links) !== JSON.stringify(loadedMe()?.links ?? []))
        work(async () => {
          await updateMe({ links });
          await reload();
        });
      if (held && !began) void readCv(held);
    } else if (JSON.stringify(was ?? noAnswer) !== JSON.stringify(a)) apply(q, a);
    let next = queue;
    if (q.kind === "missing") {
      const tells = starts.filter((p) => a.picks.includes(pastName(lang, p))).map((past): Q => ({ kind: "tell", past }));
      next = [...queue.slice(0, at + 1), ...tells, ...queue.slice(at + 1).filter((x) => x.kind !== "tell")];
    }
    if (at + 1 < next.length) return go({ queue: next, at: at + 1 });
    if (part === "before") return importing.current ? go({ view: "reading" }) : void afterReading().catch((e) => (setProblem(explain(e)), go({ view: "start" })));
    go({ view: "finish", queue: next });
  };
  const toStart = () => go({ view: "start", queue: [], at: 0, way: -1 });
  const back = flow.at > 0 ? () => go({ at: flow.at - 1, way: -1 }) : flow.part === "before" ? (began ? undefined : toStart) : flow.part === "questions" && entries > 0 ? () => go({ view: "found", way: -1 }) : undefined;

  const nothing = () => {
    setProblem("");
    setHeld("");
    setAnswers((all) => ({ ...all, links: { ...noAnswer, links: loadedMe()?.links ?? [] } }));
    go({ view: "ask", part: "questions", queue: [{ kind: "links" }, ...aboutYou(), { kind: "missing", from: "nothing" }, { kind: "city" }], at: 0 });
  };
  // someone who started from nothing and told nothing: there's no resume to look at yet
  const bare = flow.view === "finish" && !pending && list !== null && !entries;
  useEffect(() => {
    if (!bare) return;
    const timer = setTimeout(() => {
      setAnswers({});
      setProblem(t.stillEmpty);
      go({ view: "start", queue: [], at: 0 });
    });
    return () => clearTimeout(timer);
  }, [bare, go, t]);

  useEffect(() => {
    let gone = false;
    Promise.all([loadMaster(), listExperiences()]).then(
      ([m, all]) => {
        if (gone) return;
        setContent(m.content);
        setList(all);
        setRev((r) => r + 1);
        // a CV handed over before this answer came back is already being asked about: don't jump past its questions
        if (all.length && now.current.view === "start") showFound(m.content, all);
      },
      (e) => {
        if (gone) return;
        setList([]);
        setProblem(explain(e));
      },
    );
    return () => {
      gone = true;
    };
  }, [showFound]);

  const canTake = flow.view === "start" && !github;
  useEffect(() => {
    let depth = 0;
    const take = (f?: File) => f && dispatchEvent(new CustomEvent("rayume:file", { detail: f }));
    const enter = (e: DragEvent) => {
      if (!canTake || !e.dataTransfer?.types.includes("Files")) return;
      depth++;
      setOver(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    };
    const dragover = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setOver(false);
      take(e.dataTransfer?.files[0]);
    };
    const paste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files[0];
      if (!f) return;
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
  }, [canTake]);

  // the look on the page is set after every change; the others only once there's a hand of them to pick from
  const picking = flow.view === "found" || flow.view === "finish";
  const kept = useRef(made);
  useEffect(() => {
    kept.current = made;
  }, [made]);
  useEffect(() => {
    if (!content || !entries) return;
    let gone = false;
    (async () => {
      const order = [template, ...(picking ? hand.map((x) => x.file).filter((f) => f !== template) : [])];
      for (const file of order) {
        if (gone) return;
        if ((kept.current[file]?.rev ?? 0) >= rev) continue;
        try {
          const page = await fitted(content, file, tex[file] ?? (await source(file)), onePage(), () => gone);
          setMade((was) => ((was[file]?.rev ?? 0) > rev ? was : { ...was, [file]: { ...page, rev } }));
        } catch {
          setFailed((was) => ({ ...was, [file]: rev }));
        }
      }
    })();
    return () => {
      gone = true;
    };
  }, [content, rev, template, hand, tex, entries, picking]);

  const pick = (file: string) => {
    setTemplate(file);
    saveOnboarding({ template: file });
  };

  const save = async () => {
    go({ view: "finish" });
    setSaving("writing");
    setProblem("");
    saveOnboarding({ template });
    try {
      await jobs.current;
      // what's saved is how the page in front of them is set; an answer that came in since is fitted again
      const m = await loadMaster();
      const page = made[template];
      const setup =
        page && JSON.stringify(m.content) === JSON.stringify(content)
          ? page.setup
          : await fitted(m.content, template, tex[template] ?? (await source(template)), onePage()).then((p) => p.setup, () => null);
      await updateMe({ preferences: { template, master_setup: setup } });
      await markOnboarded();
      setSaving("done");
    } catch (e) {
      setSaving("");
      const why = explain(e);
      setProblem(why === "empty" ? t.stillEmpty : why);
    }
  };

  // Saved: a beat to see the tick, then /resumes opens with ?new= so the card says it's new. Where the browser has
  // View Transitions, the page becomes that card: both are named resume-<id>, and the browser morphs one into the
  // other. A MutationObserver, not requestAnimationFrame: a transition pauses rendering while this runs, so frames
  // never come, and the browser gives up after 4 s with the page frozen.
  useEffect(() => {
    if (saving !== "done") return;
    const url = `/resumes?${new URLSearchParams({ new: master.id })}`;
    const morph = !reducedMotion() && !!document.startViewTransition;
    const timer = setTimeout(() => {
      clearOnboarding();
      if (!morph) return router.replace(url);
      const card = `[data-resume-card="${master.id}"]`;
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
  }, [saving, router]);

  const q = flow.view === "ask" ? flow.queue[flow.at] : undefined;
  const step = q ? `${flow.part}-${keyOf(q)}` : flow.view + (saving ? "-saving" : "");
  const panel = useRef<HTMLElement>(null);
  const came = useRef(step);
  useEffect(() => {
    if (came.current === step) return;
    came.current = step;
    if (panel.current?.contains(document.activeElement) && document.activeElement?.matches("textarea")) return;
    panel.current?.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: true });
  }, [step]);

  const shown = entries && !reading ? made[template] : undefined;
  const stale = !!shown && shown.rev < rev;
  const broke = !shown && failed[template] === rev;
  const total = flow.queue.length;
  const asking = flow.view === "ask" && flow.part === "questions";
  const read = asking || picking;
  const bar = [
    1,
    flow.view === "start" ? 0 : read ? 1 : flow.part === "before" && flow.view === "ask" ? 0.25 + 0.2 * flow.at : 0.9,
    flow.view === "finish" ? 1 : asking ? flow.at / total : 0,
    saving === "done" ? 1 : saving ? 0.85 : flow.view === "finish" ? 0.4 : 0,
  ];
  const mini = <Mini shown={shown} stale={stale || pending > 0} template={template} onOpen={() => setFull(true)} />;
  const hub = content?.profile.links.find((l) => siteOf(l.url) === "GitHub");
  const saveButton = (
    <button type="button" onClick={save} disabled={!!saving || !entries} className={buttonClass({ size: "lg" })}>
      {t.save}
    </button>
  );

  // a CV that came in shows on the page while it waits, so nobody wonders whether it did
  const waiting = flow.view === "start" ? (doc?.text ?? "") : flow.view === "ask" && !began ? held : "";
  let card: ReactNode;
  if (q) card = <Question q={q} saved={answers[keyOf(q)] ?? noAnswer} held={!!waiting} stage={stages(lang).find(([, name]) => name === answers.stage?.picks[0])?.[0] ?? loadedMe()?.career_stage ?? undefined} onAnswer={onAnswer} onBack={back} aside={mini} />;
  else if (flow.view === "start") card = <Start over={over} doc={doc} words={words} hub={hubState} ready={!!doc || !!words.trim() || entries > 0} onDoc={(d) => (setProblem(""), setDoc(d))} onWords={setWords} onGitHub={() => setGithub(true)} onNothing={nothing} onNext={next} problem={problem} />;
  else if (flow.view === "reading")
    card = (
      <Frame title={rewriting ? t.rewriting(nameIn(lang, lang)) : t.phases[0]} hint={hubState === "reading" ? t.readingAfter : t.readingHint}>
        <ul className="grid gap-3.5">
          {t.phases.map((p, i) => (
            <li key={p} aria-current={i === phase ? "step" : undefined} className={`flex items-center gap-3 text-[15px] transition-colors duration-500 ${i <= phase ? "text-ink" : "text-ink/45"}`}>
              <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-500 ${i < phase ? "bg-accent-deep text-white" : "bg-ink/[0.06] text-accent-text"}`}>
                {i < phase ? <Check weight="bold" className="ob-pop size-3.5" /> : i === phase ? <CircleNotch className="size-3.5 animate-spin motion-reduce:animate-none" /> : null}
              </span>
              {p}
            </li>
          ))}
        </ul>
      </Frame>
    );
  else if (flow.view === "found")
    card = (
      <Frame
        title={t.found(entries)}
        hint={total ? t.foundHint(total) : t.foundFull}
        foot={
          <>
            <button type="button" onClick={save} className={buttonClass({ variant: "secondary", size: "lg" })}>
              {t.save}
            </button>
            <button type="button" onClick={() => go({ view: total ? "ask" : "finish", at: 0 })} className={buttonClass({ size: "lg" })}>
              {total ? t.answer(total) : t.look}
            </button>
          </>
        }
      >
        <ul className="grid grid-cols-1 gap-2.5 max-lg:hidden">
          {list!.slice(0, 7).map((e, i) => (
            <li key={e.public_id} className="ob-tap flex items-center gap-3 text-[15px]" style={{ "--d": `${120 + i * 90}ms` } as React.CSSProperties}>
              <span aria-hidden className="ob-pop grid size-5 shrink-0 place-items-center rounded-full bg-accent-deep text-white" style={{ animationDelay: `${160 + i * 90}ms` }}>
                <Check weight="bold" className="size-3" />
              </span>
              <span className="min-w-0 truncate">{[e.data.title, e.data.organization].filter(Boolean).join(", ")}</span>
            </li>
          ))}
          {entries > 7 && <li className="pl-8 text-[14px] text-ink/70">{t.more(entries - 7)}</li>}
        </ul>
        {(hubState === "reading" || hubState === "ready" || (hub && !list!.some(repoOf))) && (
          <button type="button" onClick={() => setGithub(true)} className={buttonClass({ variant: "secondary", className: "gap-2 lg:mt-6" })}>
            <HubState hub={hubState}>{t.projects}</HubState>
          </button>
        )}
      </Frame>
    );
  else
    card = saving ? (
      <Frame title={saving === "done" ? t.ready : pending ? t.updating : t.writing}  />
    ) : (
      <Frame
        title={t.finish}
        hint={pending ? t.updating : t.finishHint(tplName(template))}
        onBack={total ? () => go({ view: "ask", at: total - 1, way: -1 }) : undefined}
        foot={
          <>
            {rest.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const more = rest.slice(0, 4);
                  setRest(rest.slice(4));
                  go({ view: "ask", part: "questions", queue: [...flow.queue, ...more], at: total });
                }}
                className={buttonClass({ variant: "secondary", size: "lg" })}
              >
                {t.extra(Math.min(4, rest.length))}
              </button>
            )}
            {saveButton}
          </>
        }
      >
        {problem && (
          <p role="alert" className="rounded-xl bg-error/[0.06] px-4 py-3 text-[14px] leading-snug text-error-text">
            {problem}
          </p>
        )}
      </Frame>
    );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="shrink-0 border-b border-ink/10">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <span className="flex items-center gap-2">
            <Mark className="h-6 w-auto text-ink" />
            <span className={`${GeistSerifRegular.className} text-[21px] leading-none max-sm:hidden`}>Rayume</span>
          </span>
          <div className="flex items-center gap-1 sm:gap-2">
            {flow.view === "start" && <LangSwitch className="text-[13px] text-ink/70 max-[359px]:[&_svg]:hidden" />}
            <Link href="/resumes" className="grid h-11 place-items-center whitespace-nowrap rounded-full px-3 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink">
              {t.later}
            </Link>
            {asking && entries > 0 && (
              <button type="button" onClick={save} className={buttonClass({ variant: "secondary", size: "sm", className: "pointer-coarse:h-11" })}>
                {t.save}
              </button>
            )}
          </div>
        </div>
        <Progress label={t.progress} names={t.steps} fill={bar} left={asking ? t.left(total - flow.at) : ""} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section
          ref={panel}
          aria-label={t.progress}
          className={`order-last flex min-h-0 flex-col overflow-hidden bg-paper lg:order-first lg:w-[30rem] lg:shrink-0 lg:border-r lg:border-ink/10 xl:w-[33rem] ${picking ? "max-lg:max-h-[52dvh] max-lg:shrink-0 max-lg:rounded-t-3xl max-lg:shadow-[0_-12px_32px_-18px_rgb(22_27_34/0.35)]" : "max-lg:flex-1"}`}
        >
          {trouble && (
            <div role="alert" className="ob-tap flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 bg-error/[0.07] px-5 py-2.5 text-[13px] leading-snug text-error-text sm:px-8">
              <span className="min-w-0 flex-1 basis-52">
                <span className="font-medium">{t.trouble}</span> {trouble.why}
              </span>
              <button type="button" onClick={trouble.again} className="min-h-9 font-medium underline underline-offset-4 pointer-coarse:min-h-11">
                {t.retry}
              </button>
              <button type="button" onClick={() => setTrouble(null)} className="min-h-9 underline-offset-4 hover:underline pointer-coarse:min-h-11">
                {t.drop}
              </button>
            </div>
          )}
          <div key={step} className={`min-h-0 flex-1 ${flow.way > 0 ? "ob-next" : "ob-prev"}`}>
            {card}
          </div>
        </section>

        <div className={`relative flex min-h-0 flex-1 flex-col bg-mist/60 ${picking ? "" : "max-lg:hidden"}`}>
          <Paper
            shown={shown}
            template={template}
            empty={!entries}
            broke={broke}
            over={over}
            reading={reading || waiting}
            working={stale || !!reading || pending > 0 || saving === "writing"}
            note={note}
            done={saving === "done" ? master.id : ""}
            onOpen={() => setFull(true)}
          />
          {picking && <Fan hand={hand} template={template} made={made} pick={pick} disabled={!!saving} />}
        </div>
      </div>
      <p role="status" className="sr-only">
        {saving === "done" ? t.ready : pending ? t.updating : ""}
      </p>
      <FullSize open={full} shown={shown} template={template} onOpenChange={setFull} />
      <GitHubImport
        open={github}
        username={hub ? address(hub.url) : ""}
        have={list ?? []}
        onClose={() => setGithub(false)}
        onRead={onRead}
        onAdded={(name) => {
          setProblem("");
          setHubState("added");
          setHubName(name);
          reload().then(
            ({ content: c, all }) => now.current.view === "found" && showFound(c, all),
            (e) => setProblem(explain(e)),
          );
        }}
      />
    </div>
  );
}

function Progress({ label, names, fill, left }: { label: string; names: string[]; fill: number[]; left: string }) {
  const done = fill.reduce((a, b) => a + b, 0) / fill.length;
  const at = fill.findIndex((f) => f < 1);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)} aria-valuetext={left || names[Math.max(0, at)]} className="grid grid-cols-[0.6fr_1fr_1fr_1fr] gap-2 px-4 pb-3 sm:gap-3 sm:px-6">
      {names.map((name, i) => (
        <div key={name}>
          <span className="block h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
            <span className={`block h-full origin-left rounded-full bg-accent ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none transition-transform ${fill[i] === 0.9 ? "duration-[12s]" : "duration-700"}`} style={{ transform: `scaleX(${fill[i]})` }} />
          </span>
          <span className={`mt-1.5 flex items-center gap-1 truncate text-[12.5px] transition-colors duration-300 sm:text-[13px] ${i === at ? "font-medium text-ink" : "text-ink/65"}`}>
            {fill[i] === 1 && <Check aria-hidden weight="bold" className="ob-pop size-3 shrink-0 text-accent-text" />}
            <span key={i === at && left ? left : name} className="truncate animate-in fade-in duration-300 motion-reduce:animate-none">
              {i === at && left ? left : name}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
