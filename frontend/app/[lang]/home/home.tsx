"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import {
  ActionBarPrimitive,
  AssistantRuntimeProvider,
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  WebSpeechDictationAdapter,
  WebSpeechSynthesisAdapter,
  useAui,
  useAuiState,
  useExternalStoreRuntime,
  type AppendMessage,
  type DataMessagePartProps,
  type TextMessagePartComponent,
  type ThreadMessageLike,
} from "@assistant-ui/react";
import { ComposerAttachments, UserMessageAttachments } from "@/components/assistant-ui/elements/attachment.aui";
import { ArrowClockwise, ArrowDown, ArrowUp, Briefcase, Check, CheckCircle, Copy, EnvelopeSimple, FileArrowUp, FileText, Microphone, NotePencil, Paperclip, PencilSimple, Plus, SidebarSimple, SpeakerHigh, Stop } from "@/components/icons";
import { api, say, type Calendar, type ChatReply, type Experience, type Skill } from "@/lib/api";
import { ApiError, resendVerification, type User } from "@/lib/auth";
import { importCv } from "@/lib/experiences";
import type { Lang } from "@/lib/i18n";
import type { Posting } from "../app/data";
import { ask } from "../confirm";
import { useLang } from "../lang";
import { ACCEPT as CV_FILES, readFile } from "../onboarding/cv";
import type { Saved } from "../resumes/data";
import { PlanLeft } from "../plan-left";
import { menuItem, menuPopup, secondary } from "../resumes/shared";
import { checkSkills, getChat, hideSkill, reloadExperiences, reloadPlan, useCalendar, useExperiences, useJobs, useJobsError, useMe, usePast, usePlan, useResumes, useResumesError, useSkills } from "../resumes/store";
import { HomeSkeleton } from "../skeletons";
import { toast } from "../toast";
import { icon, IconButton } from "./button";
import { Ask, Draft, FileCard, Job, ProjectsCard, quiet, Step, TalkContext, useTalk, type Card } from "./cards";
import { Chats, flush, keep } from "./chats";
import { asksFor, gaps, wordsOf, type Gap } from "./gaps";
import { Today } from "./list";
import { Panel } from "./panel";
import { ACCEPT, Files, PICTURES, pictureOf, readPdf } from "./files";
import { Linked, linksIn } from "./links";
import { Found, readLink, searchWeb, sourceOf, Steps, Thinking, type Proposals, type Read, type Source } from "./sources";
import { text } from "./text";
import { todos } from "./today";

type Message = { id: string; role: "user" | "assistant"; text: string; card?: Card; sources?: Source[] };
// job: the saved job a tailored resume sent you here from, to tailor again once the line is in
type Chat = { id: string; title?: string; messages: Message[]; job?: string };

const greeting = (lang: Lang) => {
  const h = new Date().getHours();
  return text[lang].greetings[h < 5 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3];
};
const newId = () => Math.random().toString(36).slice(2);
const newChat = (): Chat => ({ id: crypto.randomUUID().replaceAll("-", "").slice(0, 12), messages: [] });
const ids = (messages: Message[]) => new Set(messages.map((m) => m.id));
const wide = () => window.matchMedia("(min-width: 80rem)").matches;
// room for the chats, the conversation and the resume side by side
const wider = () => window.matchMedia("(min-width: 108rem)").matches;
const listKey = "rayume-chats";
// what the API calls a chat nobody named: the first thing said in it
const opening = (messages: Message[]) => {
  const m = messages.find((m) => m.role === "user");
  return m && (m.text || (m.card?.kind === "file" ? m.card.name : m.sources?.[0]?.name) || "").split(/\s+/).join(" ").trim().slice(0, 80);
};

// Where you land signed in: what your job hunt needs next, and under it a chat. You say what you did and Rayume writes the line, or you paste a job posting and it
// becomes a resume. The Master Resume it's writing sits beside it, typeset. The library is /resumes, the board is /jobs.
export function Home() {
  const me = useMe();
  const list = useResumes();
  const jobs = useJobs();
  const experiences = useExperiences();
  const resumesError = useResumesError();
  const failed = useJobsError() ?? resumesError;
  // a failure here only means nothing to ask about
  const { data: skills, error: noSkills } = useSkills();
  const { data: calendar, error: noCalendar } = useCalendar();
  if (failed)
    return (
      <p role="alert" className="mx-auto max-w-6xl px-5 pt-12 text-[14px] text-error-text sm:px-8">
        {say(failed)}
      </p>
    );
  if (!me || !list || !jobs || !experiences || (!skills && !noSkills) || (!calendar && !noCalendar)) return <HomeSkeleton />;
  return <Talk key={me.public_id} me={me} list={list} jobs={jobs} experiences={experiences} skills={skills ?? []} calendar={calendar} />;
}

// a line not added yet that a later one is a new version of
function rewritten(thread: Message[]) {
  const old = new Set<string>();
  let before: string | undefined;
  for (const { id, card } of thread) {
    if (card?.kind !== "draft") continue;
    if (before && card.draft.revises) old.add(before);
    before = id;
  }
  return old;
}

// what the model reads of the conversation: the words, and what each card proposed and became, without the long texts a card keeps
const READ_AGAIN = 16000;
const turns = (messages: Message[]) => {
  let left = READ_AGAIN;
  const trimmed = (sources: Source[]) =>
    sources.map((s) => {
      const text = s.text?.slice(0, Math.min(4000, left));
      left -= text?.length ?? 0;
      return { ...s, text: text || undefined };
    });
  return messages
    .filter((x) => x.text || x.card || x.sources)
    .slice(-30)
    .reverse()
    .map(({ role, text, card, sources }) => ({ role, text: text.slice(0, 2000), sources: sources && trimmed(sources), card: card?.kind === "draft" ? { ...card, words: "" } : card?.kind === "job" ? { ...card, description: "" } : card?.kind === "projects" ? { ...card, proposals: card.proposals.map((p) => ({ ...p, raw_text: "" })) } : card }))
    .reverse();
};

const pictures = new Map<string, string>();
const isFile = (s: Source) => !s.url && s.kind !== "search";
const filesOf = (m: Message) => m.sources?.filter(isFile) ?? [];
const toMessage = (m: Message & { steps?: Source[] }): ThreadMessageLike => {
  const found = m.steps?.flatMap((s) => s.found ?? []) ?? [];
  return {
  id: m.id,
  role: m.role,
  attachments:
    m.role === "user"
      ? filesOf(m).map((s, i) => {
          const picture = pictures.get(`${m.id}/${i}`);
          return { id: `${m.id}/${i}`, type: picture ? "image" : "document", name: s.name, contentType: "", status: { type: "complete" }, content: picture ? [{ type: "image", image: picture }] : [] };
        })
      : undefined,
  content: [...(m.steps ? [{ type: "data-steps" as const, data: { steps: m.steps } }] : []), ...(m.text ? [{ type: "text" as const, text: m.text }] : []), ...(m.text && found.length ? [{ type: "data-found" as const, data: { found } }] : []), ...(m.card ? [{ type: "data-card" as const, data: { id: m.id, card: m.card } }] : [])],
  };
};

async function converse(body: object, now: Source[], tell: (now: Source[]) => void, stopped: () => boolean): Promise<ChatReply> {
  for (;;) {
    if (stopped()) throw new Error("stopped");
    const answer = await api<ChatReply>("/chat", { method: "POST", body: { ...body, ...(now.length ? { sources: now } : {}) } });
    if (!answer.search) return answer;
    if (stopped()) throw new Error("stopped");
    const asked: Source = { kind: "search", name: answer.search, state: "reading" };
    tell([...now, asked]);
    now.push(await searchWeb(asked));
    tell([...now]);
  }
}

function Talk({ me, list, jobs, experiences, skills, calendar }: { me: User; list: Saved[]; jobs: Posting[]; experiences: Experience[]; skills: Skill[]; calendar?: Calendar }) {
  const lang = useLang();
  const t = text[lang];
  const past = usePast();
  const plan = usePlan().data;
  // the skill picked to talk about, once one is (undefined: nothing asked yet)
  const from = useSearchParams();
  const [sent] = useState(() => {
    const s = skills.find((s) => s.public_id === from.get("ask") && asksFor(s));
    const job = jobs.find((j) => j.id === from.get("job"));
    return s && job ? { gap: { id: s.public_id, skill: s.names[lang], jobs: s.jobs } satisfies Gap, job } : undefined;
  });
  const [pick, setPick] = useState(sent?.gap.skill);
  const [busy, setBusy] = useState(false);
  const [coming, setComing] = useState("");
  const [problem, setProblem] = useState<string>();
  const run = useRef(0);
  // the chats on the left: open or not as you left them on this device, on a screen with room for them
  const [chats, setChats] = useState(() => (localStorage.getItem(listKey) ?? (wider() ? "open" : "")) === "open" && window.matchMedia("(min-width: 64rem)").matches);
  const [panel, setPanelOpen] = useState(() => wide() && (!chats || wider()));
  const setList = (on: boolean) => {
    setChats(on);
    localStorage.setItem(listKey, on ? "open" : "closed");
    if (on && !wider()) setPanelOpen(false);
  };
  const setPanel = (on: boolean) => {
    setPanelOpen(on);
    if (on && !wider()) setChats(false);
  };
  // the open chat stays in the tab, so opening a resume and coming back finds it; every chat is kept in the account
  // v3: the chat has an id
  const key = `rayume-home-3:${me.public_id}`;
  const [chat, setChat] = useState<Chat>(() => sent ? { ...newChat(), job: sent.job.id } : JSON.parse(sessionStorage.getItem(key) ?? "null") ?? newChat());
  const { messages } = chat;
  const setMessages = (f: (m: Message[]) => Message[]) => setChat((c) => ({ ...c, messages: f(c.messages) }));
  useEffect(() => sessionStorage.setItem(key, JSON.stringify(chat, (k, v) => (k === "state" && v === "reading" ? "failed" : v))), [key, chat]);
  const [shown, setShown] = useState(() => ids(messages));
  const [unsaved, setUnsaved] = useState(false);
  // what the account already has: opening a chat isn't a change to it
  const saved = useRef(messages);
  useEffect(() => {
    if (busy || !messages.length || messages === saved.current) return;
    const said = messages.length !== saved.current.length;
    saved.current = messages;
    keep(chat.id, chat.title, messages, said, (ok) => setUnsaved(!ok));
  }, [busy, chat.id, chat.title, messages]);
  const show = (next: Chat) => {
    flush();
    saved.current = next.messages;
    setPick(undefined);
    setProblem(undefined);
    setUnsaved(false);
    setShown(ids(next.messages));
    setChat(next);
  };

  // asked once: a reload keeps the conversation instead of asking again
  useEffect(() => {
    if (sent) history.replaceState(null, "", location.pathname);
  }, [sent]);

  // once a visit: what the resume was checked for before it last changed
  const stale = useRef(skills.some((s) => s.stale));
  useEffect(() => {
    if (stale.current) checkSkills();
    stale.current = false;
  }, []);

  const current = jobs.filter((p) => !past.job(p));
  const missing = experiences.length ? gaps(skills, wordsOf(experiences), lang) : [];
  const here = sent && chat.job === sent.job.id && pick === sent.gap.skill ? sent : undefined;
  const gap = here?.gap ?? missing.find((g) => g.skill === pick) ?? missing[0];

  // a skill picked to start with is asked about here; from then on the model leads
  const settled = !messages.length && !!pick && !!gap;
  const thread: Message[] = settled
    ? [...messages, { id: `ask-${messages.length}-${gap?.skill ?? ""}`, role: "assistant", text: here ? t.questionFor(gap.skill, here.job.company) : t.question(gap.skill, gap.jobs, current.length), card: { kind: "ask", skill: gap.skill } }]
    : messages;
  const empty = !thread.length;
  const next = todos(current, list, calendar?.events ?? [], calendar?.follow_ups ?? []);
  const due = empty && next.length > 0;

  // what's said goes on top of `before`; a failure or a stop puts the conversation back as it was
  const work = async (before: Message[], mine: Message, reply: (open: Message[], sources: (now: Source[]) => void, stopped: () => boolean) => Promise<Omit<Message, "id"> & { title?: string | null }>, undo?: () => void) => {
    const id = ++run.current;
    const open = [...before, mine];
    const next = newId();
    setMessages(() => open);
    setComing(next);
    setBusy(true);
    setProblem(undefined);
    back.current = () => {
      setMessages(() => (settled && before === thread ? messages : before));
      undo?.();
    };
    try {
      const { title, ...answer } = await reply(open, (sources) => {
        if (id === run.current) setMessages((x) => x.map((m) => (m.id === mine.id ? { ...m, sources } : m)));
      }, () => id !== run.current);
      if (id !== run.current) return;
      // named once, by the first answer that can
      setChat((c) => ({ ...c, title: c.title ?? title ?? undefined, messages: [...c.messages, { ...answer, id: next }] }));
    } catch (e) {
      if (id !== run.current) return;
      back.current();
      if (!(plan && e instanceof ApiError && e.detail === "chat_limit")) setProblem(e instanceof ApiError ? say(e) : (e as Error).message);
    }
    reloadPlan();
    setBusy(false);
  };
  const back = useRef(() => {});
  const seen = useRef(new Map<string, Read>());
  const send = async (before: Message[], said: string, files: { name: string; file?: File; type: string }[] = [], was?: Message) => {
    const kept = was?.sources ?? [];
    const old = kept.filter(isFile);
    if ((!said && !files.length && !old.length) || busy) return;
    const mine = newId();
    old.forEach((_, i) => {
      const picture = pictures.get(`${was!.id}/${i}`);
      if (picture) pictures.set(`${mine}/${i}`, picture);
    });
    const links = linksIn(said).map((url) => seen.current.get(url)?.source ?? kept.find((s) => s.url === url && s.kind === "page" && !s.state) ?? sourceOf(url));
    const sources: Source[] = [...old, ...files.map((f): Source => ({ kind: f.type === "image" ? "image" : "pdf", name: f.name, state: "reading" })), ...links];
    const asked = before.findLast((x) => x.card?.kind === "ask")?.card;
    const topic = asked?.kind === "ask" ? asked.skill : undefined;
    await work(
      before,
      { id: mine, role: "user", text: said, ...(sources.length ? { sources } : {}) },
      async (open, tell, stopped) => {
        const now = [...sources];
        const settle = (i: number, s: Source) => {
          now[i] = s;
          tell([...now]);
        };
        const images: string[][] = old.map((_, i) => [pictures.get(`${mine}/${i}`)].filter((p) => p !== undefined));
        const proposals: Proposals = [];
        const readFile = async (f: (typeof files)[number], i: number) => {
          try {
            const read = f.type === "image" ? { pictures: [await pictureOf(f.file!)] } : await readPdf(f.file!);
            if ("text" in read) return settle(i, { ...now[i], state: undefined, text: read.text });
            images[i] = read.pictures;
            if (f.type === "image") pictures.set(`${mine}/${i}`, read.pictures[0]);
            settle(i, { ...now[i], state: undefined });
          } catch {
            settle(i, { ...now[i], state: "failed" });
          }
        };
        const readUrl = async (i: number) => {
          const url = now[i].url!;
          const read = seen.current.get(url) ?? (now[i].state ? await readLink(now[i]) : { source: now[i] });
          if (!read.source.state) seen.current.set(url, read);
          proposals.push(...(read.proposals ?? []));
          settle(i, read.source);
        };
        const urls = now.flatMap((s, i) => (s.url ? [i] : []));
        await Promise.all([
          ...files.map((f, i) => readFile(f, old.length + i)),
          ...urls.filter((i) => now[i].kind === "page").map(readUrl),
          (async () => {
            for (const i of urls.filter((i) => now[i].kind === "github")) await readUrl(i);
          })(),
        ]);
        const sent = images.flat().slice(0, PICTURES);
        const answer = await converse({ message: said, topic: topic?.slice(0, 40) ?? null, history: turns(before), ...(sent.length ? { images: sent } : {}) }, now, tell, stopped);
        const { reply, draft, job, step, title, suggestion } = answer;
        const pictured = now.findIndex((_, i) => images[i]?.length);
        if (pictured >= 0 && answer.seen) settle(pictured, { ...now[pictured], text: answer.seen });
        const texts = now.flatMap((s) => (s.kind !== "search" && s.text) || []);
        // everything said since the question, or the last thing settled: what a new entry is written from
        const since = open.slice(open.findLastIndex((x) => x.card?.kind === "ask" || (!!x.card && "done" in x.card && !!x.card.done)) + 1).filter((x) => x.role === "user");
        const card: Card | undefined = proposals.length
          ? { kind: "projects", proposals, off: [] }
          : job
          ? { kind: "job", ...job, description: [said, ...texts].filter(Boolean).join("\n\n").slice(0, 20000) }
          : draft
            ? { kind: "draft", suggestion: suggestion ?? undefined, words: since.flatMap((x) => [...(x.id === mine ? now : x.sources ?? []).flatMap((s) => (s.kind !== "search" && s.text?.slice(0, 2500)) || []), x.text]).join("\n").slice(-5000), draft: { ...draft, skills: topic && !draft.skills.some((s) => s.toLowerCase() === topic.toLowerCase()) ? [topic, ...draft.skills] : draft.skills } }
            : step
              ? { kind: "step", step, company: jobs.find((j) => j.id === step.job_id)?.company ?? "" }
              : undefined;
        return { role: "assistant", text: reply, card, title };
      },
      () => {
        runtime.thread.composer.setText(said);
        for (const f of files) if (f.file) runtime.thread.composer.addAttachment(f.file).catch(() => {});
      },
    );
  };
  // a CV's entries, read from the file in the browser (onboarding's reader) and added to the ones there
  const readCv = async (file: File) => {
    if (busy || (experiences.length && !(await ask(t.again)))) return;
    await work(thread, { id: newId(), role: "user", text: "", card: { kind: "file", name: file.name.slice(0, 300) } }, async (_, tell, stopped) => {
      const { experiences: added } = await importCv(await readFile(file));
      reloadExperiences();
      if (wide()) setPanel(true);
      // it read the CV: it says what's missing from it. The entries are in, whether it answers or not
      const said = await converse({ message: t.sentCv(added.length), history: turns(thread) }, [], tell, stopped).catch(() => undefined);
      return { role: "assistant", text: [t.imported(added.length), said?.reply].filter(Boolean).join(" "), title: said?.title, card: { kind: "news", done: true } };
    });
  };

  const [adapters] = useState(() => ({
    attachments: new Files(),
    speech: new WebSpeechSynthesisAdapter(),
    dictation: WebSpeechDictationAdapter.isSupported() ? new WebSpeechDictationAdapter({ language: lang }) : undefined,
  }));
  const upTo = (id: string | null) => thread.slice(0, thread.findIndex((m) => m.id === id) + 1);
  const said = (m: AppendMessage) => m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n").trim();
  const files = (m: AppendMessage) => (m.attachments ?? []).map((a) => ({ name: a.name, type: a.type, file: a.file })).filter((f) => f.file);
  const rows: (Message & { steps?: Source[] })[] = thread.map((m, i) => (m.role === "assistant" && thread[i - 1]?.sources ? { ...m, steps: thread[i - 1].sources } : m));
  if (busy && coming) rows.push({ id: coming, role: "assistant", text: "", steps: thread.at(-1)?.sources });
  const runtime = useExternalStoreRuntime({
    messages: rows,
    convertMessage: toMessage,
    isRunning: busy,
    adapters,
    onNew: (m) => send(thread, said(m), files(m)),
    onEdit: (m) => {
      const before = upTo(m.parentId);
      return send(before, said(m), [], thread[before.length]);
    },
    onReload: async (parent) => {
      const asked = upTo(parent);
      const mine = asked.pop();
      if (mine?.text || mine?.sources) await send(asked, mine.text, [], mine);
    },
    onCancel: async () => {
      run.current++;
      back.current();
      setBusy(false);
    },
  });

  useEffect(() => {
    adapters.attachments.follow(() => runtime.thread.composer.getState().attachments);
  }, [adapters, runtime]);

  const talk = {
    experiences,
    jobs,
    list,
    open: thread.at(-1)?.card?.kind === "ask" ? thread.at(-1)?.id : undefined,
    old: rewritten(thread),
    shown,
    set: (id: string, card: Card) => {
      const job = jobs.find((j) => j.id === chat.job);
      setMessages((x) => {
        const now = x.map((m) => (m.id === id ? { ...m, card } : m));
        // the line is in your experience, not on the resume you came from: offer to write that one again, once
        if (!job || card.kind !== "draft" || !card.done || x.some((m) => m.card?.kind === "step")) return now;
        return [...now, { id: `offer-${newId()}`, role: "assistant", text: t.tailorAgain(job.company), card: { kind: "step", step: { job_id: job.id, do: "tailor", day: null, time: null }, company: job.company } }];
      });
    },
    notYet: () => {
      if (!gap) return;
      const hide = (on: boolean) => hideSkill(gap.id, on).catch((e) => toast(say(e)));
      hide(true).then(() => toast(t.hidden(gap.skill), { action: { label: t.undo, run: () => hide(false) } }));
    },
    // around the list and back to the first
    another: missing.length > 1 ? () => setPick(missing[(missing.indexOf(gap) + 1) % missing.length].skill) : undefined,
    show: () => {
      if (wide()) setPanel(true);
    },
  };
  const title = chat.title ?? opening(messages);

  return (
    <TalkContext value={talk}>
      <AssistantRuntimeProvider runtime={runtime}>
        <div className="arrive relative flex h-[calc(100dvh-3.5rem-var(--tabbar))] overflow-hidden lg:h-[calc(100dvh-1rem)] lg:rounded-2xl">
          {/* from lg it opens beside the chat, under it over the chat */}
          <aside
            aria-label={t.past}
            inert={!chats}
            className={`overflow-hidden border-ink/10 bg-surface duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-lg:absolute max-lg:inset-0 max-lg:z-20 max-lg:transition-[translate,visibility] lg:shrink-0 lg:transition-[width,visibility] ${chats ? "lg:w-68 lg:border-r" : "invisible max-lg:-translate-x-full lg:w-0"}`}
          >
            <div className="h-full lg:w-68">
              <Chats
                on={chats}
                current={chat.id}
                disabled={busy}
                onOpen={async (id) => {
                  if (id !== chat.id) {
                    const c = await getChat<Message>(id);
                    show({ id, title: c.title === opening(c.messages) ? undefined : c.title, messages: c.messages });
                  }
                  if (!window.matchMedia("(min-width: 64rem)").matches) setChats(false);
                }}
                onNew={() => {
                  show(newChat());
                  if (!window.matchMedia("(min-width: 64rem)").matches) setChats(false);
                }}
                onGone={() => show(newChat())}
                onClose={() => setList(false)}
              />
            </div>
          </aside>
          <ThreadPrimitive.Root className="flex min-w-0 flex-1 flex-col">
            <div className={`flex h-13 shrink-0 items-center gap-0.5 border-b px-3 transition-colors duration-300 ${empty ? "border-transparent" : "border-ink/10"}`}>
              {!chats && (
                <IconButton label={t.past} onClick={() => setList(true)}>
                  <SidebarSimple aria-hidden className="size-[18px]" />
                </IconButton>
              )}
              {title && <h1 className="min-w-0 truncate pl-1.5 text-[14px]">{title}</h1>}
              <span className="flex-1" />
              {!empty && !chats && (
                <IconButton
                  label={t.newChat}
                  disabled={busy}
                  onClick={() => show(newChat())}
                >
                  <NotePencil aria-hidden className="size-[18px]" />
                </IconButton>
              )}
              {!panel && (
                <IconButton label={t.openPanel} onClick={() => setPanel(true)}>
                  <SidebarSimple aria-hidden mirrored className="size-[18px]" />
                </IconButton>
              )}
            </div>
            {!me.email_verified && <Unverified email={me.email} />}

            {/* empty, the box waits in the middle, under what's next; it goes down to the foot with the first words */}
            {due && <div className="grow basis-0" />}
            <ThreadPrimitive.Viewport autoScroll={!due} scrollToBottomOnInitialize={!due} scrollToBottomOnThreadSwitch={!due} aria-label={t.chat} className={`flex min-h-0 flex-col overflow-y-auto px-4 sm:px-6 ${due ? "" : "grow basis-0"}`}>
              {due ? (
                <div className="mx-auto w-full max-w-2xl pb-5 pt-4 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none">
                  <h1 className="font-heading mb-3 text-[28px] leading-tight tracking-[-0.015em] sm:text-[34px]">
                    {greeting(lang)}, {me.name.split(" ")[0]}
                  </h1>
                  <Today all={next} />
                </div>
              ) : empty ? (
                <div className="mx-auto mt-auto w-full max-w-2xl pb-7 text-center">
                  <h1 className="font-heading text-[30px] leading-tight tracking-[-0.015em] sm:text-[36px]">
                    {greeting(lang)}, {me.name.split(" ")[0]}
                  </h1>
                  <p className="mx-auto mt-2 max-w-[48ch] text-[15px] leading-relaxed text-ink/70">{t.lead}</p>
                </div>
              ) : (
                <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 pb-10 pt-8">
                  <ThreadPrimitive.Messages>{() => <Bubble />}</ThreadPrimitive.Messages>
                </div>
              )}
            </ThreadPrimitive.Viewport>
            <div className="relative mx-auto w-full max-w-[44.5rem] shrink-0 px-3 sm:px-5">
              {!empty && (
                <ThreadPrimitive.ScrollToBottom aria-label={t.bottom} title={t.bottom} className="absolute -top-12 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full bg-surface text-ink/70 shadow-float transition hover:text-ink disabled:invisible pointer-coarse:size-11">
                  <ArrowDown aria-hidden className="size-4" />
                </ThreadPrimitive.ScrollToBottom>
              )}
              {!problem && <PlanLeft what="chat" className="pb-2.5 text-center" />}
              <Composer placeholder={due ? t.sayNext : empty ? t.say : t.reply} onCv={readCv} />
            </div>
            <div className={`overflow-hidden px-4 transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${due ? "shrink-0 grow" : empty ? "basis-0 grow-[1.15]" : "basis-0 grow-0"}`}>
              {empty && (
                <ul className="flex flex-wrap justify-center gap-2 pt-4">
                  {!experiences.length && (
                    <li>
                      <Link href="/onboarding" className={`${quiet} h-auto! min-h-8 py-1`}>
                        {t.starters.cv}
                      </Link>
                    </li>
                  )}
                  {[experiences.length ? t.starters.more : t.starters.thin, ...(experiences.length && current.length > 1 ? [t.starters.jobs] : [])].map((s) => (
                    <li key={s}>
                      <button type="button" onClick={() => send(thread, s)} className={`${quiet} h-auto! min-h-8 whitespace-normal! py-1 text-left`}>
                        {s}
                      </button>
                    </li>
                  ))}
                  {!experiences.some((e) => /github\.com\//i.test(e.raw_text)) && (
                    <li>
                      <Link href="/settings/experience?github" className={`${quiet} h-auto! min-h-8 py-1`}>
                        {t.starters.github}
                      </Link>
                    </li>
                  )}
                </ul>
              )}
              {empty && missing.length > 0 && (
                <ul aria-label={t.askWhy} title={t.askWhy} className="flex flex-wrap justify-center gap-2 pt-2">
                  {missing.slice(0, 3).map((g) => (
                    <li key={g.skill}>
                      <button type="button" onClick={() => setPick(g.skill)} className={quiet}>
                        <Plus aria-hidden className="size-3" />
                        {t.ask(g.skill)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p role={problem || unsaved ? "alert" : undefined} className={`mx-auto max-w-[46ch] shrink-0 px-4 pb-3 pt-2 text-center text-[12.5px] sm:max-w-none ${problem || unsaved ? "text-error-text" : "text-ink/65"}`}>
              {problem ?? (unsaved ? t.unsaved : t.note)}
            </p>
          </ThreadPrimitive.Root>

          {/* from xl it opens beside the chat, under it over the chat */}
          <aside
            aria-label={t.master}
            inert={!panel}
            className={`overflow-hidden border-ink/10 bg-surface duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [--panel:clamp(26rem,38vw,46rem)] motion-reduce:transition-none max-xl:absolute max-xl:inset-0 max-xl:z-20 max-xl:transition-[translate,visibility] xl:shrink-0 xl:transition-[width] ${panel ? "xl:w-(--panel) xl:border-l" : "max-xl:invisible max-xl:translate-x-full xl:w-0"}`}
          >
            <div className="h-full xl:w-(--panel)">
              <Panel me={me} experiences={experiences} onClose={() => setPanel(false)} />
            </div>
          </aside>
        </div>
      </AssistantRuntimeProvider>
    </TalkContext>
  );
}

function Composer({ placeholder, onCv }: { placeholder: string; onCv: (f: File) => void }) {
  const t = text[useLang()];
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const attach = useRef<HTMLInputElement>(null);
  const aui = useAui();
  return (
    <ComposerPrimitive.Root className="rounded-2xl border border-ink/15 bg-ink/[0.03] transition-colors duration-200 [--composer-padding:6px] [--composer-radius:1rem] focus-within:border-ink/45 has-data-[dragging=true]:border-dashed has-data-[dragging=true]:border-accent-text has-data-[dragging=true]:bg-tint">
      <ComposerPrimitive.AttachmentDropzone className="flex flex-wrap items-end gap-0.5 p-1.5">
      <div className="hidden w-full pb-1.5 has-[.aui-attachment-root]:block">
        <ComposerAttachments />
      </div>
      <Menu.Root>
        <Menu.Trigger aria-label={t.more} title={t.more} className={icon}>
          <Plus aria-hidden className="size-[18px]" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="top" align="start" sideOffset={10} className="z-60 outline-none">
            <Menu.Popup className={menuPopup}>
              <Menu.Item onClick={() => attach.current?.click()} className={menuItem}>
                <Paperclip aria-hidden className="size-4" />
                {t.attach}
              </Menu.Item>
              <Menu.Item onClick={() => file.current?.click()} className={menuItem}>
                <FileArrowUp aria-hidden className="size-4" />
                {t.importCv}
              </Menu.Item>
              <Menu.Item onClick={() => router.push("/jobs?save=1")} className={menuItem}>
                <Briefcase aria-hidden className="size-4" />
                {t.saveJob}
              </Menu.Item>
              <Menu.Item onClick={() => router.push("/resumes/new?choose")} className={menuItem}>
                <FileText aria-hidden className="size-4" />
                {t.newResume}
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <input
        ref={file}
        type="file"
        accept={CV_FILES}
        aria-label={t.importCv}
        tabIndex={-1}
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onCv(f);
        }}
      />
      <input
        ref={attach}
        type="file"
        multiple
        accept={ACCEPT}
        aria-label={t.attach}
        tabIndex={-1}
        className="hidden"
        onChange={async (e: ChangeEvent<HTMLInputElement>) => {
          const chosen = [...(e.target.files ?? [])];
          e.target.value = "";
          for (const f of chosen) await aui.composer.addAttachment(f).catch(() => {});
        }}
      />
      <ComposerPrimitive.Input rows={1} maxLength={20000} aria-label={placeholder} placeholder={placeholder} className="max-h-48 min-h-9 w-0 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-base leading-6 outline-none placeholder:text-ink/60 pointer-coarse:min-h-11 pointer-coarse:py-2.5" />
      <AuiIf condition={(s) => s.thread.capabilities.dictation && s.composer.dictation == null}>
        <ComposerPrimitive.Dictate aria-label={t.dictate} title={t.dictate} className={icon}>
          <Microphone aria-hidden className="size-[18px]" />
        </ComposerPrimitive.Dictate>
      </AuiIf>
      <AuiIf condition={(s) => s.composer.dictation != null}>
        <ComposerPrimitive.StopDictation aria-label={t.stopDictating} title={t.stopDictating} className={`${icon} text-error-text`}>
          <Microphone aria-hidden weight="fill" className="size-[18px] animate-pulse motion-reduce:animate-none" />
        </ComposerPrimitive.StopDictation>
      </AuiIf>
      <AuiIf condition={(s) => !s.thread.isRunning}>
        <ComposerPrimitive.Send aria-label={t.send} title={t.send} className={round}>
          <ArrowUp aria-hidden weight="bold" className="size-4" />
        </ComposerPrimitive.Send>
      </AuiIf>
      <AuiIf condition={(s) => s.thread.isRunning}>
        <ComposerPrimitive.Cancel aria-label={t.stop} title={t.stop} className={round}>
          <Stop aria-hidden weight="fill" className="size-3.5" />
        </ComposerPrimitive.Cancel>
      </AuiIf>
      </ComposerPrimitive.AttachmentDropzone>
    </ComposerPrimitive.Root>
  );
}
const round = "grid size-9 shrink-0 place-items-center rounded-full bg-ink text-paper transition duration-150 hover:opacity-85 active:scale-95 disabled:bg-ink/10 disabled:text-ink/45 pointer-coarse:size-11";

// Rayume's words arrive one by one, a long answer's faster
const Words: TextMessagePartComponent = ({ text: said }) => {
  const { shown } = useTalk();
  const id = useAuiState((s) => s.message.id);
  return (
    <p className="whitespace-pre-line text-pretty text-[15px] leading-relaxed [overflow-wrap:anywhere]">
      {shown.has(id)
        ? <Linked>{said}</Linked>
        : said.split(/(?<= )/).map((w, i, all) => (
            <span key={i} className="animate-in fade-in fill-mode-both duration-200 motion-reduce:animate-none" style={{ animationDelay: `${i * Math.min(22, 1500 / all.length)}ms` }}>
              <Linked>{w}</Linked>
            </span>
          ))}
    </p>
  );
};
const Said: TextMessagePartComponent = ({ text: said }) => <p className="max-h-60 overflow-y-auto whitespace-pre-wrap text-[15px] leading-relaxed [overflow-wrap:anywhere]"><Linked>{said}</Linked></p>;
function CardPart({ data: { id, card } }: DataMessagePartProps<{ id: string; card: Card }>) {
  if (card.kind === "news") return null;
  if (card.kind === "file") return <FileCard name={card.name} />;
  return (
    <div className="animate-in fade-in fill-mode-both duration-500 [animation-delay:150ms] motion-reduce:animate-none">
      {card.kind === "ask" ? <Ask id={id} skill={card.skill} /> : card.kind === "draft" ? <Draft id={id} card={card} /> : card.kind === "step" ? <Step id={id} card={card} /> : card.kind === "projects" ? <ProjectsCard id={id} card={card} /> : <Job id={id} card={card} />}
    </div>
  );
}
const card = { by_name: { card: CardPart, steps: Steps, found: Found } };
const parts = { Text: Words, data: card };
const saidParts = { Text: Said, data: card };

const small = `${icon} size-8 pointer-coarse:size-10`;
const Bar = ({ className = "", children }: { className?: string; children: ReactNode }) => (
  <div className={`h-8 pointer-coarse:h-10 ${className}`}>
    <ActionBarPrimitive.Root hideWhenRunning autohide="not-last" className="flex animate-in fade-in duration-200 motion-reduce:animate-none">
      {children}
    </ActionBarPrimitive.Root>
  </div>
);
function CopyButton() {
  const t = text[useLang()];
  const copied = useAuiState((s) => s.message.isCopied);
  return (
    <ActionBarPrimitive.Copy aria-label={copied ? t.copied : t.copy} title={copied ? t.copied : t.copy} className={small}>
      {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
    </ActionBarPrimitive.Copy>
  );
}

function Bubble() {
  const t = text[useLang()];
  const role = useAuiState((s) => s.message.role);
  const none = useAuiState((s) => s.message.content.length === 0);
  const attached = useAuiState((s) => (s.message.role === "user" ? s.message.attachments.length : 0) > 0);
  const waiting = useAuiState((s) => s.message.role === "assistant" && !s.message.content.some((p) => p.type === "text" || (p.type === "data" && p.name === "card")));
  const reading = useAuiState((s) => s.message.content.some((p) => p.type === "data" && p.name === "steps" && (p.data as { steps: Source[] }).steps.some((x) => x.state === "reading")));
  const editing = useAuiState((s) => s.message.composer.isEditing);
  const typed = useAuiState((s) => s.message.content.some((p) => p.type === "text"));
  // an answer to words, not settled yet, can be asked for again (an offer of Rayume's own answers none)
  const again = useAuiState((s) => {
    const p = s.message.content.find((p) => p.type === "data" && p.name === "card") as { data: { card: Card } } | undefined;
    const c = p?.data.card;
    return s.message.isLast && !s.message.id.startsWith("offer-") && (!c || ((c.kind === "draft" || c.kind === "job" || c.kind === "step") && !c.done));
  });
  if (role === "user" && editing)
    return (
      <ComposerPrimitive.Root className="ml-auto w-full max-w-[85%] rounded-2xl border border-ink/15 bg-ink/[0.03] p-3 focus-within:border-ink/45">
        <ComposerPrimitive.Input autoFocus aria-label={t.edit} className="max-h-60 w-full resize-none bg-transparent text-base leading-relaxed outline-none sm:text-[15px]" />
        <div className="mt-2 flex justify-end gap-2">
          <ComposerPrimitive.Cancel className={quiet}>{t.cancel}</ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send className={`${quiet} border-transparent bg-ink text-paper hover:bg-ink/85 hover:text-paper`}>{t.send}</ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    );
  if (role === "user")
    return (
      <MessagePrimitive.Root className="ml-auto flex max-w-[85%] flex-col items-end">
        {attached && (
          <div className="mb-1.5 max-w-full animate-in fade-in slide-in-from-bottom-2 duration-300 [--composer-padding:4px] [--composer-radius:1rem] motion-reduce:animate-none">
            <UserMessageAttachments />
          </div>
        )}
        {!none && (
          <div className="max-w-full animate-in fade-in slide-in-from-bottom-2 rounded-2xl bg-ink/[0.06] px-4 py-2.5 duration-300 motion-reduce:animate-none">
            <MessagePrimitive.Parts components={saidParts} />
          </div>
        )}
        {typed && (
          <Bar className="-mb-6">
            <CopyButton />
            <ActionBarPrimitive.Edit aria-label={t.edit} title={t.edit} className={small}>
              <PencilSimple aria-hidden className="size-4" />
            </ActionBarPrimitive.Edit>
          </Bar>
        )}
      </MessagePrimitive.Root>
    );
  return (
    <MessagePrimitive.Root className="min-w-0">
      {waiting ? (
        <>
          <MessagePrimitive.Parts components={parts} />
          {!reading && <Thinking />}
        </>
      ) : (
        <>
          <MessagePrimitive.Parts components={parts} />
          <Bar className="-mb-3 -ml-2 mt-1.5">
            <CopyButton />
            <AuiIf condition={(s) => s.message.speech == null}>
              <ActionBarPrimitive.Speak aria-label={t.listen} title={t.listen} className={small}>
                <SpeakerHigh aria-hidden className="size-4" />
              </ActionBarPrimitive.Speak>
            </AuiIf>
            <AuiIf condition={(s) => s.message.speech != null}>
              <ActionBarPrimitive.StopSpeaking aria-label={t.stopListening} title={t.stopListening} className={small}>
                <Stop aria-hidden weight="fill" className="size-4" />
              </ActionBarPrimitive.StopSpeaking>
            </AuiIf>
            {again && (
              <ActionBarPrimitive.Reload aria-label={t.retry} title={t.retry} className={small}>
                <ArrowClockwise aria-hidden className="size-4" />
              </ActionBarPrimitive.Reload>
            )}
          </Bar>
        </>
      )}
    </MessagePrimitive.Root>
  );
}

// An email sign-up until its link is used (POST /auth/email/verify). Nothing is blocked; it only asks.
function Unverified({ email }: { email: string }) {
  const t = text[useLang()];
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const resend = () => {
    setState("busy");
    resendVerification().then(
      () => setState("sent"),
      (e) => {
        setState("");
        toast(
          e instanceof ApiError && e.status === 429 ? t.threeEmails : say(e),
          { tone: "error" },
        );
      },
    );
  };
  return (
    <div className="mx-auto mt-2 w-full max-w-[44.5rem] px-3 sm:px-5">
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-surface px-4 py-3 shadow-card transition duration-300 ease-out starting:-translate-y-1 starting:opacity-0"
      >
        <EnvelopeSimple
          aria-hidden
          className="size-5 shrink-0 text-accent-text"
        />
        <p className="mr-auto min-w-[min(100%,15rem)] flex-1 text-[14px] text-ink/80 max-sm:basis-[calc(100%-2.5rem)]">
          <span className="font-medium text-ink">{t.confirm}</span>{" "}
          {t.sentLink[0]}
          <span className="[overflow-wrap:anywhere]">{email}</span>
          {t.sentLink[1]}
        </p>
        {state === "sent" ? (
          <span className="inline-flex items-center gap-1.5 text-[14px] text-success-text">
            <CheckCircle aria-hidden className="size-4 text-success" />
            {t.sentCheck}
          </span>
        ) : (
          <button
            type="button"
            disabled={state === "busy"}
            onClick={resend}
            className={`${secondary} h-9 max-sm:ml-9`}
          >
            {state === "busy" ? t.sending : t.sendAgain}
          </button>
        )}
      </div>
    </div>
  );
}
