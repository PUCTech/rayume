"use client";

import { useSyncExternalStore } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { copy } from "@/lib/i18n";
import { useLang } from "./lang";

const text = copy({ en: { cancel: "Cancel" }, "pt-BR": { cancel: "Cancelar" } });

// "Delete this?", asked in the app's own dialog instead of the browser's: await ask({ title, action }) is true once
// they agree. The signed-in shell mounts the <Confirm />, beside the <Toaster />; focus starts on Cancel.

type Ask = { title: string; body?: string; action: string; answer: (yes: boolean) => void };
let current: Ask | null = null;
let open = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let state: { current: Ask | null; open: boolean } = { current, open };

export function ask(q: Omit<Ask, "answer">): Promise<boolean> {
  current?.answer(false);
  return new Promise((answer) => {
    current = { ...q, answer };
    open = true;
    state = { current, open };
    emit();
  });
}
// the question stays while the dialog closes, so its words don't vanish first
function reply(yes: boolean) {
  current?.answer(yes);
  open = false;
  state = { current, open };
  emit();
}

export function Confirm() {
  const t = text[useLang()];
  const { current: q, open: on } = useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => state,
    () => state,
  );
  const button = "inline-flex h-10 items-center justify-center rounded-full px-4 text-[14px] font-medium transition duration-200 ease-out active:scale-[0.98] pointer-coarse:h-11";
  return (
    <AlertDialog.Root open={on} onOpenChange={(o) => !o && reply(false)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[90] bg-ink/25 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-[90] w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-surface p-6 text-ink shadow-float outline-none transition duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:transition-none">
          <AlertDialog.Title className="font-heading text-[22px] leading-tight tracking-[-0.01em] [overflow-wrap:anywhere]">{q?.title}</AlertDialog.Title>
          {q?.body && <AlertDialog.Description className="mt-2 text-[14px] leading-relaxed text-ink/70">{q.body}</AlertDialog.Description>}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Close className={`${button} bg-surface text-ink shadow-card hover:bg-ink/[0.03]`}>{t.cancel}</AlertDialog.Close>
            <button type="button" onClick={() => reply(true)} className={`${button} bg-error text-white hover:opacity-90`}>
              {q?.action}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
