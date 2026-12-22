"use client";

import { useEffect, useState } from "react";
import { CircleNotch, MagnifyingGlass, NotePencil, SidebarSimple, Trash, X } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { say, type ChatItem } from "@/lib/api";
import { ask } from "../confirm";
import { useLang } from "../lang";
import { deleteChat, findChats, reloadChats, saveChat, useChats } from "../resumes/store";
import { toast } from "../toast";
import { icon, IconButton } from "./button";
import { daysAgo } from "./panel";
import { text } from "./text";

// A chat is saved as soon as something is said, and half a second after a card in it is edited; one save at a time. Kept out of the page, so leaving it (or
// opening another chat) still saves what was said.
type Waiting = { id: string; title?: string; messages: object[]; done: (ok: boolean) => void; timer: number };
let waiting: Waiting | undefined;
let last: Promise<unknown> = Promise.resolve();
export function flush() {
  if (!waiting) return;
  const { id, title, messages, done, timer } = waiting;
  clearTimeout(timer);
  waiting = undefined;
  // the API takes 100 messages and 400,000 characters: a longer chat loses its start
  let kept = messages.slice(-100);
  while (kept.length > 1 && JSON.stringify(kept).length > 380_000) kept = kept.slice(1);
  last = last.then(() => saveChat(id, title, kept)).then(() => (done(true), void reloadChats()), () => done(false));
}
export function keep(id: string, title: string | undefined, messages: object[], now: boolean, done: (ok: boolean) => void) {
  if (waiting?.id !== id) flush();
  clearTimeout(waiting?.timer);
  waiting = { id, title, messages, done, timer: window.setTimeout(flush, 500) };
  if (now) flush();
}
// gone for good: a save on its way would bring it back
async function forget(id: string) {
  if (waiting?.id === id) {
    clearTimeout(waiting.timer);
    waiting = undefined;
  }
  await last;
  await deleteChat(id);
}

// The chats you had here, by day, and a search over what was said in them. Its open chat is marked; a new or renamed one
// shows up as it's saved.
export function Chats({ on, current, disabled, onOpen, onNew, onGone, onClose }: { on: boolean; current: string; disabled: boolean; onOpen: (id: string) => Promise<void>; onNew: () => void; onGone: () => void; onClose: () => void }) {
  const lang = useLang();
  const t = text[lang];
  const { data: chats, error } = useChats();
  const [q, setQ] = useState("");
  const words = q.trim();
  const [found, setFound] = useState<{ q: string; chats?: ChatItem[]; error?: unknown }>();
  useEffect(() => {
    if (!on) return;
    flush();
    last.then(reloadChats);
  }, [on]);
  // again when the chats change, so one deleted leaves the results too
  useEffect(() => {
    if (!words) return;
    let live = true;
    const timer = window.setTimeout(() => findChats(words).then((chats) => live && setFound({ q: words, chats }), (error) => live && setFound({ q: words, error })), 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [words, chats]);
  const [opening, setOpening] = useState<string>();
  const remove = async (c: ChatItem) => {
    if (!(await ask(t.forget))) return;
    try {
      await forget(c.public_id);
      if (c.public_id === current) onGone();
    } catch (e) {
      toast(say(e), { tone: "error" });
    }
  };

  // while the next search is on its way the last one stays, so the list doesn't blink at each letter
  const list = words ? found?.chats : chats;
  const failed = words ? found?.error : !chats && error;
  const groups = words
    ? [{ name: "", chats: list ?? [] }]
    : t.when.map((name, i) => ({ name, chats: (list ?? []).filter((c) => [0, 1, 7, Infinity].findIndex((d) => daysAgo(c.updated_at) <= d) === i) })).filter((g) => g.chats.length);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-13 shrink-0 items-center justify-between px-3">
        <IconButton label={t.closeChats} onClick={onClose}>
          <SidebarSimple aria-hidden className="size-[18px]" />
        </IconButton>
        <IconButton label={t.newChat} disabled={disabled} onClick={onNew}>
          <NotePencil aria-hidden className="size-[18px]" />
        </IconButton>
      </div>
      <div className="relative mx-3 mb-2 shrink-0">
        <MagnifyingGlass aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/65" />
        <input
          type="search"
          value={q}
          maxLength={100}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
          aria-label={t.find}
          placeholder={t.find}
          className="h-9 w-full rounded-full bg-ink/[0.05] pl-9 pr-9 text-base outline-none transition-colors duration-150 placeholder:text-ink/65 focus-visible:ring-2 focus-visible:ring-accent-text sm:text-sm pointer-coarse:h-11 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" aria-label={t.clearSearch} title={t.clearSearch} onClick={() => setQ("")} className={`${icon} absolute right-0.5 top-1/2 size-8 -translate-y-1/2 pointer-coarse:right-0 pointer-coarse:size-11`}>
            <X aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-busy={!list && !failed}>
        {failed ? (
          <p role="alert" className="px-3 py-2 text-[13.5px] text-error-text">{say(failed)}</p>
        ) : !list ? (
          ["w-4/5", "w-3/5", "w-2/3", "w-1/2"].map((w) => (
            <div key={w} className="flex h-9 items-center px-3">
              <Skeleton className={`h-3.5 ${w}`} />
            </div>
          ))
        ) : !list.length ? (
          <p role="status" className="px-3 py-2 text-[13.5px] leading-relaxed text-ink/70 [overflow-wrap:anywhere]">{words ? t.nothing(found!.q) : t.noChats}</p>
        ) : (
          groups.map((g) => (
            <section key={g.name} aria-label={g.name || t.find} className="mb-3 animate-in fade-in duration-200 motion-reduce:animate-none">
              {g.name && <h2 className="px-3 pb-1 pt-2 text-[12.5px] text-ink/65">{g.name}</h2>}
              <ul>
                {g.chats.map((c) => (
                  <li key={c.public_id} className={`group relative flex items-center rounded-lg transition-colors duration-150 ${c.public_id === current ? "bg-ink/[0.07]" : "focus-within:bg-ink/[0.04] hover:bg-ink/[0.04]"}`}>
                    <button
                      type="button"
                      title={c.title}
                      aria-current={c.public_id === current || undefined}
                      disabled={disabled || !!opening}
                      onClick={() => {
                        setOpening(c.public_id);
                        onOpen(c.public_id).catch((e) => toast(say(e), { tone: "error" })).finally(() => setOpening(undefined));
                      }}
                      className="grid min-h-9 min-w-0 flex-1 content-center rounded-lg px-3 py-1.5 text-left text-sm text-ink/85 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text group-hover:pr-10 group-focus-within:pr-10 aria-[current]:text-ink pointer-coarse:min-h-11 pointer-coarse:pr-12"
                    >
                      <span className="truncate">{c.title || t.chat}</span>
                      {c.match && <span className="truncate text-[12.5px] text-ink/65">{c.match}</span>}
                    </button>
                    {opening === c.public_id ? (
                      <CircleNotch aria-hidden className="absolute right-3 size-4 animate-spin text-ink/65 motion-reduce:animate-none" />
                    ) : (
                      <button
                        type="button"
                        aria-label={t.deleteChat(c.title || t.chat)}
                        title={t.deleteChat(c.title || t.chat)}
                        disabled={disabled}
                        onClick={() => remove(c)}
                        className="absolute right-1 grid size-7 place-items-center rounded-full text-ink/65 opacity-0 transition duration-150 hover:bg-ink/10 hover:text-ink focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:right-0 pointer-coarse:size-11 pointer-coarse:opacity-100"
                      >
                        <Trash aria-hidden className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
