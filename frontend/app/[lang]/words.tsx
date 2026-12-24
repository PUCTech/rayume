"use client";

import { useEffect, useRef, useState } from "react";
import { Microphone, Paperclip, Stop } from "@/components/icons";
import { copy } from "@/lib/i18n";
import { useDictation } from "./dictate";
import { useLang } from "./lang";
import { ACCEPT, readFile } from "./onboarding/cv";

const text = copy({
  en: {
    talk: "Talk",
    listening: "Listening. Tap to stop",
    blocked: "Your browser blocked the microphone. Allow it next to the address, or type.",
    attach: "Add a file",
  },
  "pt-BR": {
    talk: "Falar",
    listening: "Ouvindo. Toque para parar",
    blocked: "Seu navegador bloqueou o microfone. Libere ao lado do endereço, ou digite.",
    attach: "Juntar um arquivo",
  },
});

// One box for anything said about yourself: typed, spoken, or read from a file on this device
export function Words({ value, onChange, placeholder, label, onEnter, focus = false, tall = false }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; onEnter?: () => void; focus?: boolean; tall?: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const box = useRef<HTMLTextAreaElement>(null);
  const [problem, setProblem] = useState("");
  const add = (more: string) => onChange([value.trimEnd(), more].filter(Boolean).join(value.endsWith("\n") || more.includes("\n") ? "\n" : " "));
  const mic = useDictation(lang, add);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus && matchMedia("(pointer: fine)").matches) box.current?.focus({ preventScroll: true });
  }, [focus]);
  const small = "flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink/70 transition hover:bg-ink/5 hover:text-ink active:scale-[0.98] pointer-coarse:h-11";
  return (
    <div>
      <div className="rounded-card bg-surface shadow-card transition-shadow duration-150 focus-within:shadow-[0_0_0_2px_var(--color-accent-text),0_0_0_6px_color-mix(in_oklab,var(--color-accent)_12%,transparent)]">
        <textarea
          ref={box}
          aria-label={label}
          value={value}
          rows={tall ? 5 : 2}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !onEnter || !matchMedia("(pointer: fine)").matches) return;
            e.preventDefault();
            onEnter();
          }}
          placeholder={placeholder}
          className="block max-h-[34dvh] w-full resize-none bg-transparent px-4 pt-3.5 text-base leading-relaxed text-ink outline-none [field-sizing:content] placeholder:text-ink/50 sm:text-[15px]"
        />
        <div className="flex items-center gap-1 p-1.5">
          {mic.supported && (
            <button type="button" onClick={mic.toggle} aria-pressed={mic.state === "on"} className={`${small} ${mic.state === "on" ? "bg-accent-deep text-white hover:bg-accent-deep hover:text-white" : ""}`}>
              {mic.state === "on" ? <Stop aria-hidden weight="fill" className="size-4 animate-pulse motion-reduce:animate-none" /> : <Microphone aria-hidden className="size-4" />}
              {mic.state === "on" ? t.listening : t.talk}
            </button>
          )}
          <button type="button" onClick={() => file.current?.click()} className={small}>
            <Paperclip aria-hidden className="size-4" />
            {t.attach}
          </button>
          <input
            ref={file}
            type="file"
            accept={ACCEPT}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                readFile(f).then(
                  (found) => (setProblem(""), add(found)),
                  (err: Error) => setProblem(err.message),
                );
            }}
          />
        </div>
      </div>
      {(problem || mic.state === "blocked") && (
        <p role="alert" className="mt-2 text-[13px] leading-snug text-error-text">
          {problem || t.blocked}
        </p>
      )}
    </div>
  );
}
