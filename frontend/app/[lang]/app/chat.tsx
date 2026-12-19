"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import {
  AssistantRuntimeProvider,
  AuiConfig,
  CompositeAttachmentAdapter,
  InMemoryThreadListAdapter,
  SimpleImageAttachmentAdapter,
  SimpleTextAttachmentAdapter,
  Suggestions,
  WebSpeechDictationAdapter,
  WebSpeechSynthesisAdapter,
  useAui,
  useAuiState,
  useLocalRuntime,
  useRemoteThreadListRuntime,
  type ChatModelAdapter,
  type FeedbackAdapter,
  type SuggestionAdapter,
  type ThreadMessage,
} from "@assistant-ui/react";
import { createAssistantStream } from "assistant-stream";
import { CaretDown as ChevronDown, ChatsCircle as MessagesSquare, NotePencil as SquarePen } from "@/components/icons";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { ThreadList } from "@/components/assistant-ui/elements/thread-list.aui";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Quote } from "./resume";
import { copy, pageLang } from "@/lib/i18n";
import { useLang } from "../lang";
import { Mark } from "../logo";

const text = copy({
  en: {
    hint: "Say what to change, or paste a line from your resume",
    newChat: "New chat",
    yourChats: (title: string) => `Your chats: ${title}`,
    hi: (name: string) => `Hi ${name}.`,
    welcome: "Tell me what to change and I'll write a new version of this resume. Select any text on it and send it here to ask about that part.",
    shorter: "Make the summary shorter",
    lead: "Lead with my strongest project",
    impact: "Rewrite the bullets around their impact",
  },
  "pt-BR": {
    hint: "Diga o que mudar, ou cole uma linha do seu currículo",
    newChat: "Nova conversa",
    yourChats: (title: string) => `Suas conversas: ${title}`,
    hi: (name: string) => `Oi, ${name}.`,
    welcome: "Diga o que mudar e eu escrevo uma nova versão deste currículo. Selecione qualquer texto dele e mande aqui para pedir sobre aquela parte.",
    shorter: "Deixe o resumo mais curto",
    lead: "Comece pelo meu projeto mais forte",
    impact: "Reescreva os tópicos destacando o impacto",
  },
});

// a quote rides as a composer attachment: its text is the name and the content
const asQuote = (a: { name: string }): Quote => ({ text: a.name });
const textOf = (m: ThreadMessage) => m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("");

// the reply as it'd stream in, a few words at a time
function* frames(reply: string) {
  const words = reply.split(/(?<= )/);
  for (let i = 3; i < words.length; i += 3) yield words.slice(0, i).join("");
  yield reply;
}
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((ok) => (signal.aborted ? ok() : (setTimeout(ok, ms), signal.addEventListener("abort", () => ok(), { once: true }))));

// Quotes the page sends (a selection) go into the composer of the open thread, once each
function Inbox({ quotes, taken }: { quotes: Quote[]; taken: () => void }) {
  const aui = useAui();
  useEffect(() => {
    if (!quotes.length) return;
    const composer = aui.composer;
    const there = composer.getState().attachments.map((a) => a.name);
    quotes
      .filter((q) => !there.includes(q.text))
      .forEach((q) => composer.addAttachment({ id: Math.random().toString(36).slice(2), type: "quote", name: q.text, contentType: "text/plain", content: [{ type: "text", text: q.text }] }));
    taken();
    document.querySelector<HTMLTextAreaElement>(".aui-composer-input")?.focus();
  }, [quotes, aui, taken]);
  return null;
}

// The chats above the thread: which one is open, the others (assistant-ui's ThreadList: switch, rename,
// archive, delete, search) in a popover, and a new one
function Header() {
  const t = text[useLang()];
  const title = useAuiState((s) => s.threadListItem.title) || t.newChat;
  const aui = useAui();
  return (
    <div className="flex h-12 shrink-0 items-center gap-1 border-b border-ink/10 px-2.5">
      <Popover.Root>
        <Popover.Trigger aria-label={t.yourChats(title)} className="flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-ink/80 transition hover:bg-ink/5 hover:text-ink data-popup-open:bg-ink/5">
          <MessagesSquare aria-hidden className="size-4 shrink-0 text-ink/65" />
          <span className="truncate">{title}</span>
          <ChevronDown aria-hidden className="size-3.5 shrink-0 text-ink/40" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={6} align="start" className="z-[70] outline-none">
            <Popover.Popup className="max-h-[60vh] w-72 origin-(--transform-origin) overflow-y-auto rounded-xl bg-surface p-2 shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <ThreadList />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <button type="button" aria-label={t.newChat} title={t.newChat} onClick={() => aui.threads.switchToNewThread()} className="ml-auto grid size-8 place-items-center rounded-full text-ink/65 transition hover:bg-ink/5 hover:text-ink">
        <SquarePen aria-hidden className="size-4" />
      </button>
    </div>
  );
}

// the chats, in memory, each titled by the first thing said in it
// shortcut: other chats than the resume's are lost on reload (the resume's comes back from GET /chat as `log`)
class Chats extends InMemoryThreadListAdapter {
  override async generateTitle(_id?: string, messages?: readonly ThreadMessage[]) {
    const first = messages?.find((m) => m.role === "user");
    const said = (first && (textOf(first) || first.attachments?.[0]?.name)) || text[pageLang()].newChat;
    return createAssistantStream((c) => c.appendText(said.length > 40 ? `${said.slice(0, 40).trimEnd()}…` : said));
  }
}

// what Rayume opens with, in an empty chat
function Welcome({ name }: { name: string }) {
  const t = text[useLang()];
  return (
    <div className="mb-6 flex flex-col gap-2 px-2">
      <Mark className="mb-2 h-5 w-auto self-start animate-in fade-in duration-500 fill-mode-both" />
      <h2 className="font-heading animate-in fade-in slide-in-from-bottom-1 fill-mode-both text-[26px] leading-tight tracking-[-0.01em] duration-500">{t.hi(name)}</h2>
      <p className="max-w-[40ch] animate-in fade-in slide-in-from-bottom-1 fill-mode-both text-[14px] leading-relaxed text-ink/70 duration-500 [animation-delay:80ms]">{t.welcome}</p>
    </div>
  );
}

// The assistant beside the resume: assistant-ui's Thread and ThreadList (components/assistant-ui, copied in
// from its registry and ours to change), on a local runtime per chat under a thread list. Rayume is a model
// adapter whose run is the page's reply: what was typed (with any text files attached) and the quotes go to
// the API, and its one line comes back as Rayume's message. Branches, edit and resend, stop, copy, read aloud,
// dictation, files and follow-ups come from assistant-ui's runtime and adapters.
// shortcut: feedback goes nowhere yet
export function Chat({
  reply,
  quotes,
  takeQuotes,
  name,
  log,
}: {
  // the conversation so far, from GET /chat: shown before anything else
  log?: { role: "user" | "assistant"; text: string }[];
  // Rayume's answer to what was sent; it never throws, a failure is said in the line it resolves to
  reply: (text: string, quotes: Quote[]) => Promise<string>;
  // quotes the page wants in the composer; takeQuotes empties the list once they're in
  quotes: Quote[];
  takeQuotes: () => void;
  // who Rayume greets
  name: string;
}) {
  const t = text[useLang()];
  // the adapters are made once; what they call is read fresh each run
  const latest = useRef(reply);
  useEffect(() => {
    latest.current = reply;
  });
  const [adapters] = useState(() => {
    const model: ChatModelAdapter = {
      async *run({ messages, abortSignal }) {
        const last = messages.at(-1)!;
        if (last.role !== "user") return;
        const quotes = (last.attachments ?? []).filter((a) => a.type === "quote").map(asQuote);
        const files = (last.attachments ?? []).filter((a) => a.type !== "quote").flatMap((a) => a.content?.flatMap((p) => (p.type === "text" ? [p.text] : [])) ?? []);
        const said = await latest.current([textOf(last), ...files].join("\n").trim(), quotes);
        for (const shown of frames(said)) {
          if (abortSignal.aborted) return;
          yield { content: [{ type: "text", text: shown }] };
          await wait(30, abortSignal);
        }
      },
    };
    const said = text[pageLang()];
    // follow-ups under the newest reply
    const suggestion: SuggestionAdapter = { generate: async () => [{ prompt: said.impact }] };
    const feedback: FeedbackAdapter = { submit: () => {} };
    const initialMessages = (log ?? []).map((m) => ({ role: m.role, content: [{ type: "text" as const, text: m.text }] }));
    return {
      initialMessages,
      model,
      local: {
        attachments: new CompositeAttachmentAdapter([new SimpleImageAttachmentAdapter(), new SimpleTextAttachmentAdapter()]),
        speech: new WebSpeechSynthesisAdapter(),
        dictation: WebSpeechDictationAdapter.isSupported() ? new WebSpeechDictationAdapter() : undefined,
        feedback,
        suggestion,
      },
      list: new Chats(),
    };
  });
  const runtime = useRemoteThreadListRuntime({
    // eslint-disable-next-line react-hooks/rules-of-hooks -- assistant-ui calls the hook once per chat
    runtimeHook: () => useLocalRuntime(adapters.model, { adapters: adapters.local, initialMessages: adapters.initialMessages }),
    adapter: adapters.list,
  });
  const config = useMemo(() => AuiConfig({ suggestions: Suggestions([t.shorter, t.lead]) }), [t]);
  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <TooltipProvider>
        <Inbox quotes={quotes} taken={takeQuotes} />
        <div className="flex h-full flex-col">
          <Header />
          <div className="min-h-0 flex-1">
            <Thread autoFocus={false} components={{ Welcome: () => <Welcome name={name} />, placeholder: t.hint }} />
          </div>
        </div>
      </TooltipProvider>
    </AssistantRuntimeProvider>
  );
}
