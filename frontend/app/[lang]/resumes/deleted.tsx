"use client";

import { useState } from "react";
import { CaretRight } from "@/components/icons";
import { say } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { toast } from "../toast";
import { day, secondary } from "./shared";
import { undeleteResume, useDeleted } from "./store";

const text = copy({
  en: {
    deleted: "Recently deleted",
    keep: "Each one is erased for good 30 days after you delete it. A version you sent stays with its job.",
    on: (when: string) => `Deleted ${when}`,
    restore: "Restore",
    restoreIt: (title: string) => `Restore ${title}`,
    back: (title: string) => `"${title}" is back`,
  },
  "pt-BR": {
    deleted: "Apagados recentemente",
    keep: "Cada um é apagado de vez 30 dias depois de você excluir. A versão que você enviou continua na vaga.",
    on: (when: string) => `Apagado em ${when}`,
    restore: "Restaurar",
    restoreIt: (title: string) => `Restaurar ${title}`,
    back: (title: string) => `"${title}" voltou`,
  },
});

// Under the library, folded, like the board's closed jobs. Nothing deleted, or the list failed: nothing here.
export function Deleted() {
  const t = text[useLang()];
  const list = useDeleted();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  if (!list?.length) return null;
  const restore = (id: string, title: string) => {
    setBusy(id);
    undeleteResume(id)
      .then(() => toast(t.back(title)), (e) => toast(say(e), { tone: "error" }))
      .finally(() => setBusy(""));
  };
  return (
    <div className="mt-8">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-9 items-center gap-2 rounded-full px-3 text-[14px] font-medium text-ink/80 transition-colors hover:bg-ink/[0.04] hover:text-ink pointer-coarse:h-11">
        <CaretRight aria-hidden className={`size-3.5 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`} />
        {t.deleted} <span className="font-normal tabular-nums text-ink/70">{list.length}</span>
      </button>
      {open && (
        <div className="transition duration-300 ease-out motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
          <p className="mt-1 px-3 text-[13px] text-ink/70">{t.keep}</p>
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
            {list.map((r) => (
              <li key={r.public_id} className="flex items-center gap-3 py-2.5 pl-4 pr-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-medium">{r.title}</h3>
                  <p className="text-[13px] text-ink/70">{t.on(day(r.deleted_at))}</p>
                </div>
                <button type="button" aria-label={t.restoreIt(r.title)} disabled={!!busy} onClick={() => restore(r.public_id, r.title)} className={`${secondary} disabled:pointer-events-none disabled:opacity-60`}>
                  {t.restore}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
