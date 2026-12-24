"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { ApiError, say } from "@/lib/api";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { reloadResumes, saveVersion, useMe, useResumes, useResumesError } from "../resumes/store";
import { master, type Saved } from "../resumes/data";
import { templateName } from "./data";
import { myPdf, useMyContent, useSignedIn } from "./mine";

const text = copy({
  en: {
    use: "Use this template",
    out: "Rayume fills it in with your experience. You can switch any time.",
    in: "Starts a new resume in it.",
    yours: "Or switch one you have",
    switch: (title: string, name: string) => `Switch ${title} to ${name}`,
    using: "Uses it",
    switching: "Switching",
    to: "Switch",
    stale: "That resume just changed somewhere else. Try again.",
    mine: "Preview my resume",
    sample: "Show the sample",
    typesetting: "Typesetting",
  },
  "pt-BR": {
    use: "Usar este modelo",
    out: "O Rayume preenche com a sua experiência. Você troca quando quiser.",
    in: "Começa um currículo novo nele.",
    yours: "Ou troque um que você já tem",
    switch: (title: string, name: string) => `Trocar ${title} para ${name}`,
    using: "Já usa",
    switching: "Trocando",
    to: "Trocar",
    stale: "Esse currículo acabou de mudar em outro lugar. Tente de novo.",
    mine: "Ver com meu currículo",
    sample: "Mostrar o exemplo",
    typesetting: "Diagramando",
  },
});

// your resume shows first; "Show the sample" stays on while you go from one template to the next
let wanted = true;
const listeners = new Set<() => void>();
const want = (on: boolean) => {
  wanted = on;
  listeners.forEach((l) => l());
};
const useWanted = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => wanted, () => true);

// What to do with a template Rayume can fill. Signed out it goes to sign-up, which keeps the choice; signed in it
// starts a new resume in it, or switches one you have (a new version, so the old look is one restore away).
export function UseTemplate({ slug, name, edition, onPreview, onBusy }: { slug: string; name: string; edition: string; onPreview: (pdf?: string) => void; onBusy: (busy: boolean) => void }) {
  const t = text[useLang()];
  const signedIn = useSignedIn();
  return (
    <>
      <Link href={signedIn ? `/resumes/new?${new URLSearchParams({ choose: "", template: slug })}` : `/signup?template=${slug}`} className={buttonClass({ size: "lg", className: "w-full" })}>
        {t.use}
      </Link>
      <p className="mt-2.5 text-[14px] leading-relaxed text-ink/70">{signedIn ? t.in : t.out}</p>
      {signedIn && <Yours slug={slug} name={name} edition={edition} onPreview={onPreview} onBusy={onBusy} />}
    </>
  );
}

function Yours({ slug, name, edition, onPreview, onBusy }: { slug: string; name: string; edition: string; onPreview: (pdf?: string) => void; onBusy: (busy: boolean) => void }) {
  const t = text[useLang()];
  const router = useRouter();
  const list = useResumes()?.filter((r) => r.id !== master.id);
  const failed = useResumesError();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const move = async (r: Saved) => {
    setBusy(r.id);
    setError("");
    try {
      await saveVersion(r.id, r.version!, { template: slug });
      router.push(`/resumes/${r.id}`);
    } catch (e) {
      // 409: another tab saved a version since the list was read; the list is read again for the next try
      const stale = e instanceof ApiError && e.status === 409;
      if (stale) reloadResumes();
      setError(stale ? t.stale : say(e));
      setBusy("");
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-500 motion-reduce:animate-none">
      <Mine key={slug} slug={slug} edition={edition} onPreview={onPreview} onBusy={onBusy} />
      {!failed && list?.length !== 0 && (
        <section aria-labelledby="tpl-yours" className="mt-7">
          <h2 id="tpl-yours" className="text-[14px] font-medium">
            {t.yours}
          </h2>
          <ul aria-busy={!list} className="mt-2.5 max-h-60 divide-y divide-ink/10 overflow-y-auto overscroll-contain rounded-2xl bg-surface shadow-card">
            {!list
              ? [0, 1].map((i) => (
                  <li key={i} aria-hidden className="px-4 py-3.5">
                    <div className="h-3.5 w-36 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                    <div className="mt-2 h-3 w-20 animate-pulse rounded-full bg-mist motion-reduce:animate-none" />
                  </li>
                ))
              : list.map((r) => {
                  const on = r.template === slug;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        disabled={on || !!busy}
                        onClick={() => move(r)}
                        aria-label={on ? undefined : t.switch(r.title, name)}
                        className="group flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition enabled:hover:bg-ink/[0.03] enabled:active:bg-ink/[0.05]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-medium">{r.title}</span>
                          <span className="block truncate text-[13px] text-ink/70">{templateName(r.template)}</span>
                        </span>
                        {on ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[13px] text-success-text">
                            <Check aria-hidden className="size-3.5" />
                            {t.using}
                          </span>
                        ) : (
                          <span className={`shrink-0 text-[13px] font-medium text-accent-text ${busy && busy !== r.id ? "opacity-40" : ""}`}>{busy === r.id ? t.switching : t.to}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
          </ul>
        </section>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}

// The template with your own Master Resume in it, typeset like the editor's page (nothing is saved)
function Mine({ slug, edition, onPreview, onBusy }: { slug: string; edition: string; onPreview: (pdf?: string) => void; onBusy: (busy: boolean) => void }) {
  const t = text[useLang()];
  const account = useMe()?.public_id;
  const content = useMyContent();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // one that couldn't be typeset shows its sample and can be tried again; the others still show your resume
  const on = useWanted() && !error;
  useEffect(() => {
    if (!on || !content || !account) return;
    let live = true;
    const draw = async () => {
      setBusy(true);
      try {
        const pdf = await myPdf(slug, content, { account, edition });
        // the viewer frees the URL when another PDF takes its place
        if (live) onPreview(URL.createObjectURL(pdf));
      } catch (e) {
        if (live) setError(say(e));
      } finally {
        if (live) setBusy(false);
      }
    };
    draw();
    return () => {
      live = false;
    };
  }, [on, content, account, slug, edition, onPreview]);
  // the viewer shimmers meanwhile
  useEffect(() => {
    onBusy(busy);
    return () => onBusy(false);
  }, [busy, onBusy]);
  if (!content) return null;
  return (
    <>
      <button
        type="button"
        aria-busy={busy}
        onClick={() => {
          setError("");
          setBusy(false);
          if (on) onPreview();
          want(!on);
        }}
        className={buttonClass({ variant: "secondary", size: "lg", className: "mt-4 w-full" })}
      >
        {busy ? t.typesetting : on ? t.sample : t.mine}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-error-text">
          {error}
        </p>
      )}
    </>
  );
}
