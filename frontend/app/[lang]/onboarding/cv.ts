import type { AttachmentAdapter, PendingAttachment, CompleteAttachment } from "@assistant-ui/react";
import { copy, pageLang } from "@/lib/i18n";

const text = copy({
  en: {
    tooBig: "That file is over 5 MB. Try a smaller PDF, or paste the text.",
    notPdf: "That isn't a PDF or a text file. Export it as a PDF, or paste the text.",
    noText: "There's no text in that PDF (a scan, maybe). Paste the text instead.",
    unreadable: "That PDF couldn't be read. Paste the text instead.",
  },
  "pt-BR": {
    tooBig: "Esse arquivo tem mais de 5 MB. Tente um PDF menor, ou cole o texto.",
    notPdf: "Isso não é um PDF nem um arquivo de texto. Exporte como PDF, ou cole o texto.",
    noText: "Não há texto nesse PDF (talvez seja uma digitalização). Cole o texto.",
    unreadable: "Não deu para ler esse PDF. Cole o texto.",
  },
});

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;
export const MAX_CHARS = 20000;

// The PDF is read here, in the browser, and only its text is kept: nothing is uploaded. Checked by its
// bytes, not its name, and capped in size and pages so a hostile file can't hang the tab for long.
export async function pdfText(file: File) {
  const t = text[pageLang()];
  if (file.size > MAX_BYTES) throw new Error(t.tooBig);
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== "%PDF-") throw new Error(t.notPdf);
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data });
  try {
    const doc = await task.promise;
    const pages = Math.min(doc.numPages, MAX_PAGES);
    let found = "";
    for (let i = 1; i <= pages; i++) {
      const { items } = await (await doc.getPage(i)).getTextContent();
      for (const it of items) if ("str" in it) found += it.str + (it.hasEOL ? "\n" : "");
      found += "\n\n";
    }
    found = found
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!found) throw new Error(t.noText);
    return found.slice(0, MAX_CHARS);
  } catch (e) {
    throw e instanceof Error && !e.name.endsWith("Exception") ? e : new Error(t.unreadable);
  } finally {
    await task.destroy();
  }
}

// a PDF goes through pdf.js, a text or Markdown file is read as it is
async function read(file: File) {
  const t = text[pageLang()];
  if (file.size > MAX_BYTES) throw new Error(t.tooBig);
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return pdfText(file);
  if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) return (await file.text()).trim().slice(0, MAX_CHARS);
  throw new Error(t.notPdf);
}

// The chat's files (assistant-ui's attachment adapter): read on the device as soon as they're added, so the chip
// shows it working and then the result; what's sent is only the text. A file that can't be read stays in the
// composer marked with why (and the composer's attachmentAddError says it).
export class CvFiles implements AttachmentAdapter {
  accept = "application/pdf,.pdf,text/plain,.txt,text/markdown,.md";

  async *add({ file }: { file: File }): AsyncGenerator<PendingAttachment, void> {
    const base = { id: crypto.randomUUID(), type: "document" as const, name: file.name, contentType: file.type || "application/pdf", file };
    yield { ...base, status: { type: "running", reason: "uploading", progress: 0 } };
    try {
      const found = await read(file);
      // the text rides on the pending attachment; send() completes it as is
      yield { ...base, content: [{ type: "text", text: found }], status: { type: "requires-action", reason: "composer-send" } } as PendingAttachment;
    } catch (e) {
      const why = e instanceof Error ? e.message : text[pageLang()].unreadable;
      yield { ...base, status: { type: "incomplete", reason: "error", message: why } } as PendingAttachment;
    }
  }

  async send(a: PendingAttachment): Promise<CompleteAttachment> {
    const content = (a as PendingAttachment & { content?: CompleteAttachment["content"] }).content ?? [];
    return { ...a, status: { type: "complete" }, content };
  }

  async remove() {}
}
