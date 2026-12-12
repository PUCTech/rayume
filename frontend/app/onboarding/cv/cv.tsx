"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { importCv } from "@/lib/experiences";
import { FieldError, input } from "../../(auth)/form";
import { serif } from "../../resumes/shared";
import { explain } from "../refine/refine";
import { Actions, heading, next as button } from "../shell";
import { readOnboarding, saveOnboarding } from "../store";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;
const MAX_CHARS = 20000;

// The PDF is read here, in the browser, and only its text is kept: nothing is uploaded. Checked by its
// bytes, not its name, and capped in size and pages so a hostile file can't hang the tab for long.
async function pdfText(file: File) {
  if (file.size > MAX_BYTES) throw new Error("That file is over 5 MB. Try a smaller PDF, or paste the text.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== "%PDF-") throw new Error("That isn't a PDF. Export your CV as a PDF, or paste the text.");
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  let text = "";
  for (let i = 1; i <= Math.min(doc.numPages, MAX_PAGES); i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    for (const it of items) if ("str" in it) text += it.str + (it.hasEOL ? "\n" : "");
    text += "\n\n";
  }
  await task.destroy();
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) throw new Error("We couldn't find any text in that PDF (a scan, maybe). Paste the text instead.");
  return text.slice(0, MAX_CHARS);
}

// The first step: your current CV, as a PDF or pasted. Continue imports it (POST /experiences/import), which also
// fills the profile's empty fields, so the About step after it opens with them for the user to check.
// No CV: Start from scratch goes on to About with nothing imported.
export function Cv() {
  const router = useRouter();
  const [text, setText] = useState(() => readOnboarding().cv);
  const [file, setFile] = useState("");
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  const take = async (f: File | undefined) => {
    if (!f) return;
    setReading(true);
    setError("");
    try {
      setText(await pdfText(f));
      setFile(f.name);
    } catch (e) {
      setError(e instanceof Error && !e.name.endsWith("Exception") ? e.message : "We couldn't read that PDF. Paste the text instead.");
    }
    setReading(false);
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files[0]);
  };
  const next = async () => {
    const cv = text.trim();
    saveOnboarding({ cv });
    // imported already (back from a later step, or found empty below): never twice, it would duplicate the entries
    if (readOnboarding().imported !== cv) {
      setImporting(true);
      setError("");
      try {
        const { experiences } = await importCv(cv);
        saveOnboarding({ imported: cv });
        if (!experiences.length) {
          setImporting(false);
          return setError("Rayume found no jobs, projects or schools in that. Add more, or continue and fill them in later.");
        }
      } catch (e) {
        setImporting(false);
        return setError(explain(e));
      }
    }
    router.push("/onboarding/about");
  };

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>Bring your current CV</h1>
      <p className="mt-3 text-ink/65">Rayume starts from what you already have. No CV yet? Start from scratch.</p>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`mt-7 flex cursor-pointer flex-col items-center gap-2 rounded-[26px] border-2 border-dashed px-6 py-6 text-center lg:py-8 transition ${over ? "border-accent bg-accent/10" : "border-ink/15 hover:border-ink/30"} has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent-text`}
      >
        <FileUp aria-hidden className="size-7 text-accent-text" />
        <span className="text-[15px] font-medium">{reading ? "Reading your CV…" : file ? `Read ${file}` : "Drop a PDF or choose one"}</span>
        <span className="text-xs text-ink/55">{file ? "Drop or choose another to replace it" : "Up to 5 MB, read on this device"}</span>
        <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={reading || importing} onChange={(e: ChangeEvent<HTMLInputElement>) => take(e.target.files?.[0])} />
      </label>
      {error && <FieldError id="cv-error">{error}</FieldError>}

      <label className="mt-6 block text-sm font-medium">
        {text ? "What Rayume will read" : "Or paste it"}
        <textarea
          value={text}
          maxLength={MAX_CHARS}
          onChange={(e) => setText(e.target.value)}
          readOnly={importing}
          rows={5}
          placeholder="Paste your CV, or a few lines about your jobs, projects and school"
          className={`${input} resize-y font-normal`}
        />
      </label>

      <p role="status" className="mt-3 text-sm text-ink/65">
        {importing && "Reading your CV. This takes about half a minute."}
      </p>

      <Actions>
        {text.trim() ? (
          <button type="button" onClick={next} disabled={reading || importing} className={`${button} disabled:opacity-70`}>
            {importing ? "Reading…" : "Continue"}
          </button>
        ) : (
          <Link href="/onboarding/about" className={button}>
            Start from scratch
          </Link>
        )}
      </Actions>
    </div>
  );
}
