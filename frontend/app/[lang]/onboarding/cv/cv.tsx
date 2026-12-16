"use client";

import { useEffect, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, FileArrowUp as FileUp, CircleNotch as Loader2 } from "@/components/icons";
import { importCv } from "@/lib/experiences";
import { FieldError, input } from "../../(auth)/form";
import { serif } from "../../resumes/shared";
import { Actions, explain, heading, lede, next as button, useSlow } from "../shell";
import { readOnboarding, saveOnboarding } from "../store";
import { copy, pageLang } from "@/lib/i18n";
import { useLang } from "../../lang";

const text = copy({
  en: {
    tooBig: "That file is over 5 MB. Try a smaller PDF, or paste the text.",
    notPdf: "That isn't a PDF. Export your CV as a PDF, or paste the text.",
    noText: "We couldn't find any text in that PDF (a scan, maybe). Paste the text instead.",
    phases: ["Reading your CV", "Finding your jobs, projects and schools", "Pulling out your skills"],
    unreadable: "We couldn't read that PDF. Paste the text instead.",
    title: "Bring your current CV",
    lead: "Rayume starts from what you already have. No CV yet? Start from scratch.",
    readingPdf: "Reading the PDF…",
    drop: "Drop it here",
    choose: "Drop a PDF or choose one",
    read: (n: number) => `${n} ${n === 1 ? "page" : "pages"} read. Drop or choose another to replace it.`,
    limit: "Up to 5 MB. It's read on this device, never uploaded.",
    willRead: "What Rayume will read",
    paste: "Or paste it",
    placeholder: "Paste your CV, or a few lines about your jobs, projects and school",
    next: "Continue",
    scratch: "Start from scratch",
    reading: "Reading your CV",
    slow: "Taking longer than usual: the AI is busy right now, and Rayume keeps trying.",
    seconds: "This takes a few seconds. Nothing is saved until it's done.",
    slowStatus: "Taking longer than usual",
  },
  "pt-BR": {
    tooBig: "Esse arquivo tem mais de 5 MB. Tente um PDF menor, ou cole o texto.",
    notPdf: "Isso não é um PDF. Exporte seu CV como PDF, ou cole o texto.",
    noText: "Não encontramos texto nesse PDF (talvez seja uma digitalização). Cole o texto.",
    phases: ["Lendo seu CV", "Encontrando seus empregos, projetos e estudos", "Separando suas habilidades"],
    unreadable: "Não conseguimos ler esse PDF. Cole o texto.",
    title: "Traga seu CV atual",
    lead: "O Rayume começa do que você já tem. Ainda não tem CV? Comece do zero.",
    readingPdf: "Lendo o PDF…",
    drop: "Solte aqui",
    choose: "Solte um PDF ou escolha um",
    read: (n: number) => `${n} ${n === 1 ? "página lida" : "páginas lidas"}. Solte ou escolha outro para trocar.`,
    limit: "Até 5 MB. Ele é lido neste dispositivo, nunca enviado.",
    willRead: "O que o Rayume vai ler",
    paste: "Ou cole aqui",
    placeholder: "Cole seu CV, ou algumas linhas sobre seus empregos, projetos e estudos",
    next: "Continuar",
    scratch: "Começar do zero",
    reading: "Lendo seu CV",
    slow: "Demorando mais que o normal: a IA está ocupada agora, e o Rayume continua tentando.",
    seconds: "Leva alguns segundos. Nada é salvo até terminar.",
    slowStatus: "Demorando mais que o normal",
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
  found = found.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!found) throw new Error(t.noText);
  return { text: found.slice(0, MAX_CHARS), pages };
}

// what the import is doing, paced by the clock (the API answers once, at the end); the last one waits for it
const phases = [0, 2500, 6500];

// The first step: your current CV, as a PDF or pasted. Continue imports it (POST /experiences/import), which also
// fills the profile's empty fields, so the review after it opens with them for the user to check.
// No CV: Start from scratch goes on with nothing imported.
export function Cv() {
  const router = useRouter();
  const t = text[useLang()];
  const [cvText, setText] = useState(() => readOnboarding().cv);
  const [file, setFile] = useState<{ name: string; pages: number } | null>(null);
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  const take = async (f: File | undefined) => {
    if (!f) return;
    setReading(true);
    setError("");
    try {
      const read = await pdfText(f);
      setText(read.text);
      setFile({ name: f.name, pages: read.pages });
    } catch (e) {
      setError(e instanceof Error && !e.name.endsWith("Exception") ? e.message : t.unreadable);
    }
    setReading(false);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files[0]);
  };
  const next = async () => {
    const cv = cvText.trim();
    saveOnboarding({ cv });
    // imported already (back from a later step): never twice, it would duplicate the entries
    if (readOnboarding().imported !== cv) {
      setImporting(true);
      setError("");
      try {
        await importCv(cv);
        saveOnboarding({ imported: cv });
      } catch (e) {
        setImporting(false);
        return setError(explain(e));
      }
    }
    router.push("/onboarding/review");
  };

  if (importing) return <Reading text={cvText} />;

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>{t.title}</h1>
      <p className={lede}>{t.lead}</p>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`group mt-7 flex cursor-pointer items-center gap-4 rounded-[26px] border-2 border-dashed px-5 py-5 transition duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent-text ${over ? "scale-[1.02] border-accent bg-accent/10" : file ? "border-transparent bg-accent/[0.07]" : "border-ink/15 hover:border-ink/30"}`}
      >
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-2xl transition duration-300 ${file ? "bg-accent-deep text-white" : "bg-accent/10 text-accent-text group-hover:-translate-y-0.5"} ${over ? "-translate-y-1 rotate-[-6deg]" : ""}`}
        >
          {reading ? <Loader2 className="size-6 animate-spin motion-reduce:animate-none" /> : file ? <FileText className="ob-pop size-6" /> : <FileUp className="size-6" />}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{reading ? t.readingPdf : over ? t.drop : file ? file.name : t.choose}</span>
          <span className="mt-0.5 block text-xs text-ink/65">
            {file ? t.read(file.pages) : t.limit}
          </span>
        </span>
        <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={reading} onChange={(e: ChangeEvent<HTMLInputElement>) => take(e.target.files?.[0])} />
      </label>
      {error && <FieldError id="cv-error">{error}</FieldError>}

      <label className="mt-6 block text-sm font-medium">
        {file ? t.willRead : t.paste}
        <textarea
          value={cvText}
          maxLength={MAX_CHARS}
          onChange={(e) => setText(e.target.value)}
          rows={file ? 4 : 6}
          placeholder={t.placeholder}
          aria-describedby={error ? "cv-error" : undefined}
          className={`${input} resize-y font-normal`}
        />
      </label>

      <Actions>
        {cvText.trim() ? (
          <button type="button" onClick={next} disabled={reading} className={button}>
            {t.next}
          </button>
        ) : (
          <Link href="/onboarding/review" className={button}>
            {t.scratch}
          </Link>
        )}
      </Actions>
    </div>
  );
}

// While the import runs: the CV's own first lines on a sheet, a band passing over them, and what's happening.
function Reading({ text: cv }: { text: string }) {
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
    .slice(0, 16);

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>{t.reading}</h1>
      <p className={lede}>{slow ? t.slow : t.seconds}</p>

      <div aria-hidden className="relative mt-7 overflow-hidden rounded-xl bg-white px-5 py-5 shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] ring-1 ring-ink/10" data-theme="light">
        <div className="grid gap-1.5 font-serif text-[11px] leading-snug text-ink/70 [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
          {lines.map((l, i) => (
            <p key={i} className={`truncate ${i === 0 ? "text-[13px] font-semibold text-ink" : ""}`}>
              {l}
            </p>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0">
          <div className="ob-scan h-1/3 bg-gradient-to-b from-transparent via-accent/15 to-transparent">
            <div className="absolute inset-x-0 top-1/2 h-px bg-accent/60 shadow-[0_0_12px_2px_color-mix(in_srgb,var(--color-accent)_45%,transparent)]" />
          </div>
        </div>
      </div>

      <ol className="mt-6 grid gap-3">
        {t.phases.map((p, i) => (
          <li key={p} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 motion-reduce:transition-none ${i <= at ? "text-ink" : "text-ink/65"}`}>
            <Tick state={i < at ? "done" : i === at ? "now" : "todo"} />
            {p}
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {slow ? t.slowStatus : `${t.phases[at]}…`}
      </p>
    </div>
  );
}

// a step's mark: an empty ring, a pulsing ring while it's the one running, or a filled tick
export function Tick({ state }: { state: "todo" | "now" | "done" }) {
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
