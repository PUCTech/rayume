"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CircleNotch, ClockCounterClockwise, Trash } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { say, type ChatItem } from "@/lib/api";
import { ask } from "../confirm";
import { useLang } from "../lang";
import { deleteChat, reloadChats, saveChat, useChats } from "../resumes/store";
import { toast } from "../toast";
import { icon } from "./button";
import { ago } from "./panel";
import { text } from "./text";

// A chat is saved as soon as something is said, and half a second after a card in it is edited; one save at a time. Kept out of the page, so leaving it (or
// opening another chat) still saves what was said.
type Waiting = { id: string; messages: object[]; done: (ok: boolean) => void; timer: number };
let waiting: Waiting | undefined;
let last: Promise<unknown> = Promise.resolve();
export function flush() {
  if (!waiting) return;
  const { id, messages, done, timer } = waiting;
  clearTimeout(timer);
  waiting = undefined;
  // the API takes 100 messages and 400,000 characters: a longer chat loses its start
  let kept = messages.slice(-100);
  while (kept.length > 1 && JSON.stringify(kept).length > 380_000) kept = kept.slice(1);
  last = last.then(() => saveChat(id, kept)).then(() => done(true), () => done(false));
}
export function keep(id: string, messages: object[], now: boolean, done: (ok: boolean) => void) {
  if (waiting?.id !== id) flush();
  clearTimeout(waiting?.timer);
  waiting = { id, messages, done, timer: window.setTimeout(flush, 500) };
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

// The chats you had here, the last one first: open one, or delete it
export function PastChats({ current, disabled, onOpen, onGone }: { current: string; disabled: boolean; onOpen: (id: string) => Promise<void>; onGone: () => void }) {
  const t = text[useLang()];
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(on) => {
        setOpen(on);
        if (!on) return;
        flush();
        last.then(reloadChats);
      }}
    >
      <Popover.Trigger disabled={disabled} aria-label={t.past} title={t.past} className={`${icon} data-popup-open:bg-ink/[0.06] data-popup-open:text-ink`}>
        <ClockCounterClockwise aria-hidden className="size-[18px]" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={6} collisionPadding={12} className="z-60 outline-none">
          <Popover.Popup
            aria-label={t.past}
            className="max-h-[min(60dvh,28rem)] w-[min(22rem,calc(100vw-1.5rem))] origin-(--transform-origin) overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
          >
            <List
              current={current}
              onOpen={(id) => onOpen(id).then(() => setOpen(false))}
              onDelete={async (c) => {
                if (!(await ask(t.forget))) return;
                try {
                  await forget(c.public_id);
                  if (c.public_id === current) onGone();
                } catch (e) {
                  toast(say(e), { tone: "error" });
                }
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function List({ current, onOpen, onDelete }: { current: string; onOpen: (id: string) => Promise<void>; onDelete: (c: ChatItem) => void }) {
  const lang = useLang();
  const t = text[lang];
  const { data: chats, error } = useChats();
  const [opening, setOpening] = useState<string>();
  if (!chats && error) return <p role="alert" className="px-2.5 py-2 text-[13.5px] text-error-text">{say(error)}</p>;
  if (!chats)
    return (
      <div aria-busy className="grid gap-1">
        {["w-4/5", "w-3/5", "w-2/3"].map((w) => (
          <div key={w} className="flex h-10 items-center px-2.5">
            <Skeleton className={`h-3.5 ${w}`} />
          </div>
        ))}
      </div>
    );
  if (!chats.length) return <p className="px-2.5 py-2 text-[13.5px] leading-relaxed text-ink/70">{t.noChats}</p>;
  return (
    <ul>
      {chats.map((c) => (
        <li key={c.public_id} className="group relative flex items-center rounded-lg transition-colors duration-150 focus-within:bg-ink/5 hover:bg-ink/5">
          <button
            type="button"
            aria-current={c.public_id === current || undefined}
            disabled={!!opening}
            onClick={() => {
              setOpening(c.public_id);
              onOpen(c.public_id).catch((e) => toast(say(e), { tone: "error" })).finally(() => setOpening(undefined));
            }}
            className="flex h-10 min-w-0 flex-1 items-center gap-3 rounded-lg pl-2.5 pr-10 text-left text-sm text-ink/80 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text aria-[current]:font-medium aria-[current]:text-ink pointer-coarse:h-12 pointer-coarse:pr-12"
          >
            <span className="min-w-0 flex-1 truncate">{c.title || t.chat}</span>
            <span className="shrink-0 text-[12.5px] font-normal text-ink/65">{ago(c.updated_at, lang)}</span>
          </button>
          {opening === c.public_id ? (
            <CircleNotch aria-hidden className="absolute right-3 size-4 animate-spin text-ink/65 motion-reduce:animate-none" />
          ) : (
            <button
              type="button"
              aria-label={t.deleteChat(c.title || t.chat)}
              title={t.deleteChat(c.title || t.chat)}
              onClick={() => onDelete(c)}
              className="absolute right-1 grid size-8 place-items-center rounded-full text-ink/65 opacity-0 transition duration-150 hover:bg-ink/10 hover:text-ink focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:right-0 pointer-coarse:size-11 pointer-coarse:opacity-100"
            >
              <Trash aria-hidden className="size-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
