"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Select } from "@base-ui/react/select";
import { Popover } from "@base-ui/react/popover";
import { Switch } from "@base-ui/react/switch";
import { AnimatePresence, motion } from "motion/react";
import { useStill } from "@/components/site";
import { Warning, Check, X, CaretLeft, DotsThree, GitDiff, ClockCounterClockwise, Keyboard, ArrowClockwise, CaretDown as ChevronDown, DownloadSimple as Download, CircleNotch as LoaderCircle, Quotes as MessageSquareQuote, Sigma as Omega, SidebarSimple as PanelLeft, ArrowClockwise as Redo2, ArrowCounterClockwise as Undo2, WarningCircle } from "@/components/icons";
import { Group, Panel, Separator, usePanelRef } from "react-resizable-panels";
import { Mark } from "../logo";
import { Logo } from "./shared";
import { Viewer } from "../templates/viewer";
import type { Page } from "../templates/pdf";
import { Chat } from "../app/chat";
import type { Quote } from "../app/resume";
import type { ResumeContent } from "@/lib/api";
import { ApiError, say, toPdf } from "@/lib/api";
import { report } from "../usage";
import { master as masterCard, type Saved } from "./data";
import { justTailored, renameResume, useJobs, useExperiences, useMet, useResumes, useSkills, type ChatLog, type VersionSummary } from "./store";
import { asksFor, wordsOf } from "../home/gaps";
import { SheetBones } from "./[id]/skeleton";
import { buildBody, entriesOf as entriesIn, fold as foldDoc, startDoc, type Folded } from "./model";
import { Overlay, type Target } from "./overlay";
import { Content } from "./content";
import { Compare } from "./compare";
import { changesIn } from "./changes";
import { swap, type Edit } from "./edits";
import { copy, isLang, langs, tongue, type Lang } from "@/lib/i18n";
import { says } from "@/lib/utils";
import { useLang } from "../lang";
import { blank, fonts, inline, margins, projectBullets, sizes, strip, settle, styled, symbols, tidy, withBullet, withDoc, type Doc, type Setup } from "./tex";


const text = copy({
  en: {
    templateFont: "Template font",
    size: "Size",
    templateSize: "Template size",
    templateMargins: "Template margins",
    margins: (name: string, size: string) => `${name[0].toUpperCase()}${name.slice(1)} margins (${size})`,
    resumeName: "Resume name",
    rename: "Rename",
    setupOff: "shows only while the PDF is typeset as you write, and that is off",
    back: "Back to your resumes",
    masterTitle: "Master resume",
    savedUpdating: "Saved, updating the PDF",
    saved: "Saved",
    notSaved: "Not saved.",
    saving: "Saving…",
    updating: "Updating the PDF",
    masterHint: "Everything you've done · new resumes start from here",
    hint: "Click any text to change it. In a bullet, Enter adds one, ⌥↑ ⌥↓ move it, ⌘B bolds, ⌘J asks Rayume",
    says: (n: number, of: number) => `This resume says ${n} of the ${of} things the posting asks for.`,
    covered: "(covered)",
    pages: (n: number) => `Runs to ${n} pages`,
    download: "Download PDF",
    editing: "Editing",
    content: "Content",
    hideContent: "Hide the content panel",
    showContent: "Show the content panel",
    undo: "Undo",
    undoKey: "Undo (⌘Z)",
    redo: "Redo",
    redoKey: "Redo (⇧⌘Z)",
    font: "Font",
    typeSize: "Type size",
    marginsLabel: "Margins",
    language: "Language",
    translating: (to: string) => `Writing it in ${to}. The version you have stays in the history.`,
    bold: "Bold",
    italic: "Italic",
    underline: "Underline",
    withKey: (name: string, key: string) => `${name} (${key})`,
    bulletFirst: (name: string) => `${name}: click into a bullet first`,
    symbols: "Symbols",
    insertSymbol: "Insert a symbol",
    insert: (c: string) => `Insert ${c}`,
    askBullet: "Ask Rayume about this bullet (⌘J)",
    ask: "Ask Rayume",
    ownCopy: "This template keeps its own copy of the text, so changes made here don't reach its PDF.",
    handTex: "This version's layout was written in LaTeX by a connected assistant. Changing the page goes back to the template's layout.",
    stale: "Your master resume changed since this one was last edited.",
    rewriting: "Rewriting…",
    rewrite: "Rewrite from master",
    rewriteHint: "Rayume writes it again from your experience; this version stays in its history",
    openSettings: "Open in settings",
    cantTypeset: "Your master resume's PDF can't be typeset right now. Change it in the form: every new resume starts from it.",
    typesetting: "Typesetting your resume…",
    tooLong: "That's more than 500 characters. Ask for one change at a time.",
    unchanged: "Nothing on your resume changed.",
    about: (lines: string[]) => `About ${lines.length === 1 ? "this line" : "these lines"}: ${lines.map((l) => `"${l}"`).join(" ")}`,
    improve: "Rewrite it around its impact.",
    sendChat: "Send to chat",
    versions: "Versions",
    version: (n: number) => `Version ${n}`,
    current: "Current",
    restore: (n: number) => `Restore version ${n}`,
    restoreHint: "Puts it back on top as a new version. Nothing is lost.",
    shortcuts: "Keyboard shortcuts",
    keys: [["Click", "Change any text"], ["Enter", "New bullet"], ["⌥↑ ⌥↓", "Move a bullet"], ["⌘B", "Bold"], ["⌘J", "Ask Rayume"], ["⌘Z", "Undo"], ["⌘S", "Save now"]] as [string, string][],
    typesettingShort: "Typesetting",
    compare: "Compare",
    compareHint: "Compare with your master resume",
    changed: "What changed",
    more: "More options",
    form: "Edit as a form",
    history: "Version history",
    advanced: "Advanced mode",
    advancedHint: "Toolbar, content form and LaTeX code",
    formatting: "Format",
    backTo: "Back",
    closeForm: "Close the form",
    have: "You have these, but this resume doesn't say them",
    lack: "Not in your experience",
    slow: "Typesetting your last save on the server. This can take a minute.",
    lastSave: "Live preview is off: this is your last save",
    retry: "Try again",
    cantTitle: "Can't typeset right now",
    cantResume: "The typesetter isn't answering. Everything you change is still saved, and the page comes back when it does.",
  },
  "pt-BR": {
    templateFont: "Fonte do modelo",
    size: "Tamanho",
    templateSize: "Tamanho do modelo",
    templateMargins: "Margens do modelo",
    margins: (name: string, size: string) => `Margens ${({ narrow: "estreitas", normal: "normais", wide: "largas" } as Record<string, string>)[name] ?? name} (${size})`,
    resumeName: "Nome do currículo",
    rename: "Renomear",
    setupOff: "aparece só enquanto o PDF é diagramado conforme você escreve, e isso está desligado",
    back: "Voltar para seus currículos",
    masterTitle: "Currículo mestre",
    savedUpdating: "Salvo, atualizando o PDF",
    saved: "Salvo",
    notSaved: "Não salvo.",
    saving: "Salvando…",
    updating: "Atualizando o PDF",
    masterHint: "Tudo o que você já fez · os novos currículos começam daqui",
    hint: "Clique em qualquer texto para mudar. Num tópico, Enter cria outro, ⌥↑ ⌥↓ movem, ⌘B deixa em negrito, ⌘J pergunta ao Rayume",
    says: (n: number, of: number) => `Este currículo diz ${n} das ${of} coisas que a vaga pede.`,
    covered: "(coberto)",
    pages: (n: number) => `Passou para ${n} páginas`,
    download: "Baixar PDF",
    editing: "Edição",
    content: "Conteúdo",
    hideContent: "Esconder o painel de conteúdo",
    showContent: "Mostrar o painel de conteúdo",
    undo: "Desfazer",
    undoKey: "Desfazer (⌘Z)",
    redo: "Refazer",
    redoKey: "Refazer (⇧⌘Z)",
    font: "Fonte",
    typeSize: "Tamanho da letra",
    marginsLabel: "Margens",
    language: "Idioma",
    translating: (to: string) => `Escrevendo em ${to.toLowerCase()}. A versão atual fica no histórico.`,
    bold: "Negrito",
    italic: "Itálico",
    underline: "Sublinhado",
    withKey: (name: string, key: string) => `${name} (${key})`,
    bulletFirst: (name: string) => `${name}: clique em um tópico primeiro`,
    symbols: "Símbolos",
    insertSymbol: "Inserir um símbolo",
    insert: (c: string) => `Inserir ${c}`,
    askBullet: "Perguntar ao Rayume sobre este tópico (⌘J)",
    ask: "Perguntar ao Rayume",
    ownCopy: "Este modelo guarda a própria cópia do texto, então as mudanças feitas aqui não chegam ao PDF dele.",
    handTex: "O layout desta versão foi escrito em LaTeX por um assistente conectado. Mudar a página volta ao layout do modelo.",
    stale: "Seu currículo mestre mudou desde a última edição deste.",
    rewriting: "Reescrevendo…",
    rewrite: "Reescrever a partir do mestre",
    rewriteHint: "O Rayume escreve de novo a partir da sua experiência; esta versão fica no histórico",
    openSettings: "Abrir nas configurações",
    cantTypeset: "O PDF do seu currículo mestre não pode ser diagramado agora. Mude pelo formulário: todo currículo novo começa dele.",
    typesetting: "Diagramando seu currículo…",
    tooLong: "Isso passa de 500 caracteres. Peça uma mudança de cada vez.",
    unchanged: "Nada mudou no seu currículo.",
    about: (lines: string[]) => `Sobre ${lines.length === 1 ? "esta linha" : "estas linhas"}: ${lines.map((l) => `"${l}"`).join(" ")}`,
    improve: "Reescreva destacando o impacto.",
    sendChat: "Mandar para o chat",
    versions: "Versões",
    version: (n: number) => `Versão ${n}`,
    current: "Atual",
    restore: (n: number) => `Restaurar a versão ${n}`,
    restoreHint: "Ela volta ao topo como uma nova versão. Nada se perde.",
    shortcuts: "Atalhos de teclado",
    keys: [["Clique", "Mudar qualquer texto"], ["Enter", "Novo tópico"], ["⌥↑ ⌥↓", "Mover um tópico"], ["⌘B", "Negrito"], ["⌘J", "Perguntar ao Rayume"], ["⌘Z", "Desfazer"], ["⌘S", "Salvar agora"]] as [string, string][],
    typesettingShort: "Diagramando",
    compare: "Comparar",
    compareHint: "Comparar com o seu currículo mestre",
    changed: "O que mudou",
    more: "Mais opções",
    form: "Editar em formulário",
    history: "Histórico de versões",
    advanced: "Modo avançado",
    advancedHint: "Barra de ferramentas, formulário e código LaTeX",
    formatting: "Formatar",
    backTo: "Voltar",
    closeForm: "Fechar o formulário",
    have: "Você tem, mas este currículo não diz",
    lack: "Fora da sua experiência",
    slow: "Diagramando seu último salvo no servidor. Isso pode levar um minuto.",
    lastSave: "Prévia ao vivo desligada: este é o seu último salvo",
    retry: "Tentar de novo",
    cantTitle: "Não dá para diagramar agora",
    cantResume: "O diagramador não está respondendo. Tudo o que você muda continua salvo, e a página volta quando ele voltar.",
  },
});
type Text = (typeof text)["en"];
// toolbar buttons take the press without taking the caret out of the text
const tool = "grid size-8 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-95 disabled:pointer-events-none disabled:opacity-30 aria-pressed:bg-accent/10 aria-pressed:text-accent-text pointer-coarse:size-10";
// the hairline between the toolbar's groups
const rule = "mx-2 h-4 w-px shrink-0 bg-ink/10";
// the line between two panels: a hairline that lights up under the pointer, dragged to resize them
const handle = "w-px bg-ink/10 outline-none transition-colors data-[separator=hover]:bg-accent data-[separator=active]:bg-accent focus-visible:bg-accent";

// One of the document's settings in the toolbar (font, size, margins). "" is the template's own.
// why, when it's off, says so in its tooltip
function Pick({ label, value, items, disabled, why, onChange }: { label: string; value: string; items: { value: string; label: string }[]; disabled: boolean; why?: string; onChange: (v: string) => void }) {
  return (
    <Select.Root items={items} value={value} disabled={disabled} onValueChange={(v) => onChange(v ?? "")}>
      <Select.Trigger aria-label={label} title={disabled && why ? `${label}: ${why}` : label} className="flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] text-ink/75 transition hover:bg-ink/5 hover:text-ink data-disabled:pointer-events-none data-disabled:opacity-30 data-popup-open:bg-ink/5">
        <Select.Value />
        <Select.Icon>
          <ChevronDown aria-hidden className="size-3.5 text-ink/40" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-[70] outline-none">
          <Select.Popup className="min-w-(--anchor-width) origin-(--transform-origin) rounded-xl bg-surface p-1 shadow-float outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {items.map((i) => (
              <Select.Item key={i.value} value={i.value} className="flex cursor-default items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-[13px] outline-none select-none data-highlighted:bg-ink/5">
                <Select.ItemText>{i.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check aria-hidden className="size-3.5 text-accent-text" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
const fontItems = (t: Text) => [{ value: "", label: t.templateFont }, ...Object.entries(fonts).map(([value, f]) => ({ value, label: f.label }))];
const sizeItems = (t: Text) => [{ value: "", label: t.size }, ...sizes.map((value) => ({ value, label: `${value} pt` }))];
// each margin says its size: "Narrow" read as a narrow column of text looked like the opposite of what it does
const marginItems = (t: Text) => [{ value: "", label: t.templateMargins }, ...Object.entries(margins).map(([value, m]) => ({ value, label: t.margins(value, m.replace("in", " in")) }))];

// The document's look: its font, type size and margins, side by side in the toolbar or a row each in the menu
function Looks({ value, rows, t, onChange, ...off }: { value?: Setup; rows?: boolean; disabled: boolean; why?: string; t: Text; onChange: (s: Setup) => void }) {
  const picks = [
    { label: t.font, value: value?.font ?? "", items: fontItems(t), onChange: (font: string) => onChange({ font }) },
    { label: t.typeSize, value: value?.size ?? "", items: sizeItems(t), onChange: (size: string) => onChange({ size }) },
    { label: t.marginsLabel, value: value?.margin ?? "", items: marginItems(t), onChange: (margin: string) => onChange({ margin }) },
  ];
  return picks.map((p) =>
    rows ? (
      <div key={p.label} className="flex h-9 items-center justify-between gap-2 pl-2.5 text-[14px] pointer-coarse:h-11">
        <span>{p.label}</span>
        <Pick {...p} items={p.label === t.typeSize ? [{ value: "", label: t.templateSize }, ...p.items.slice(1)] : p.items} {...off} />
      </div>
    ) : (
      <Pick key={p.label} {...p} {...off} />
    ),
  );
}

// The resume's name, renamed where it's shown, as a document's is: Enter or a click away keeps it, Esc puts the
// old one back, and an emptied name keeps the old one. Keyed by the name, so a rename elsewhere shows here.
function Title({ r }: { r: Saved }) {
  const [name, setText] = useState(r.title);
  const t = text[useLang()];
  const done = () => (name.trim() && name.trim() !== r.title ? renameResume(r.id, name.trim().slice(0, 200)).catch(() => setText(r.title)) : setText(r.title));
  return (
    <input
      value={name}
      aria-label={t.resumeName}
      title={t.rename}
      onChange={(e) => setText(e.target.value)}
      onBlur={done}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        if (e.key === "Escape") setText(r.title);
        // a frame later, so the blur saves the name as reset, not as typed
        const el = e.currentTarget;
        requestAnimationFrame(() => el.blur());
      }}
      // as wide as the name, not the bar: a pill around it, tall enough for its descenders
      className={`font-heading block h-8 max-w-full min-w-[4ch] truncate rounded-full bg-transparent px-2 text-xl leading-8 tracking-[-0.01em] outline-none transition [field-sizing:content] hover:ring-1 hover:ring-ink/15 focus:bg-surface focus:ring-2 focus:ring-accent-text`}
    />
  );
}

// a popover opening from its trigger: scale from 0.96 and fade, as menus do
const popup = "origin-(--transform-origin) rounded-2xl bg-surface p-1.5 shadow-float outline-none transition-[scale,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0";

type History = { current: number; list: () => Promise<VersionSummary[]>; restore: (n: number) => Promise<void> };

// The resume's history: every version, newest first, fetched when it opens. Picking an older one puts it back on
// top as a new version (restore), and the page reopens on it; typing not saved yet is saved first.
function VersionList({ list, restore, flush, t }: History & { flush: () => void; t: Text }) {
  const lang = useLang();
  const [items, setItems] = useState<VersionSummary[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number>();
  const when = (iso: string) => new Date(iso).toLocaleString(lang, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  useEffect(() => {
    list().then(setItems, (e) => setError(say(e)));
    // once, as it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (n: number) => {
    flush();
    setBusy(n);
    restore(n).catch((e) => {
      setError(say(e));
      setBusy(undefined);
    });
  };
  return (
    <>
      <div className="max-h-[50vh] overflow-y-auto">
        {!items && !error && (
          <div aria-hidden className="grid gap-1 p-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-mist motion-reduce:animate-none" />
            ))}
          </div>
        )}
        {items && (
          <ul className="grid gap-px">
            {items.map((v, i) => (
              <li key={v.version} className="animate-in fade-in slide-in-from-top-0.5 fill-mode-both duration-200" style={{ animationDelay: `${Math.min(i, 8) * 25}ms` }}>
                <button
                  type="button"
                  disabled={i === 0 || busy !== undefined}
                  onClick={() => pick(v.version)}
                  aria-label={i === 0 ? `${t.version(v.version)}, ${t.current}` : t.restore(v.version)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] transition hover:bg-ink/[0.04] disabled:hover:bg-transparent [&:disabled:not([aria-busy])]:cursor-default"
                  aria-busy={busy === v.version || undefined}
                >
                  <span className="w-6 tabular-nums text-ink/70">v{v.version}</span>
                  <span className="min-w-0 flex-1 truncate">{when(v.created_at)}</span>
                  {i === 0 ? (
                    <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[12px] text-ink/70">{t.current}</span>
                  ) : busy === v.version ? (
                    <LoaderCircle aria-hidden className="size-3.5 animate-spin text-ink/50 motion-reduce:animate-none" />
                  ) : (
                    <ArrowClockwise aria-hidden className="size-3.5 -scale-x-100 text-ink/40" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="px-2.5 py-2 text-[13px] text-error-text">{error}</p>}
      </div>
      <p className="mt-1 border-t border-ink/10 px-2.5 pb-1 pt-2 text-[12px] leading-snug text-ink/70">{t.restoreHint}</p>
    </>
  );
}

// The history from the bar, in advanced mode; the ••• menu has the same list
function Versions(p: History & { flush: () => void; t: Text }) {
  const { current, t } = p;
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`${t.versions}: ${t.version(current)}`}
        className="inline-flex size-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-[13px] text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] data-popup-open:bg-ink/[0.05] data-popup-open:text-ink md:w-auto md:px-3 pointer-coarse:size-11 md:pointer-coarse:w-auto"
      >
        <ClockCounterClockwise aria-hidden className="size-4" />
        <span className="tabular-nums max-md:hidden">v{current}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end" className="z-[70] outline-none">
          <Popover.Popup className={`${popup} w-72`}>
            <Popover.Title className="px-2.5 pb-1 pt-1.5 text-[13px] font-medium">{t.versions}</Popover.Title>
            <VersionList {...p} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// The editing keys, on one card behind the toolbar's last button or in the ••• menu, instead of a line of them
// under the title
const Keys = ({ t }: { t: Text }) => (
  <dl className="mt-2 grid gap-1.5">
    {t.keys.map(([k, what]) => (
      <div key={k} className="flex items-center justify-between gap-3 text-[13px]">
        <dt className="text-ink/70">{what}</dt>
        <dd>
          <kbd className="whitespace-nowrap rounded-md bg-ink/[0.05] px-1.5 py-0.5 font-sans text-[12px] font-medium text-ink/80">{k}</kbd>
        </dd>
      </div>
    ))}
  </dl>
);
function Shortcuts({ t }: { t: Text }) {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label={t.shortcuts} title={t.shortcuts} className={`${tool} ml-auto data-popup-open:bg-ink/[0.05] data-popup-open:text-ink max-sm:hidden`}>
        <Keyboard aria-hidden className="size-[18px]" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end" className="z-[70] outline-none">
          <Popover.Popup className={`${popup} w-64 p-3`}>
            <Popover.Title className="text-[13px] font-medium">{t.shortcuts}</Popover.Title>
            <Keys t={t} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// Everything the simple editor keeps out of the way, behind ••• at the end of the bar: the content form, the page's
// look, the history, the keys, and the advanced mode, which puts them all on screen. On a phone, Compare too.
function Menu({ t, form, compare, language, style, versions, flush, advanced }: { t: Text; form: { on: boolean; toggle: () => void }; compare?: { label: string; on: boolean; toggle: () => void }; language?: { value: string; busy: boolean; pick: (to: Lang) => void }; style: ReactNode; versions?: History; flush: () => void; advanced: { on: boolean; set: (on: boolean) => void } }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"versions" | "keys" | null>(null);
  const row = "flex min-h-10 w-full items-center gap-3 rounded-xl px-2.5 text-left text-[14px] transition hover:bg-ink/[0.05] active:bg-ink/[0.07] pointer-coarse:min-h-11";
  const icon = "size-[18px] shrink-0 text-ink/70";
  const pick = (f: () => void) => () => (setOpen(false), f());
  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setView(null);
      }}
    >
      <Popover.Trigger aria-label={t.more} title={t.more} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-95 data-popup-open:bg-ink/[0.05] data-popup-open:text-ink pointer-coarse:size-11">
        <DotsThree aria-hidden weight="bold" className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end" collisionPadding={8} className="z-[70] outline-none">
          <Popover.Popup aria-label={t.more} className={`${popup} w-72`}>
            {view ? (
              <div key={view} className="animate-in fade-in slide-in-from-right-2 duration-200 motion-reduce:animate-none">
                <button type="button" autoFocus onClick={() => setView(null)} aria-label={`${t.backTo}: ${view === "versions" ? t.versions : t.shortcuts}`} className={`${row} mb-1 font-medium`}>
                  <CaretLeft aria-hidden className="size-4 shrink-0 text-ink/70" />
                  {view === "versions" ? t.versions : t.shortcuts}
                </button>
                {view === "versions" && versions ? (
                  <VersionList {...versions} flush={flush} t={t} />
                ) : (
                  <div className="px-2.5 pb-2">
                    <Keys t={t} />
                  </div>
                )}
              </div>
            ) : (
              <>
                {compare && (
                  <button type="button" aria-pressed={compare.on} onClick={pick(compare.toggle)} className={`${row} sm:hidden`}>
                    <GitDiff aria-hidden className={icon} />
                    {compare.label}
                  </button>
                )}
                <button type="button" aria-pressed={form.on} onClick={pick(form.toggle)} className={row}>
                  <PanelLeft aria-hidden className={icon} />
                  <span className="flex-1">{t.form}</span>
                  {form.on && <Check aria-hidden className="size-4 text-accent-text" />}
                </button>
                {versions && (
                  <button type="button" onClick={() => setView("versions")} className={row}>
                    <ClockCounterClockwise aria-hidden className={icon} />
                    <span className="flex-1">{t.history}</span>
                    <span className="text-[13px] tabular-nums text-ink/70">v{versions.current}</span>
                  </button>
                )}
                <button type="button" onClick={() => setView("keys")} className={`${row} pointer-coarse:hidden`}>
                  <Keyboard aria-hidden className={icon} />
                  {t.shortcuts}
                </button>
                <div className="mt-1.5 border-t border-ink/10 pt-1.5">
                  {language && (
                    <div className="flex h-9 items-center justify-between gap-2 pl-2.5 text-[14px] pointer-coarse:h-11">
                      <span>{t.language}</span>
                      <Pick
                        label={t.language}
                        value={language.value}
                        items={[...new Set([language.value, ...langs])].map((value) => ({ value, label: tongue(value) }))}
                        disabled={language.busy}
                        onChange={(to) => isLang(to) && to !== language.value && pick(() => language.pick(to))()}
                      />
                    </div>
                  )}
                  {style}
                </div>
                <label className="mt-1.5 flex cursor-pointer items-center gap-3 border-t border-ink/10 px-2.5 pb-1.5 pt-3 max-lg:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px]">{t.advanced}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-ink/70">{t.advancedHint}</span>
                  </span>
                  <Switch.Root checked={advanced.on} onCheckedChange={advanced.set} aria-label={t.advanced} className="relative flex h-6 w-10 shrink-0 cursor-pointer rounded-full bg-ink/15 p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text data-checked:bg-accent-deep motion-reduce:transition-none">
                    <Switch.Thumb className="size-5 rounded-full bg-white shadow-card transition-transform duration-200 ease-out data-checked:translate-x-4 motion-reduce:transition-none" />
                  </Switch.Root>
                </label>
              </>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

// What the canvas says when no page can be typeset: the sheet's outline, quiet, with why and a way to try again
function Cant({ t, isMaster, onRetry }: { t: Text; isMaster: boolean; onRetry: () => void }) {
  return (
    <div className="relative h-fit w-full max-w-[620px]">
      <div aria-hidden className="aspect-[8.5/11] w-full rounded-[3px] border border-dashed border-ink/15 bg-surface/50" />
      <div className="absolute inset-x-0 top-[18%] mx-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl bg-surface p-6 shadow-float">
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-warning/12">
          <WarningCircle className="size-5 text-warning" />
        </span>
        <h2 className="font-heading mt-4 max-w-[20ch] text-[22px] leading-tight tracking-[-0.01em]">{t.cantTitle}</h2>
        <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-ink/70">{isMaster ? t.cantTypeset : t.cantResume}</p>
        <button type="button" onClick={onRetry} className="mt-5 inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-accent-deep px-4 text-[14px] font-medium text-white transition hover:-translate-y-px hover:bg-accent-hover active:scale-[0.98] pointer-coarse:h-11">
          <ArrowClockwise aria-hidden className="size-4" />
          {t.retry}
        </button>
      </div>
    </div>
  );
}

// The text on each resume's pages as last drawn, kept across the editor reopening on a new version, so the page
// a chat change wrote can light up what it changed: the lines it doesn't share with the page before it
const seen = new Map<string, string[]>();
// the resumes being compared with the master, for the same reopening
const compared = new Set<string>();

type Frame = { body: string; entries: ReturnType<typeof entriesIn>; originals: { id: string; text: string }[] };
const frames = new WeakMap<ResumeContent, Frame>();
function frameOf(c: ResumeContent): Frame {
  const known = frames.get(c);
  if (known) return known;
  const entries = entriesIn(c);
  const made = { body: buildBody(c), entries, originals: entries.flatMap((e) => e.bullets) };
  frames.set(c, made);
  return made;
}
const ADVANCED = "rayume:advanced-editor";

const key = (t: Target | null) => (!t ? "" : t.kind === "run" ? `run:${t.key}` : `${t.kind}:${t.id}`);

// A resume's own page (/resumes/[id]): the templates' PDF/Code viewer across the width, with Rayume's chat in a
// panel on the right that folds away, under a bar with the way back, the title and the download.
// You write on the PDF itself (overlay.tsx): any text, bullets included; Enter splits a bullet into a new one,
// Backspace in an empty bullet removes it. Each change goes into the document (tex.ts), laid over the LaTeX body
// written from the content the page opened with (model.ts), and the PDF is typeset again with every change, in
// well under a second, by the compile sandbox (POST /renders/live).
// When it can't (none configured, or it's down), the page is the API's render of the last saved
// version, fetched again after each save, and edits not in it yet are drawn over it; font, size and margins,
// which that render doesn't have, are then off.
// Left of the page is the content as a form (content.tsx), right of it the chat; both are panels that resize
// and fold away (the bar's Rayume button folds the chat). The page is shown at its real size, as a document's
// is, fitted to the width on opening and then kept whatever the panels do (pdf.tsx). It opens simple: the page and
// the chat, undo and redo once there's something to undo, bold, italic, underline, symbols and Ask Rayume while a
// bullet is being written, and the rest in the ••• menu (Menu). Advanced mode, kept on the device, puts it all on
// screen: a toolbar under the bar, the content form and Code. Compare (compare.tsx) swaps the page for its diff
// from the master.
// ⌘Z and ⇧⌘Z step through the changes, each change is saved (save: a new version, or the master's experiences,
// from model.ts's fold), Code shows the whole LaTeX with them written in, and the bar says when the resume no
// longer fits on one page.
// The name in the bar renames the resume where it stands, and says beside it when changes are saved, once.
// ⌘S saves at once, and typing not saved yet is saved when the tab is hidden or closed or the editor left,
// so nothing typed is lost to the pause before a save. In a bullet on the page ⌥↑ ⌥↓ move it, as in the form.
// Text selected in the PDF or the code gets a "Send to chat" button, which quotes it in the composer (opening
// the chat if it's folded); Ask Rayume (⌘J) does the same with the bullet the caret is in, no selecting
// needed. What's sent to Rayume is a change asked for in words (POST /resumes/{id}/changes): typing not saved yet
// is saved first, so the AI edits what's on screen, and the page then opens on the version it wrote (ask). The
// Master Resume has no chat: it's facts, changed by hand.
// The font, size and margins are saved with each version. A version whose LaTeX was written by hand (by an
// assistant over MCP: content.tex) is typeset as written until the first change, which goes back to the template.
// shortcut: edits made in Code and rendered there aren't part of the document, so the next edit on the page
// typesets over them; save them as content.tex (as the MCP tool edit_resume_latex does) when Code gets a Save.
// On the Master Resume (everything you've done) changes are what every new resume starts from; on any other
// resume they're that resume's alone. One the master has changed since gets a bar offering to rewrite it from
// the master (regenerate), and one tailored to a job shows the job's keywords, each marked by whether the
// resume says it.
export function Editor({
  r,
  base,
  template,
  save: persistTo,
  pdf,
  regenerate,
  translate,
  ask,
  log,
  chatOpen,
  versions,
  flash: retypeset,
}: {
  r: Saved;
  // the content the page opened with: every edit is laid over it, and every save folds them out of it
  base: ResumeContent;
  template: string;
  // writes what the page now says; resolves to the saved version, when there is one
  save: (f: Folded) => Promise<number | void>;
  // the API's PDF of a saved version (none for the master, which isn't a resume row)
  pdf?: (version?: number) => Promise<string>;
  // rewrites the resume from the master with the AI; the page then opens on the new version
  regenerate?: () => Promise<void>;
  // the resume in its other language, as a new version the page then opens on; unset on the master
  translate?: (to: Lang) => Promise<void>;
  // a change asked for in words, written by the AI as a new version that the page then opens on; unset on the master
  // resolves with Rayume's reply when nothing changed (no new version to open, so the chat shows it)
  ask?: (message: string) => Promise<string | void>;
  // the resume's chat so far (GET /chat), shown at the top of this one
  log?: ChatLog;
  // the chat starts open even on a narrow screen: the page reopened on the version a message asked for
  chatOpen?: boolean;
  // the resume's history (none on the master): listed in the bar, an older one restored as a new version
  versions?: History;
  // the page opened on a version the chat asked for: what it changed lights up once, when it's typeset
  flash?: boolean;
}) {
  const isMaster = r.id === masterCard.id;
  const lang = useLang();
  const t = text[lang];
  const job = useJobs()?.find((p) => p.id === r.job);
  const master = useResumes()?.[0] ?? masterCard;
  // the body and the entries a document's edits are laid over (see save): what the page opened with, or what a line put
  // back in What changed left
  const frame = (d: Doc) => frameOf(d.base ?? base);
  const [start] = useState(() => startDoc(base));
  // a target's text in a document: what was written, or what the PDF started with
  const textIn = (d: Doc, t: Target, draft = "") => {
    if (t.kind === "run") return d.runs[t.key] ?? t.key.slice(t.key.indexOf(":") + 1);
    const added = d.added.find((a) => a.id === t.id);
    if (added) return added.text;
    if (t.kind === "new") return draft;
    return d.bullets[t.id] ?? [...frame(d).originals, ...projectBullets(d)].find((b) => b.id === t.id)?.text ?? "";
  };
  const [jobOpen, setJobOpen] = useState(false);
  // the panels either side of the page: the content form and the chat. Both fold away, from their buttons or
  // by dragging them shut; on a narrow screen they start folded
  const [wide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const left = usePanelRef();
  const right = usePanelRef();
  // Advanced mode, kept on the device: the toolbar, the content form and Code all on screen, on a wide one. Without
  // it the page is alone with the chat, the writing tools come up while a bullet is being written, and the rest is
  // in the ••• menu. The master, which has no chat beside it, opens with its form either way.
  const [picked, setAdvanced] = useState(() => {
    try {
      return localStorage.getItem(ADVANCED) === "on";
    } catch {
      return false;
    }
  });
  const advanced = picked && wide;
  const [leftOpen, setLeftOpen] = useState(wide && (advanced || isMaster));
  const [openForm] = useState(leftOpen);
  const switchMode = (on: boolean) => {
    setAdvanced(on);
    try {
      localStorage.setItem(ADVANCED, on ? "on" : "off");
    } catch {}
    if (on !== leftOpen && !isMaster) fold(left);
  };
  // the page swapped for what it changed from the master; a change asked for in the chat reopens the page, still so
  const [comparing, setComparing] = useState(() => (!!retypeset && compared.has(r.id)) || (justTailored.has(r.id) && changesIn(base).length > 0));
  useEffect(() => void justTailored.delete(r.id), [r.id]);
  // whether a tailoring left a record of what it did, which Compare then opens on
  const tailored = changesIn(base).length > 0;
  const compare = () => {
    flush.current();
    setComparing(!comparing);
    if (comparing) compared.delete(r.id);
    else compared.add(r.id);
  };
  const [chat, setChat] = useState(!!ask && (wide || !!chatOpen));
  // a fold from a button slides: the panels' flex-grow eases for its length (a drag follows the pointer instead)
  const [easing, setEasing] = useState(false);
  // On a narrow screen a panel takes the whole width, over the page, one at a time: beside a page it left
  // the page no room, so it never opened at all.
  const fold = (p: typeof left) => {
    const other = p === left ? right : left;
    if (!wide && p.current?.isCollapsed()) other.current?.collapse();
    setEasing(true);
    timers.current.push(window.setTimeout(() => setEasing(false), 320));
    return p.current?.isCollapsed() ? p.current.expand() : p.current?.collapse();
  };
  // the symbols menu under the toolbar
  const [sym, setSym] = useState(false);
  // set once a render fails: the PDF can't be typeset here, so the page is the API's render of the last save
  const [offline, setOffline] = useState(false);
  // set when not even the API's render of the last save came back: there's no page to show at all
  const [noPdf, setNoPdf] = useState(false);
  const still = useStill();
  // the newest page asked for, so a retry after "busy" never typesets over a newer one
  const wanted = useRef<Doc | null>(null);
  const away = useRef(false);
  // what saving says: "" saved (or nothing to save yet), "saving", or what went wrong
  const [saving, setSaving] = useState("");
  // quotes on their way to the chat's composer, which takes them from here
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [pick, setPick] = useState<{ text: string; x: number; y: number } | null>(null);
  // what's being written, where the click was (for the caret), where the caret starts in a split-off bullet,
  // and that bullet's text until it's saved
  const [editing, setEditing] = useState<Target | null>(null);
  const [editAt, setEditAt] = useState<{ x: number; y: number }>();
  const [editStart, setEditStart] = useState<number>();
  const [fresh, setFresh] = useState("");
  // what's typed so far in the field being edited and where the caret is, so the field survives the page
  // being swapped underneath
  const [live, setLive] = useState<{ key: string; text: string; at: number } | null>(null);
  // the document as written, and as the PDF on screen has it; the difference is drawn over the page
  const [doc, setDoc] = useState<Doc>(start);
  const { body, originals } = frame(doc);
  // the version's hand-written LaTeX, shown until the first change (which saves the page as the template's again)
  const hand = useRef(base.tex ?? null);
  const [handShown, setHandShown] = useState(base.tex ?? null);
  const whole = (d: Doc) => hand.current ?? inline(styled(template, d.setup, d.lang), withDoc(frame(d).body, d, frame(d).originals));
  const [inPdf, setInPdf] = useState<Doc>(blank);
  const past = useRef<Doc[]>([]);
  const future = useRef<Doc[]>([]);
  // how many steps there are to undo and redo, for the toolbar
  const [steps, setSteps] = useState([0, 0]);
  const [src, setSrc] = useState<string>();
  const [busy, setBusy] = useState(false);
  // whether the caret is in bold or italic text, for the toolbar
  const [fmt, setFmt] = useState({ bold: false, italic: false, underline: false });
  const [pages, setPages] = useState(1);
  // what a render that just landed contains, until its pages are drawn; and which render is the latest
  const landing = useRef<Doc | null>(null);
  // whether a render is in flight, and the newest one asked for meanwhile
  const flight = useRef<{ busy: boolean; next: Doc | null }>({ busy: false, next: null });
  const view = useRef<HTMLDivElement>(null);
  // where the pointer last was over the viewer: a textarea can't say where its selected text is on screen
  const pointer = useRef({ x: 0, y: 0 });
  // true while a drag is selecting: the button waits for the release, or it covers text the drag is heading to
  const dragging = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // the live text, while it's for the field being edited
  const mine = live && live.key === key(editing) ? live : null;
  // typing the document doesn't have yet
  const dirty = !!editing && !!mine && tidy(mine.text) !== tidy(textIn(doc, editing, fresh));

  // The API's PDF of a saved version, swapped in once it's typeset: what the page shows off the dev server.
  // The newest asked for wins; one that lands after a newer one was asked for is dropped.
  const asked = useRef(0);
  const typeset = (d: Doc, version?: number) => {
    if (!pdf) return;
    const n = ++asked.current;
    setBusy(true);
    pdf(version)
      .then((url) => {
        if (n !== asked.current) return URL.revokeObjectURL(url);
        landing.current = d;
        setSrc(url);
      })
      .catch(() => n === asked.current && setNoPdf(true))
      .finally(() => n === asked.current && setBusy(false));
  };
  // the whole document as LaTeX, typeset into a PDF by the sandbox
  const compile = (tex: string) => toPdf(r.template, tex);
  // typesets the LaTeX with the document's changes; the newest render wins if several overlap
  // One render at a time: what's asked for meanwhile waits, the newest replacing anything older, and goes as
  // soon as the page in flight lands. The typesetter never works on a page that's already out of date.
  // "Busy" (429: the user's rate or the sandbox's slots) tries the same page again a second later, unless a newer
  // one was asked for; a page that can't be typeset as written (422) keeps the last PDF, with the edits drawn
  // over it. Any other failure (no sandbox, or it's down) turns to the API's renders of the saved versions.
  const render = async (next: Doc) => {
    if (away.current) return;
    wanted.current = next;
    if (flight.current.busy) return void (flight.current.next = next);
    flight.current.busy = true;
    setBusy(true);
    let again = false;
    try {
      const url = await compile(whole(next));
      landing.current = next;
      setSrc(url);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : undefined;
      if (status === 429) again = true;
      else if (status !== 422) {
        away.current = true;
        setOffline(true);
        // the page as last saved; with no save yet, as it opened
        typeset(saved.current.doc, saved.current.version);
      }
    } finally {
      flight.current.busy = false;
      const queued = flight.current.next;
      flight.current.next = null;
      if (queued && !away.current) render(queued);
      // a newer page asked for meanwhile has its own render, which keeps the status until it lands
      else if (again && !away.current) timers.current.push(window.setTimeout(() => wanted.current === next && render(next), 1000));
      else setBusy(false);
    }
  };
  // the typesetter tried again after it failed: the live preview first, as on opening
  const retry = () => {
    away.current = false;
    setOffline(false);
    setNoPdf(false);
    render(doc);
  };
  // Saves one at a time, the newest waiting for the one in flight; each is the whole page (fold) as a new
  // version, so a save that fails is made good by the next. Off the dev server each save fetches its PDF.
  // error: what the last save that failed said, until one succeeds
  const folded = (d: Doc) => foldDoc(d.base ?? base, frame(d).body, d);
  const saved = useRef<{ doc: Doc; version?: number; busy: boolean; next: Doc | null; error?: string }>({ doc: start, busy: false, next: null });
  const persist = async (d: Doc) => {
    const q = saved.current;
    if (q.busy) return void (q.next = d);
    q.busy = true;
    setSaving("saving");
    try {
      const version = await persistTo(folded(d));
      q.doc = d;
      q.version = version ?? undefined;
      q.error = undefined;
      setSaving("");
      if (away.current) typeset(d, q.version);
    } catch (e) {
      q.error = say(e);
      setSaving(q.error);
    } finally {
      q.busy = false;
      const next = q.next;
      q.next = null;
      if (next) persist(next);
    }
  };
  const change = (next: Doc) => {
    hand.current = null;
    setHandShown(null);
    past.current.push(doc);
    future.current = [];
    setSteps([past.current.length, 0]);
    setDoc(next);
    persist(next);
    render(next);
  };
  // a line put back, or done again, in What changed: the content it gives is what the next edits are laid over
  const swapped = (edit: Edit, undo: boolean) => {
    const next = swap(folded(doc).content, edit, undo);
    if (next) change({ ...startDoc(next), base: next });
    return !!next;
  };
  const step = (back: boolean) => {
    const to = (back ? past : future).current.pop();
    if (!to) return;
    (back ? future : past).current.push(doc);
    setSteps([past.current.length, future.current.length]);
    setEditing(null);
    setDoc(to);
    persist(to);
    render(to);
  };
  // only bullets take bold and italic: any other run is matched back to the LaTeX by its whole text
  const rich = !!editing && editing.kind !== "run";
  // the new pages are on screen: what the render held is now in the PDF
  const [flash, setFlash] = useState<Record<number, string[]>>({});
  const flashed = useRef(new Set<number>());
  // the page as it was before this version opened
  const [prior] = useState(() => seen.get(r.id));
  const drawn = (page: Page) => {
    setPages(page.of);
    const lines = page.spans.map((x) => x.text.trim()).filter((x) => x.length > 1 && x !== "•");
    const before = prior;
    if (retypeset && before && !flashed.current.has(page.n)) {
      flashed.current.add(page.n);
      const was = new Set(before);
      const changed = lines.filter((l) => !was.has(l));
      // a whole page that changed is a new layout, not a change to point at
      if (changed.length && changed.length < lines.length * 0.6) {
        setFlash((f) => ({ ...f, [page.n]: changed }));
        timers.current.push(window.setTimeout(() => setFlash((f) => ({ ...f, [page.n]: [] })), 2600));
      }
    }
    seen.set(r.id, page.n === 1 ? lines : [...(seen.get(r.id) ?? []), ...lines]);
    if (!landing.current) return;
    setInPdf(landing.current);
    landing.current = null;
  };

  // the page is typeset as it opens
  useEffect(() => {
    queueMicrotask(() => render(doc));
    // once, on opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onChange = () => {
      const [bold, italic, underline] = ["bold", "italic", "underline"].map((c) => document.queryCommandState(c));
      setFmt((f) => (f.bold === bold && f.italic === italic && f.underline === underline ? f : { bold, italic, underline }));
      if (dragging.current) return setPick(null);
      let text = "";
      let { x, y } = pointer.current;
      // the code editor (CodeMirror, contenteditable too) keeps the DOM selection in step with its own; the
      // text being written on the page isn't a source of quotes
      {
        const sel = document.getSelection();
        const writing = (sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement)?.closest("[contenteditable]:not(#tpl-code)");
        if (sel && !sel.isCollapsed && !writing && view.current?.contains(sel.anchorNode)) {
          text = sel.toString();
          const r = sel.getRangeAt(0).getBoundingClientRect();
          x = r.left + r.width / 2;
          y = r.top;
        }
      }
      // without the PDF's line breaks and bullet marks
      text = text.replace(/\s+/g, " ").replace(/^[•\s]+/, "").trim();
      setPick(text.length >= 3 ? { text, x, y } : null);
    };
    const onUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      onChange();
    };
    document.addEventListener("selectionchange", onChange);
    document.addEventListener("pointerup", onUp);
    return () => {
      document.removeEventListener("selectionchange", onChange);
      document.removeEventListener("pointerup", onUp);
    };
  }, []);

  // the entries as a document has them, added bullets in place and deleted ones gone: as the PDF on screen has
  // them, what the overlay finds on the page; as written, where a moved bullet goes
  const entriesOf = (d: Doc) => {
  const after = (id: string): { id: string; text: string }[] =>
    d.added
      .filter((a) => a.after === id)
      .reverse()
      .flatMap((a) => [...(a.text ? [{ id: a.id, text: a.text }] : []), ...after(a.id)]);
  const added = (d.projects ?? []).map((p) => ({
    type: "project" as const,
    organization: "",
    start: "",
    end: null,
    hard_skills: [],
    soft_skills: [],
    id: p.id,
    title: d.runs[`0:${p.title}`] ?? p.title,
    bullets: p.bullets.map((text, i) => ({ id: `${p.id}-${i}`, text })),
  }));
  // jobs added from the form, like the body's own; the body's taken off the resume aren't on the page
  const jobs = (d.jobs ?? []).map((j) => ({
    type: "professional" as const,
    start: j.start,
    end: j.end,
    hard_skills: [],
    soft_skills: [],
    id: j.id,
    title: j.title,
    organization: d.runs[`0:${j.organization}`] ?? j.organization,
    bullets: j.bullets.map((text, i) => ({ id: `${j.id}-${i}`, text })),
  }));
  const { entries } = frame(d);
  const listed = entries.filter((e) => e.type === "professional" && !e.section);
  const own = entries.filter((e) => !d.hidden?.includes(`exp-${listed.indexOf(e)}`));
  return [...added, ...jobs, ...own].map((e) => ({
    ...e,
    bullets: e.bullets.flatMap((b) => {
      // bare text: the page is matched on what it says, not on what's bold
      const text = strip(d.bullets[b.id] ?? b.text);
      return [...(text ? [{ ...b, text }] : []), ...after(b.id).map((a) => ({ ...b, ...a, text: strip(a.text) }))];
    }),
  }));
  };
  const shown = entriesOf(inPdf);
  const pending = {
    bullets: [...frame(inPdf).originals.map((b) => b.id), ...projectBullets(inPdf).map((b) => b.id), ...inPdf.added.map((a) => a.id)].filter((id) => textIn(doc, { kind: "bullet", id }) !== textIn(inPdf, { kind: "bullet", id })),
    runs: Object.keys({ ...doc.runs, ...inPdf.runs }).filter((k) => doc.runs[k] !== inPdf.runs[k]),
    added: doc.added.filter((a) => a.text && !inPdf.added.some((b) => b.id === a.id)),
  };
  const edit = (t: Target, at?: { x: number; y: number }, start?: number) => {
    if (frame(inPdf) !== frame(doc)) return; // the page still shows the lines as they were before one was put back
    setLive(null);
    setEditAt(at);
    setEditStart(start);
    setEditing(t);
  };
  // a blur commits a tick late (inplace.tsx), when another edit may have started: it ends only its own
  // a new bullet the document doesn't have yet
  const unsaved = (t: Target): t is Target & { kind: "new" } => t.kind === "new" && !doc.added.some((a) => a.id === t.id);
  // the document with what's written in a field, or null when that changes nothing; settled moves a job whose
  // dates were written to its place by date (a save does, a live preview doesn't: half a date would send it last)
  const edited = (t: Target, raw: string, settled = true): Doc | null => {
    const text = tidy(raw);
    if (unsaved(t)) return text ? { ...doc, added: [...doc.added, { id: t.id, after: t.after, text }] } : null;
    if (text === textIn(doc, t)) return null;
    if (t.kind === "run") {
      const next = { ...doc, runs: { ...doc.runs, [t.key]: text } };
      return text ? (settled ? settle(body, next, next) : next) : null;
    }
    return withBullet(doc, t.id, text);
  };
  const save = (t: Target, raw: string) => {
    const next = edited(t, raw);
    if (next) change(next);
  };
  const commit = (t: Target, raw: string) => {
    setEditing((cur) => (key(cur) === key(t) ? null : cur));
    save(t, raw);
  };
  // Writing typesets as you type: each keystroke asks for the page with it (render keeps one in flight), the
  // field and its caret staying where they are over the new page. A pause saves what's there, as a document
  // does, so an undo step is a burst of typing, not a letter; that save typesets the same text, which the
  // render route already has. Never an empty bullet, which would delete it.
  useEffect(() => {
    if (!editing || !dirty || !tidy(mine!.text)) return;
    const live = edited(editing, mine!.text, false);
    if (live) render(live);
    const id = window.setTimeout(() => save(editing, mine!.text), 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts with each keystroke
  }, [mine?.text]);
  // typing not saved yet is saved before the pause would when the tab is hidden or closed or the editor left,
  // and on ⌘S: a reload within the pause used to lose it
  const flush = useRef(() => {});
  useEffect(() => {
    flush.current = () => editing && dirty && tidy(mine!.text) && save(editing, mine!.text);
  });
  useEffect(() => {
    const on = () => flush.current();
    window.addEventListener("pagehide", on);
    document.addEventListener("visibilitychange", on);
    return () => {
      window.removeEventListener("pagehide", on);
      document.removeEventListener("visibilitychange", on);
      on();
    };
  }, []);
  // a quote into the chat's composer, opening the chat if it's folded
  const send = (q: Quote) => {
    // the same text twice would be one chip answered twice
    setQuotes((qs) => (qs.some((x) => x.text === q.text) ? qs : [...qs, q]));
    if (!chat) fold(right);
  };
  // Ask Rayume: the bullet the caret is in, as it reads now, without selecting it first; typing not saved yet
  // is saved first, before the composer takes the focus
  const askAbout = () => {
    const t = editing;
    if (!ask || !t || t.kind === "run") return;
    const text = strip(tidy(mine?.text ?? textIn(doc, t, fresh)));
    if (!text) return;
    flush.current();
    send({ text });
  };

  // ⌘Z / Ctrl+Z undoes a change and ⇧ redoes it, unless a text field has the keys for its own undo; ⌘S saves
  // now instead of opening the browser's save dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        return void flush.current();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j" && rich) {
        e.preventDefault();
        return askAbout();
      }
      const field = (e.target as Element).closest("input, textarea, [contenteditable]:not([contenteditable=false])");
      // a field on the page keeps the keys only while it holds typing that isn't saved yet
      if ((field && (!editing || dirty)) || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      step(!e.shiftKey);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    document.title = `${r.title} · Rayume`;
  }, [r.title]);
  const setup = (s: Setup) => change({ ...doc, setup: { ...doc.setup, ...s } });
  // one history, as a document has: the field's own for typing not saved yet, the document's otherwise
  const history = (back: boolean) => (dirty ? document.execCommand(back ? "undo" : "redo") : step(back));
  // Enter: the text before the caret stays, the rest starts a new bullet under it, the caret at its start
  const split = (before: string, rest: string) => {
    const t = editing;
    if (!t || t.kind === "run") return;
    const id = `new-${Date.now()}`;
    const kept = tidy(before);
    const next = unsaved(t) ? (kept ? { ...doc, added: [...doc.added, { id: t.id, after: t.after, text: kept }] } : doc) : withBullet(doc, t.id, kept);
    if (next !== doc && kept !== textIn(doc, t)) change(next);
    setFresh(tidy(rest));
    setLive(null);
    setEditAt(undefined);
    setEditStart(0);
    setEditing({ kind: "new", id, after: t.kind === "new" && !kept ? t.after : t.id });
  };
  // Backspace in an empty bullet removes it
  const remove = () => {
    const t = editing;
    setEditing(null);
    setLive(null);
    if (t?.kind === "bullet") change(withBullet(doc, t.id, ""));
  };
  // ⌥↑ / ⌥↓: the bullet trades places with the one above or below in its entry, the caret going with it at the
  // same place. As in the form (content.tsx's onMove, and its shortcut: about a bold label), the texts swap,
  // since the page matches bullets by their place; unlike the form's, they keep their bold and italic, and
  // typing not saved yet goes with them. One change, so one undo puts both back.
  const move = (up: boolean, typed: string, at: number) => {
    const t = editing;
    if (!t || t.kind === "run" || unsaved(t) || !tidy(typed)) return false;
    const list = entriesOf(doc).find((e) => e.bullets.some((b) => b.id === t.id))?.bullets ?? [];
    const i = list.findIndex((b) => b.id === t.id);
    const to = i < 0 ? undefined : list[i + (up ? -1 : 1)];
    if (!to) return false;
    // a bullet added since the PDF was typeset is written on the page as a new one
    const a = doc.added.find((x) => x.id === to.id);
    const there: Target = a && !inPdf.added.some((x) => x.id === a.id) ? { kind: "new", id: a.id, after: a.after } : { kind: "bullet", id: to.id };
    change(withBullet(withBullet(doc, t.id, textIn(doc, there)), to.id, tidy(typed)));
    setLive(null);
    setEditAt(undefined);
    setEditStart(at);
    setEditing(there);
    return true;
  };

  // the AI edits the current version on the server: typing not saved yet and the saves in flight land first
  const landed = async () => {
    flush.current();
    while (saved.current.busy || saved.current.next) await new Promise((ok) => setTimeout(ok, 100));
  };
  // What's sent goes to the API as one change in words, the quoted lines leading it; the new version replaces the
  // page (ask), so a success says nothing here, unless nothing changed and the reply is all there is. A failure is Rayume's line, and nothing changed.
  const reply = async (typed: string, sent: Quote[]) => {
    const message = [sent.length ? t.about(sent.map((q) => q.text)) : "", typed || (sent.length ? t.improve : "")].filter(Boolean).join("\n");
    if (message.length > 500) return t.tooLong;
    await landed();
    // what's on screen isn't on the server, and the new version would drop it
    if (saved.current.error) return `${saved.current.error} ${t.unchanged}`;
    try {
      return (await ask!(message)) ?? "";
    } catch (e) {
      return `${say(e)} ${t.unchanged}`;
    }
  };

  // the resume's LaTeX with its changes; a job's keyword counts as said when the text has it
  const latex = withDoc(body, doc, originals);
  const keywords = job?.keywords;
  const covered = useMemo(() => {
    const said = latex.replace(/\\([#&%$_])/g, "$1");
    return keywords?.filter((k) => says(said, k)) ?? [];
  }, [latex, keywords]);
  // the rest of them: the ones your experience has, which this resume could say, then the ones it doesn't
  const { met } = useMet(jobOpen || comparing ? job : undefined);
  // the first tool or practice the job asks for that you were checked for and don't show: one answer would make this resume stronger
  const { data: skills } = useSkills();
  const listed = useExperiences();
  const written = useMemo(() => (listed ? wordsOf(listed) : undefined), [listed]);
  const lacks = comparing && job && written !== undefined ? job.keywords.filter((k) => !met.has(k) && !covered.includes(k)).flatMap((k) => (skills ?? []).filter((s) => asksFor(s) && Object.values(s.names).some((n) => n.toLowerCase() === k.toLowerCase()) && !Object.values(s.names).some((n) => says(written, n))))[0] : undefined;
  const hint = lacks && job ? { skill: lacks.names[lang], href: `/home?${new URLSearchParams({ ask: lacks.public_id, job: job.id })}` } : undefined;
  const have = keywords?.filter((k) => !covered.includes(k) && met.has(k)) ?? [];
  const lack = keywords?.filter((k) => !covered.includes(k) && !met.has(k)) ?? [];
  // Every template sets the shared content (resumes/body.tex) in its own style. One added with its own copy of
  // the text, which the document's changes can't reach, says so
  const wired = template.includes("\\input{body}");
  // the master has no saved render, so with the live preview off its font, size and margins can't show
  const setupOff = offline && isMaster ? t.setupOff : undefined;
  const stale = wired && !isMaster && !!regenerate && master.updated > r.updated;
  const failed = !!saving && saving !== "saving";
  // no page and none coming: the typesetter is down, and there's no saved render to show instead
  const cant = (offline && !pdf) || noPdf;
  const [rewriting, setRewriting] = useState(false);
  const rewrite = () => {
    setRewriting(true);
    regenerate!().catch((e) => {
      setSaving(say(e));
      setRewriting(false);
    });
  };
  const [translating, setTranslating] = useState<Lang>();
  const speak = async (to: Lang) => {
    setTranslating(to);
    try {
      await landed();
      if (saved.current.error) return setTranslating(undefined); // the bar already says what didn't save
      await translate!(to);
    } catch (e) {
      setSaving(say(e));
      setTranslating(undefined);
    }
  };
  // the PDF as typeset here when it is (dev), else the API's render of the saved version; the master has only the first
  const download = async () => {
    try {
      const url = !offline && src ? src : pdf ? await pdf(saved.current.version) : src;
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = `${r.title}.pdf`;
      a.click();
      if (!isMaster) report({ name: "resume.downloaded", resume_id: r.id });
    } catch (e) {
      setSaving(say(e));
    }
  };

  const look = { value: doc.setup, disabled: !wired || !!setupOff, why: setupOff, onChange: setup, t };
  const undoRedo = (
    <>
        <button type="button" aria-label={t.undo} title={t.undoKey} disabled={!dirty && !steps[0]} onClick={() => history(true)} className={tool}>
          <Undo2 aria-hidden className="size-4" />
        </button>
        <button type="button" aria-label={t.redo} title={t.redoKey} disabled={!dirty && !steps[1]} onClick={() => history(false)} className={tool}>
          <Redo2 aria-hidden className="size-4" />
        </button>
    </>
  );
  // what a bullet takes while the caret is in it
  const writing = (
    <>
        <button type="button" aria-label={t.bold} title={rich ? t.withKey(t.bold, "⌘B") : t.bulletFirst(t.bold)} aria-pressed={rich && fmt.bold} disabled={!rich} onClick={() => document.execCommand("bold")} className={`${tool} font-heading text-[17px] font-bold`}>
          B
        </button>
        <button type="button" aria-label={t.italic} title={rich ? t.withKey(t.italic, "⌘I") : t.bulletFirst(t.italic)} aria-pressed={rich && fmt.italic} disabled={!rich} onClick={() => document.execCommand("italic")} className={`${tool} font-heading text-[17px] italic`}>
          I
        </button>
        <button type="button" aria-label={t.underline} title={rich ? t.withKey(t.underline, "⌘U") : t.bulletFirst(t.underline)} aria-pressed={rich && fmt.underline} disabled={!rich} onClick={() => document.execCommand("underline")} className={`${tool} font-heading text-[17px] underline underline-offset-2`}>
          U
        </button>
        <div className="relative">
          <button type="button" aria-label={t.symbols} title={rich ? t.insertSymbol : t.bulletFirst(t.symbols)} aria-expanded={rich && sym} disabled={!rich} onClick={() => setSym((o) => !o)} className={tool}>
            <Omega aria-hidden className="size-4" />
          </button>
          {/* plain buttons, not a menu: a menu would take the caret out of the text the symbol goes into */}
          {rich && sym && (
            <div className={`absolute z-40 flex gap-0.5 rounded-xl ${advanced ? "left-0 top-full mt-1.5 origin-top-left" : "bottom-full left-1/2 mb-2.5 origin-bottom -translate-x-1/2"} bg-surface p-1 shadow-float transition duration-150 ease-out starting:scale-[0.96] starting:opacity-0`}>
              {symbols.map((c) => (
                <button key={c} type="button" aria-label={t.insert(c)} onClick={() => document.execCommand("insertText", false, c)} className={`${tool} font-heading text-[15px]`}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        {ask && (
          <>
            <span aria-hidden className={`${rule} max-sm:hidden`} />
            <button
              type="button"
              title={rich ? t.askBullet : t.bulletFirst(t.ask)}
              disabled={!rich}
              onClick={askAbout}
              className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-accent-text transition hover:bg-accent/10 active:scale-[0.97] disabled:pointer-events-none disabled:text-ink/30 max-sm:w-8 max-sm:justify-center max-sm:px-0 pointer-coarse:h-10 max-sm:pointer-coarse:w-10"
            >
              <MessageSquareQuote aria-hidden className="size-4 shrink-0" />
              <span className="max-sm:sr-only">{t.ask}</span>
            </button>
          </>
        )}
    </>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ink/10 bg-paper px-2.5 sm:gap-3 sm:px-4">
        <Link href="/resumes" aria-label={t.back} title={t.back} className="grid size-9 shrink-0 place-items-center rounded-full text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink active:scale-95 pointer-coarse:size-11">
          <CaretLeft aria-hidden className="size-[18px]" />
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {/* the pill's inset is the heading's, not the field's: a field's negative margin made the heading
              shrink-wrap it 8px short, and max-w-full then clipped the name to that */}
          <h1 className="-ml-2 min-w-0">
            {isMaster ? <span className="font-heading block truncate px-2 text-[20px] leading-8 tracking-[-0.01em]">{t.masterTitle}</span> : <Title key={r.title} r={r} />}
          </h1>
          {/* Saved once, by the name, as a document says it. Saving is the document catching up with the typing;
              typesetting the PDF after it isn't, so the word stays and only its icon turns. A phone shows the icon */}
          <span
            role="status"
            title={failed ? saving : dirty || saving ? undefined : busy ? t.savedUpdating : steps[0] ? t.saved : undefined}
            className={`flex shrink-0 items-center gap-1.5 text-[13px] ${failed ? "text-error-text" : "text-ink/70"}`}
          >
            {failed ? <WarningCircle aria-hidden className="size-4 shrink-0 text-error" /> : null}
            {failed ? (
              <span className="max-w-64 truncate">
                {t.notSaved} {saving}
              </span>
            ) : (
              (dirty || saving || steps[0] > 0 || busy) && (
                <>
                  {dirty || saving || busy ? (
                    <LoaderCircle aria-hidden className="size-3.5 animate-spin text-ink/50 motion-reduce:animate-none" />
                  ) : (
                    <Check aria-hidden weight="bold" className="size-3.5 text-success animate-in fade-in zoom-in-75 duration-200" />
                  )}
                  <span className="max-sm:sr-only">{dirty || saving ? t.saving : steps[0] ? t.saved : t.updating}</span>
                </>
              )
            )}
          </span>
          {isMaster && <p className="hidden min-w-0 truncate border-l border-ink/10 pl-3 text-[13px] text-ink/70 xl:block">{t.masterHint}</p>}
        </div>
        {!advanced && !comparing && (steps[0] > 0 || steps[1] > 0 || dirty) && (
          <div role="group" aria-label={t.editing} onMouseDown={(e) => e.preventDefault()} className="flex shrink-0 animate-in fade-in duration-200 max-sm:hidden">
            {undoRedo}
          </div>
        )}
        {job && (
          <div className="relative shrink-0 max-sm:hidden">
            <button
              type="button"
              aria-expanded={jobOpen}
              onClick={() => setJobOpen((o) => !o)}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-surface pl-1.5 pr-3 text-[13px] shadow-card transition hover:-translate-y-px active:scale-[0.98] aria-expanded:bg-mist pointer-coarse:h-11"
            >
              <Logo p={job} className="size-[22px]" />
              <span className="hidden max-w-48 truncate lg:inline">
                {job.company} · {job.title}
              </span>
              <span className="tabular-nums text-ink/70">
                {covered.length}/{job.keywords.length}
              </span>
            </button>
            {jobOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100dvh-5rem)] w-80 origin-top-right overflow-y-auto rounded-2xl bg-surface p-4 shadow-float transition duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] starting:scale-[0.96] starting:opacity-0 max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto">
                <p className="text-[14px] font-medium">
                  {job.company} · {job.title}
                </p>
                <p className="mt-1 max-w-[44ch] text-[13px] leading-snug text-ink/70">{t.says(covered.length, job.keywords.length)}</p>
                {([["", covered, "bg-success/[0.12] text-success-text"], [t.have, have, "bg-accent/10 text-accent-text"], [t.lack, lack, "bg-ink/[0.05] text-ink/70"]] as const)
                  .filter(([, list]) => list.length)
                  .map(([head, list, look]) => (
                    <div key={head} className="mt-3">
                      {head && <p className="mb-1.5 text-[12px] text-ink/70">{head}</p>}
                      <ul className="flex flex-wrap gap-1.5">
                        {list.map((k) => (
                          <li key={k} className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-medium ${look}`}>
                            {!head && <Check aria-hidden weight="bold" className="size-3 shrink-0" />}
                            {k}
                            {!head && <span className="sr-only">{t.covered}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
        {pages > 1 && (
          <span role="status" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-warning/12 px-3 py-1.5 text-[13px] font-medium text-warning-text max-md:hidden">
            <Warning aria-hidden className="size-4 text-warning" />
            {t.pages(pages)}
          </span>
        )}
        {!isMaster && (
          <button
            type="button"
            aria-pressed={comparing}
            onClick={compare}
            aria-label={tailored ? t.changed : t.compareHint}
            title={tailored ? t.changed : t.compareHint}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-medium text-ink/75 transition hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] aria-pressed:bg-accent/10 aria-pressed:text-accent-text max-sm:hidden pointer-coarse:h-11"
          >
            <GitDiff aria-hidden className="size-4" />
            <span className="max-xl:hidden">{tailored ? t.changed : t.compare}</span>
          </button>
        )}
        {versions && advanced && <Versions {...versions} t={t} flush={() => flush.current()} />}
        {/* on a phone too, as an icon: the PDF is what the resume is for */}
        <button
          type="button"
          onClick={download}
          disabled={!pdf && !src}
          aria-label={t.download}
          title={t.download}
          className="inline-flex size-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-surface text-[13px] font-medium text-ink shadow-card transition hover:-translate-y-px active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:px-3.5 pointer-coarse:size-11 sm:pointer-coarse:w-auto"
        >
          <Download aria-hidden className="size-4" />
          <span className="max-sm:hidden">{t.download}</span>
        </button>
        {ask && (
          <button
            type="button"
            aria-pressed={chat}
            onClick={() => fold(right)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition active:scale-[0.98] pointer-coarse:h-11 ${chat ? "bg-ink text-on-ink hover:bg-ink/85" : "bg-surface text-ink shadow-card hover:-translate-y-px"}`}
          >
            <Mark className="h-3.5 w-auto" />
            Rayume
          </button>
        )}
        <Menu
          t={t}
          form={{ on: leftOpen, toggle: () => fold(left) }}
          compare={isMaster ? undefined : { label: tailored ? t.changed : t.compareHint, on: comparing, toggle: compare }}
          language={translate && { value: base.language ?? "en", busy: !!translating, pick: speak }}
          style={<Looks {...look} rows />}
          versions={versions}
          flush={() => flush.current()}
          advanced={{ on: advanced, set: switchMode }}
        />
      </header>
      {advanced && !comparing && (
      <div role="toolbar" aria-label={t.editing} onMouseDown={(e) => e.preventDefault()} className="flex h-11 shrink-0 items-center gap-0.5 border-b border-ink/10 bg-paper px-2.5 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none sm:px-4">
        <button type="button" aria-label={t.content} title={leftOpen ? t.hideContent : t.showContent} aria-pressed={leftOpen} onClick={() => fold(left)} className={tool}>
          <PanelLeft aria-hidden className="size-[18px]" />
        </button>
        <span aria-hidden className={rule} />
        {undoRedo}
        <span aria-hidden className={rule} />
        <Looks {...look} />
        <span aria-hidden className={rule} />
        {writing}
        <Shortcuts t={t} />
      </div>
      )}
      {!wired && (
        <div role="status" className="shrink-0 border-b border-ink/10 bg-mist px-4 py-2 text-sm text-ink/75">
          {t.ownCopy}
        </div>
      )}
      {handShown && (
        <div role="status" className="shrink-0 border-b border-ink/10 bg-mist px-4 py-2 text-sm text-ink/75">
          {t.handTex}
        </div>
      )}
      {translating && (
        <div role="status" className="flex shrink-0 animate-in items-center gap-2 border-b border-ink/10 bg-mist px-4 py-2 text-sm text-ink/75 fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
          <LoaderCircle aria-hidden className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
          {t.translating(tongue(translating))}
        </div>
      )}
      {stale && !translating && (
        <div role="status" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink/10 bg-mist px-4 py-2 text-sm">
          <span className="text-ink/75">{t.stale}</span>
          <button type="button" disabled={rewriting} onClick={rewrite} className="font-medium text-accent-text disabled:opacity-50">
            {rewriting ? t.rewriting : t.rewrite}
          </button>
          <span className="text-xs text-ink/65">{t.rewriteHint}</span>
        </div>
      )}
      <Group orientation="horizontal" className={`min-h-0 flex-1 ${easing ? "*:data-panel:transition-[flex-grow] *:data-panel:duration-300 *:data-panel:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:*:data-panel:transition-none" : ""}`}>
        <Panel id="content" panelRef={left} collapsible collapsedSize={0} defaultSize={openForm ? 320 : 0} minSize={wide ? 260 : "100"} maxSize={wide ? 480 : "100"} groupResizeBehavior="preserve-pixel-size" onResize={(size) => setLeftOpen(size.inPixels > 1)} className="h-full overflow-hidden bg-surface">
          {/* a folded panel has no width for its content to wrap in: it's hidden rather than left to spill, and
              while it slides it keeps its least width, clipped, instead of rewrapping at every step */}
          <div hidden={!leftOpen && !easing} className="flex h-full min-w-[260px] flex-col *:last:min-h-0 *:last:flex-1 [&[hidden]]:hidden">
          {/* without the toolbar's button, the form closes from here */}
          {!advanced && (
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-ink/10 pl-4 pr-2 text-[14px] font-medium">
              {t.content}
              <button type="button" aria-label={t.closeForm} title={t.closeForm} onClick={() => fold(left)} className={tool}>
                <X aria-hidden className="size-4" />
              </button>
            </div>
          )}
          {/* the master's content is your experience: settings edits the same, from outside any resume */}
          <Content body={body} originals={originals} doc={doc} change={change} preview={render} undo settings={isMaster ? { href: "/settings/experience", label: t.openSettings } : undefined} />
          </div>
        </Panel>
        <Separator className={handle} />
        <Panel id="page" minSize={wide ? 280 : 0} className="flex h-full flex-col">
            <div
              ref={view}
              onPointerDown={() => (dragging.current = true)}
              onPointerMove={(e) => (pointer.current = { x: e.clientX, y: e.clientY })}
              onScrollCapture={() => setPick(null)}
              // min-h-0 down to the viewer: otherwise Code grows to the whole LaTeX and pushes Preview off the panel
              className="flex min-h-0 min-w-0 flex-1 flex-col *:min-h-0"
            >
              {/* the page arrives over its bones, crossfading; the bones stay until the first PDF is drawn */}
              <div className="relative flex min-h-0 flex-1 flex-col">
                <AnimatePresence>
                  {comparing && (
                    <motion.div key="compare" initial={{ opacity: 0, y: still ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 z-20 overflow-y-auto bg-shallows">
                      <Compare content={folded(doc).content} asked={hint} onSwap={swapped} onClose={compare} />
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* the writing tools, over the page's foot while a bullet is being written; they take the press
                    without taking the caret out of it */}
                <AnimatePresence>
                  {!advanced && !comparing && rich && (
                    <motion.div
                      key="format"
                      role="toolbar"
                      aria-label={t.formatting}
                      onMouseDown={(e) => e.preventDefault()}
                      initial={{ opacity: 0, y: still ? 0 : 12, x: "-50%" }}
                      animate={{ opacity: 1, y: 0, x: "-50%" }}
                      exit={{ opacity: 0, y: still ? 0 : 8, x: "-50%" }}
                      transition={{ duration: still ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute bottom-18 left-1/2 z-10 flex items-center gap-0.5 rounded-full bg-surface p-1 shadow-float"
                    >
                      {writing}
                    </motion.div>
                  )}
                </AnimatePresence>
                {src && (
                  <motion.div inert={comparing} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: still ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }} className="flex min-h-0 flex-1 flex-col">
                  <Viewer
                    file={r.template}
                    plain={!advanced}
                    name={r.title}
                    tex={handShown ?? inline(styled(template, doc.setup, doc.lang), latex)}
                    src={src}
                    compile={offline ? undefined : (tex) => compile(tex)}
                    overlay={(page) => (
                      <Overlay
                        page={page}
                        entries={shown}
                        pending={pending}
                        editing={editing}
                        editAt={mine ? undefined : editAt}
                        editStart={mine ? mine.at : editStart}
                        runKeys={inPdf.runs}
                        text={(t) => (mine && key(t) === mine.key ? mine.text : textIn(doc, t, fresh))}
                        busy={busy}
                        onEdit={edit}
                        onCommit={commit}
                        onSplit={split}
                        onRemove={remove}
                        onMove={move}
                        onLive={(text, at) => setLive({ key: key(editing), text, at })}
                        onDrawn={drawn}
                        flash={flash[page.n]}
                      />
                    )}
                  />
                  </motion.div>
                )}
                <AnimatePresence>
                  {!src && (
                    <motion.div key="bones" exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.35 }} className="absolute inset-0 z-[5] flex justify-center overflow-hidden bg-shallows px-4 pt-16 sm:px-8">
                      {cant ? (
                        <Cant t={t} isMaster={isMaster} onRetry={retry} />
                      ) : (
                        <div className="relative h-fit w-full max-w-[620px]">
                          <SheetBones />
                          <p role="status" className="mt-4 flex items-center justify-center gap-2 text-[13px] text-ink/70">
                            <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
                            {offline ? t.slow : t.typesetting}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* over the page, top left (PDF and Code sit top right): typesetting, or why the page is the last save */}
                <AnimatePresence>
                  {src && !comparing && (busy || offline) && (
                    <motion.div
                      key={busy ? "busy" : "offline"}
                      initial={{ opacity: 0, y: -4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, transition: { duration: still ? 0 : 0.25, delay: still ? 0 : 0.15 } }}
                      transition={{ duration: still ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="glass absolute left-3 top-3 z-10 flex h-9 items-center gap-2 rounded-full pl-3 pr-1.5 text-[13px] text-ink/80 sm:left-4 sm:top-4"
                    >
                      {busy ? (
                        <span role="status" className="flex items-center gap-2 pr-2">
                          <span aria-hidden className="relative flex size-2">
                            <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:animate-none" />
                            <span className="relative size-2 rounded-full bg-accent" />
                          </span>
                          {t.typesettingShort}
                        </span>
                      ) : (
                        <>
                          <WarningCircle aria-hidden className="size-4 shrink-0 text-warning" />
                          <span className="max-w-[30ch] truncate max-sm:max-w-[18ch]">{t.lastSave}</span>
                          <button type="button" onClick={retry} className="whitespace-nowrap rounded-full px-2.5 py-1 font-medium text-accent-text transition hover:bg-accent/10 active:scale-[0.97]">
                            {t.retry}
                          </button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
        </Panel>
        {ask && <Separator className={handle} />}
        {ask && (
        <Panel id="chat" panelRef={right} collapsible collapsedSize={0} defaultSize={wide ? 400 : chatOpen ? "100" : 0} minSize={wide ? 300 : "100"} maxSize={wide ? 560 : "100"} groupResizeBehavior="preserve-pixel-size" onResize={(size) => setChat(size.inPixels > 1)} className="h-full overflow-hidden bg-surface">
            <aside hidden={!chat && !easing} className="flex h-full min-w-[300px] flex-col">
              <div className="min-h-0 flex-1">
                {/* the chat seeds its messages once, so it waits for the log: starting again would lose what's typed */}
                {log ? (
                  <Chat log={log} reply={reply} quotes={quotes} takeQuotes={() => setQuotes([])} name={base.profile.name.split(" ")[0]} />
                ) : (
                  <div aria-hidden className="flex h-full flex-col justify-end p-4">
                    <div className="h-24 animate-pulse rounded-2xl bg-mist motion-reduce:animate-none" />
                  </div>
                )}
              </div>
            </aside>
        </Panel>
        )}
      </Group>
          {pick && ask && (
            <button
              type="button"
              // keep the selection alive while the button takes the click
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                send({ text: pick.text });
                document.getSelection()?.removeAllRanges();
                setPick(null);
              }}
              style={{ left: pick.x, top: Math.max(8, pick.y - 44) }}
              className="fixed z-[60] inline-flex -translate-x-1/2 items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink shadow-float transition duration-150 ease-out hover:bg-mist starting:translate-y-1 starting:opacity-0 pointer-coarse:py-2.5"
            >
              <MessageSquareQuote aria-hidden className="size-4 text-accent-text" />
              {t.sendChat}
            </button>
          )}
    </div>
  );
}
