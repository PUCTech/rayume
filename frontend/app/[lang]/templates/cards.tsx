"use client";

import { useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { sheetSizes } from "../precache";
import type { Template } from "./api";
import { templateOf } from "./data";
import { label } from "./labels";
import { useMyPicture } from "./mine";
import { hasSession } from "@/lib/auth";
import { copy, type Lang } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    alt: (name: string) => `Lucas Mendes's resume in the ${name} template`,
    mine: (name: string) => `Your resume in the ${name} template`,
    open: (name: string) => `Preview ${name}`,
    preview: "Preview",
    use: "Use this template",
    ats: "ATS",
    atsLong: "ATS-friendly",
    ready: "Ready for your resume",
  },
  "pt-BR": {
    alt: (name: string) => `O currículo de Lucas Mendes no modelo ${name}`,
    mine: (name: string) => `Seu currículo no modelo ${name}`,
    open: (name: string) => `Ver ${name}`,
    preview: "Ver",
    use: "Usar este modelo",
    ats: "ATS",
    atsLong: "Bom para ATS",
    ready: "Pronto para o seu currículo",
  },
});

export type Open = (e: MouseEvent, tpl: Template) => void;

const ease = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const tags = (t: Template, lang: Lang) => [t.layout, t.color].filter((v): v is string => Boolean(v)).map((v) => label(lang, v)).join(" · ");

function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 10.5 3.2 3L15 7" />
    </svg>
  );
}

// the mint mark for ATS-friendly; short on the cards, the word in full where there's room
export function AtsMark({ long = false }: { long?: boolean }) {
  const t = text[useLang()];
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-mint px-2 py-0.5 text-[12px] font-medium text-success-text" title={t.atsLong}>
      <Tick />
      {long ? t.atsLong : t.ats}
      {!long && <span className="sr-only">{` (${t.atsLong})`}</span>}
    </span>
  );
}

// your own resume in the template: its sample blurs under a passing light while yours is typeset, then yours wipes in
// sharp over it. One already typeset this visit is simply there
function Mine({ tpl }: { tpl: Template }) {
  const t = text[useLang()];
  const box = useRef<HTMLDivElement>(null);
  const { picture, busy } = useMyPicture(tpl.slug, box);
  const [ready] = useState(picture);
  const [settled, setSettled] = useState(!!picture);
  return (
    <div ref={box} aria-busy={busy} className="absolute inset-0">
      {(busy || (picture && !settled)) && <div aria-hidden className="typesetting absolute inset-0" />}
      {/* a blob URL: nothing for next/image to resize */}
      {picture && <Image src={picture} alt={t.mine(tpl.name)} fill unoptimized draggable={false} onAnimationEnd={() => setSettled(true)} className={`object-cover object-top ${ready ? "" : "develop"}`} />}
    </div>
  );
}

// The rendered page, the link that opens it (a drawer on a plain click), and on hover Preview plus "Use this
// template" (only the ones Rayume can fill). Touch screens always show Use; the tap on the page is Preview.
function Page({ tpl, i, onOpen, sizes, className, sheet = "absolute inset-0", mine }: { tpl: Template; i: number; onOpen: Open; sizes: string; className: string; sheet?: string; mine: boolean }) {
  const t = text[useLang()];
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className={`overflow-hidden ${sheet}`}>
      {tpl.preview_url ? (
        <Image src={tpl.preview_url} alt={t.alt(tpl.name)} fill draggable={false} loading={i < 4 ? "eager" : undefined} sizes={sizes} className="object-cover object-top" />
      ) : (
        // a template without a render (imported, not yet typeset) shows a page icon, not a page
        <div className="flex h-full w-full items-center justify-center bg-mist">
          <svg aria-hidden viewBox="0 0 24 24" className="size-8 text-ink/25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h9l4 4v14H6z" />
            <path d="M14 3v4h4M9 12h6M9 16h6" />
          </svg>
        </div>
      )}
      {mine && <Mine tpl={tpl} />}
      </div>
      <Link href={`/templates/${tpl.slug}`} onClick={(e) => onOpen(e, tpl)} aria-label={t.open(tpl.name)} className="absolute inset-0 rounded-[inherit]" />
      <div data-theme="light" className={`pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-1.5 justify-center gap-2 bg-gradient-to-t from-ink/[0.10] to-transparent p-3 pt-10 opacity-0 transition duration-300 ${ease} group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 pointer-coarse:translate-y-0 pointer-coarse:bg-none pointer-coarse:opacity-100 motion-reduce:translate-y-0`}>
        <span aria-hidden className="whitespace-nowrap rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-ink shadow-float pointer-coarse:hidden">
          {t.preview}
        </span>
        {templateOf(tpl.slug) && (
          // signed in, the drawer has the choices: a new resume in it, or one to switch
          <Link href={`/signup?template=${tpl.slug}`} onClick={(e) => hasSession() && onOpen(e, tpl)} className="pointer-events-auto whitespace-nowrap rounded-full bg-accent-deep px-4 py-2 text-[13px] font-medium text-white shadow-float transition hover:bg-accent-hover active:scale-[0.97]">
            {t.use}
          </Link>
        )}
      </div>
    </div>
  );
}

// one card in the grid: the page, its name, and one line of facts
export function Card({ tpl, i, onOpen, mine }: { tpl: Template; i: number; onOpen: Open; mine: boolean }) {
  const lang = useLang();
  const t = text[lang];
  const line = tags(tpl, lang);
  return (
    <li data-slug={tpl.slug} className="group">
      <Page tpl={tpl} i={i} onOpen={onOpen} mine={mine} sizes={sheetSizes.gallery} className={`aspect-[8.5/11] rounded-xl bg-white shadow-card transition duration-300 ${ease} group-hover:-translate-y-1 group-hover:shadow-float motion-reduce:group-hover:translate-y-0`} />
      <div className="mt-3.5 px-0.5">
        <h3 className="line-clamp-2 break-words text-[15px] font-medium leading-snug" title={tpl.name}>
          {tpl.name}
        </h3>
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-snug text-ink/70">
          {tpl.ats && <AtsMark />}
          {templateOf(tpl.slug) ? (
            <span className="text-accent-text">{t.ready}</span>
          ) : (
            line && <span>{line}</span>
          )}
        </div>
      </div>
    </li>
  );
}

