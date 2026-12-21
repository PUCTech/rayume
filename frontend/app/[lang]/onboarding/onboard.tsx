"use client";

import { useEffect, useRef, useState, type CSSProperties, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { FileArrowUp, CircleNotch } from "@/components/icons";
import { buttonClass } from "@/components/site";
import { importCv, listExperiences } from "@/lib/experiences";
import { reducedMotion } from "@/lib/motion";
import { FieldError, input } from "../(auth)/form";
import { Mark } from "../logo";
import { LangSwitch } from "../lang-switch";
import { Desk } from "./desk";
import { explain, useSlow } from "./shell";
import { clearOnboarding, markOnboarded, readOnboarding, saveOnboarding } from "./store";
import { copy, pageLang } from "@/lib/i18n";
import { useLang } from "../lang";

const text = copy({
  en: {
    tooBig: "That file is over 5 MB. Try a smaller PDF, or paste the text.",
    notPdf: "That isn't a PDF. Export your CV as a PDF, or paste the text.",
    noText: "We couldn't find any text in that PDF (a scan, maybe). Paste the text instead.",
    unreadable: "We couldn't read that PDF. Paste the text instead.",
    title: "Hand Rayume your CV",
    lead: "It comes back as a typeset resume in about ten seconds. Then Rayume asks about anything it left out.",
    drop: "Drop your CV here",
    choose: "Choose a PDF",
    pasteFile: "or paste a copied file",
    letGo: "Let go",
    readingPdf: "Reading the PDF…",
    pages: (n: number) => `${n} ${n === 1 ? "page" : "pages"} read on this device`,
    paste: "Or paste it, or write a few lines",
    placeholder: "Your CV, or a few lines: where you study, what you built, any job",
    go: "Set my resume",
    later: "Finish later",
    reading: "Reading your CV",
    phases: ["Reading your CV", "Finding your jobs, projects and schools", "Pulling out your skills"],
    seconds: "A few seconds. Nothing is saved until it's done.",
    slow: "Taking longer than usual: the AI is busy right now, and Rayume keeps trying.",
  },
  "pt-BR": {
    tooBig: "Esse arquivo tem mais de 5 MB. Tente um PDF menor, ou cole o texto.",
    notPdf: "Isso não é um PDF. Exporte seu CV como PDF, ou cole o texto.",
    noText: "Não encontramos texto nesse PDF (talvez seja uma digitalização). Cole o texto.",
    unreadable: "Não conseguimos ler esse PDF. Cole o texto.",
    title: "Entregue seu CV ao Rayume",
    lead: "Ele volta diagramado como currículo em uns dez segundos. Depois o Rayume pergunta o que ficou de fora.",
    drop: "Solte seu CV aqui",
    choose: "Escolher um PDF",
    pasteFile: "ou cole um arquivo copiado",
    letGo: "Pode soltar",
    readingPdf: "Lendo o PDF…",
    pages: (n: number) => `${n} ${n === 1 ? "página lida" : "páginas lidas"} neste dispositivo`,
    paste: "Ou cole, ou escreva algumas linhas",
    placeholder: "Seu CV, ou algumas linhas: onde você estuda, o que construiu, algum emprego",
    go: "Montar meu currículo",
    later: "Terminar depois",
    reading: "Lendo seu CV",
    phases: ["Lendo seu CV", "Encontrando seus empregos, projetos e estudos", "Separando suas habilidades"],
    seconds: "Alguns segundos. Nada é salvo até terminar.",
    slow: "Demorando mais que o normal: a IA está ocupada agora, e o Rayume continua tentando.",
  },
});

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;
const MAX_CHARS = 20000;

// The PDF is read here, in the browser, and only its text is kept: nothing is uploaded. Checked by its
// bytes, not its name, and capped in size and pages so a hostile file can't hang the tab for long.
async function pdfText(file: File) {
  const t = text[pageLang()];
  if (file.size > MAX_BYTES) throw new Error(t.tooBig);
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== "%PDF-") throw new Error(t.notPdf);
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  const pages = Math.min(doc.numPages, MAX_PAGES);
  let found = "";
  for (let i = 1; i <= pages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    for (const it of items) if ("str" in it) found += it.str + (it.hasEOL ? "\n" : "");
    found += "\n\n";
  }
  await task.destroy();
  found = found
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!found) throw new Error(t.noText);
  return { text: found.slice(0, MAX_CHARS), pages };
}

type Stage = "start" | "drop" | "reading" | "desk";

// The one onboarding page. First the CV, as a PDF dropped on the page, pasted, or a few lines (all of it goes
// through POST /experiences/import); while it's read, its own lines pass under a band; then the desk (desk.tsx),
// where the resume is set and Rayume asks about the rest. The page itself carries over between the three: where
// the browser has View Transitions it moves and grows from one place to the next (it's named ob-sheet in each).
// Someone with experience already (a reload, or a second visit) opens on the desk.
export function Onboard({ tex }: { tex: Record<string, string> }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("start");
  const [cv, setCv] = useState(() => readOnboarding().cv);
  const [error, setError] = useState("");

  useEffect(() => {
    // written already (a reload after it was saved): onboarding is over
    if (readOnboarding().resume) {
      clearOnboarding();
      markOnboarded().then(() => router.replace("/resumes"));
      return;
    }
    listExperiences().then(
      (list) => setStage(list.length ? "desk" : "drop"),
      () => setStage("drop"),
    );
  }, [router]);

  const move = (next: Stage) => {
    if (reducedMotion() || !document.startViewTransition) return setStage(next);
    document.startViewTransition(() => flushSync(() => setStage(next)));
  };

  const read = async () => {
    const said = cv.trim();
    if (!said) return;
    saveOnboarding({ cv: said });
    setError("");
    move("reading");
    try {
      // imported already (a reload): never twice, it would duplicate the entries
      if (readOnboarding().imported !== said) {
        await importCv(said);
        saveOnboarding({ imported: said });
      }
      move("desk");
    } catch (e) {
      setError(explain(e));
      move("drop");
    }
  };

  if (stage === "desk") return <Desk tex={tex} />;
  return <Frame>{stage === "reading" ? <Reading cv={cv} /> : <Drop cv={cv} setCv={setCv} error={error} onRead={read} ready={stage === "drop"} />}</Frame>;
}

// the bar on top of the first screen: the mark and the way out
function Frame({ children }: { children: ReactNode }) {
  const t = text[useLang()];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
        <span className="flex items-center gap-2">
          <Mark className="h-6 w-auto text-ink" />
          <span className={`${GeistSerifRegular.className} text-[21px] leading-none`}>Rayume</span>
        </span>
        <div className="flex items-center gap-2">
          <LangSwitch className="text-[13px] text-ink/70 max-sm:hidden" />
          <Link href="/resumes" className="-mr-2 grid h-11 place-items-center rounded-full px-3 text-[14px] font-medium text-ink/70 transition hover:bg-ink/[0.05] hover:text-ink">
            {t.later}
          </Link>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-8 px-5 pt-4 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:content-center lg:items-center lg:gap-16 lg:pb-20 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        {children}
      </main>
    </div>
  );
}

// the page itself: a white sheet, a little crooked on the desk until something lands on it
const sheet = "relative overflow-hidden rounded-[3px] bg-white shadow-float [view-transition-name:ob-sheet]";

function Drop({ cv, setCv, error: failed, onRead, ready }: { cv: string; setCv: (s: string) => void; error: string; onRead: () => void; ready: boolean }) {
  const t = text[useLang()];
  const [file, setFile] = useState<{ name: string; pages: number } | null>(null);
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  const take = async (f: File | undefined) => {
    if (!f) return;
    setReading(true);
    setError("");
    try {
      const read = await pdfText(f);
      setCv(read.text);
      setFile({ name: f.name, pages: read.pages });
    } catch (e) {
      setError(e instanceof Error && !e.name.endsWith("Exception") ? e.message : t.unreadable);
    }
    setReading(false);
  };

  // a file dragged anywhere over the window: the page straightens up for it, and a drop anywhere lands on it
  useEffect(() => {
    let depth = 0;
    const enter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      depth++;
      setOver(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setOver(false);
    };
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setOver(false);
      take(e.dataTransfer?.files[0]);
    };
    // a file copied in Finder or Explorer and pasted (⌘V / Ctrl+V) anywhere, the text box included, lands the same way
    const paste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files[0];
      if (!f) return;
      e.preventDefault();
      take(f);
    };
    addEventListener("paste", paste);
    addEventListener("dragenter", enter);
    addEventListener("dragleave", leave);
    addEventListener("dragover", over);
    addEventListener("drop", drop);
    return () => {
      removeEventListener("paste", paste);
      removeEventListener("dragenter", enter);
      removeEventListener("dragleave", leave);
      removeEventListener("dragover", over);
      removeEventListener("drop", drop);
    };
  });

  const picker = useRef<HTMLInputElement>(null);
  const lines = cv
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 22);
  const shown = error || failed;

  return (
    <>
      <div className="lg:py-6">
        <h1 className="max-w-[14ch] font-heading text-[40px] leading-[1.02] tracking-[-0.025em] text-balance sm:text-[56px] lg:text-[64px]">{t.title}</h1>
        <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink/70 sm:text-[18px]">{t.lead}</p>

        <form
          className="mt-8 max-w-xl"
          onSubmit={(e) => {
            e.preventDefault();
            onRead();
          }}
        >
          <label className="block text-[14px] font-medium">
            {t.paste}
            <textarea
              value={cv}
              maxLength={MAX_CHARS}
              onChange={(e) => setCv(e.target.value)}
              rows={4}
              placeholder={t.placeholder}
              aria-describedby={shown ? "cv-error" : undefined}
              className={`${input} min-h-28 resize-y font-normal leading-relaxed`}
            />
          </label>
          {shown && <FieldError id="cv-error">{shown}</FieldError>}
          <button type="submit" disabled={!cv.trim() || reading || !ready} className={`${buttonClass({ size: "lg" })} mt-5`}>
            {t.go}
          </button>
        </form>
      </div>

      {/* the page, which is also the drop target (a click anywhere on it opens the file picker too); on a phone it sits
          above the form as a short card */}
      <div
        onClick={(e) => e.target === e.currentTarget || !(e.target as HTMLElement).closest("button") ? picker.current?.click() : undefined}
        className={`group ${sheet} order-first block cursor-pointer transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent-text max-lg:h-60 lg:order-none lg:aspect-[8.5/11] ${over ? "scale-[1.03] rotate-0 shadow-[0_0_0_2px_var(--color-accent-deep),0_30px_60px_-24px_rgb(22_27_34/0.4)]" : "lg:rotate-[-2deg] lg:hover:rotate-[-1deg]"}`}
        data-theme="light"
      >
        {/* what's on it: the CV's own lines once there's text, else faint rules like a page waiting to be written */}
        <div
          aria-hidden
          className="absolute inset-0 px-[9%] pt-[9%] font-serif text-[8px] leading-[1.6] text-ink/70 [mask-image:linear-gradient(to_bottom,black_55%,transparent)] lg:text-[9px]"
        >
          {lines.length ? (
            lines.map((l, i) => (
              <p key={i} className={`truncate ${i === 0 ? "mb-1 text-center text-[13px] font-semibold text-ink lg:text-[15px]" : ""}`}>
                {l}
              </p>
            ))
          ) : (
            <div className="grid gap-2.5 opacity-60">
              {[38, 56, 0, 100, 92, 84, 0, 100, 76, 88, 0, 64, 90].map((w, i) =>
                w ? <span key={i} className={`block h-1.5 rounded-full bg-ink/10 ${i < 2 ? "mx-auto" : ""}`} style={{ width: `${w}%` }} /> : <span key={i} className="h-1" />,
              )}
            </div>
          )}
        </div>
        <span className="absolute inset-0 grid place-items-center p-6">
          <span
            className={`flex flex-col items-center gap-2 rounded-2xl px-5 py-4 text-center transition duration-300 ${lines.length && !over ? "bg-white/90 shadow-card backdrop-blur-sm" : ""}`}
          >
            <span
              aria-hidden
              className={`grid size-12 place-items-center rounded-full transition duration-300 ${over ? "-translate-y-1 bg-accent-deep text-white" : file ? "bg-accent-deep text-white" : "bg-tint text-accent-text group-hover:-translate-y-0.5"}`}
            >
              {reading ? <CircleNotch className="size-6 animate-spin motion-reduce:animate-none" /> : <FileArrowUp className="size-6" />}
            </span>
            <span className="text-[15px] font-medium text-ink">{reading ? t.readingPdf : over ? t.letGo : file ? file.name : t.drop}</span>
            {file && <span className="text-[13px] text-ink/70">{t.pages(file.pages)}</span>}
            <button
              type="button"
              disabled={reading}
              onClick={() => picker.current?.click()}
              className={`${buttonClass({ variant: file ? "secondary" : "primary" })} mt-1`}
            >
              {t.choose}
            </button>
            <span className="text-[13px] text-ink/70 pointer-coarse:hidden">{t.pasteFile}</span>
          </span>
        </span>
        <input
          ref={picker}
          type="file"
          tabIndex={-1}
          aria-hidden
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={reading}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            take(e.target.files?.[0]);
            // the same file chosen again still reads
            e.target.value = "";
          }}
        />
      </div>
    </>
  );
}

// what the import is doing, paced by the clock (the API answers once, at the end); the last one waits for it
const phases = [0, 2500, 6500];

// While the import runs: the CV's own lines on the page, a band passing down over them, and what's happening.
function Reading({ cv }: { cv: string }) {
  const t = text[useLang()];
  const [now, setNow] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setNow(Date.now() - start), 250);
    return () => clearInterval(id);
  }, []);
  const slow = useSlow(true);
  const at = phases.findLastIndex((p) => now >= p);
  const lines = cv
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 22);

  return (
    <>
      <div className="lg:py-6">
        <h1 className="max-w-[14ch] font-heading text-[40px] leading-[1.02] tracking-[-0.025em] sm:text-[56px] lg:text-[64px]">{t.reading}</h1>
        <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink/70 sm:text-[18px]">{slow ? t.slow : t.seconds}</p>
        <ol className="mt-8 grid gap-4">
          {t.phases.map((p, i) => (
            <li key={p} className={`flex items-center gap-3 text-[16px] transition-colors duration-300 motion-reduce:transition-none ${i <= at ? "text-ink" : "text-ink/70"}`}>
              <Tick state={i < at ? "done" : i === at ? "now" : "todo"} />
              {p}
            </li>
          ))}
        </ol>
        <p role="status" className="sr-only">
          {slow ? t.slow : `${t.phases[at]}…`}
        </p>
      </div>
      <div aria-hidden className={`${sheet} order-first max-lg:h-56 lg:order-none lg:aspect-[8.5/11]`} data-theme="light">
        <div className="absolute inset-0 px-[9%] pt-[9%] font-serif text-[8px] leading-[1.6] text-ink/70 [mask-image:linear-gradient(to_bottom,black_70%,transparent)] lg:text-[9px]">
          {lines.map((l, i) => (
            <p
              key={i}
              className={`ob-dim truncate ${i === 0 ? "mb-1 text-center text-[13px] font-semibold text-ink lg:text-[15px]" : ""}`}
              style={{ "--d": `${i * 0.12}s` } as CSSProperties}
            >
              {l}
            </p>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0">
          <div className="ob-scan h-1/3 bg-gradient-to-b from-transparent via-accent/[0.08] to-transparent">
            <div className="absolute inset-x-0 top-1/2 h-px bg-accent/50" />
          </div>
        </div>
      </div>
    </>
  );
}

// a phase's mark: an empty ring, a pulsing ring while it's the one running, or a filled tick
function Tick({ state }: { state: "todo" | "now" | "done" }) {
  return (
    <span
      aria-hidden
      className={`grid size-6 shrink-0 place-items-center rounded-full transition duration-300 motion-reduce:transition-none ${state === "done" ? "bg-accent-deep text-white" : state === "now" ? "ring-2 ring-accent-deep/60 ring-inset" : "ring-1 ring-ink/15 ring-inset"}`}
    >
      {state === "done" && (
        <svg viewBox="0 0 16 16" className="ob-pop size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )}
      {state === "now" && <span className="size-2 animate-pulse rounded-full bg-accent-deep motion-reduce:animate-none" />}
    </span>
  );
}
