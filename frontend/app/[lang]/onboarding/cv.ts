import { copy, pageLang } from "@/lib/i18n";
import { headerLinks, labelled, shown } from "../settings/profile/links";
import { readLattes } from "./lattes";

const text = copy({
  en: {
    tooBig: "That file is over 5 MB. Try a smaller PDF, or paste the text.",
    notPdf: "That isn't a PDF or a text file. Export it as a PDF, or paste the text.",
    notLattes: "That isn't a Lattes file. Use the .zip or .xml that Lattes gives you.",
    noText: "There's no text in that PDF (a scan, maybe). Paste the text instead.",
    unreadable: "That PDF couldn't be read. Paste the text instead.",
  },
  "pt-BR": {
    tooBig: "Esse arquivo tem mais de 5 MB. Tente um PDF menor, ou cole o texto.",
    notPdf: "Isso não é um PDF nem um arquivo de texto. Exporte como PDF, ou cole o texto.",
    notLattes: "Esse arquivo não é do Lattes. Use o .zip ou .xml que o Lattes gera.",
    noText: "Não há texto nesse PDF (talvez seja uma digitalização). Cole o texto.",
    unreadable: "Não deu para ler esse PDF. Cole o texto.",
  },
});

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;
export const MAX_CHARS = 20000;

async function openPdf(file: File) {
  const t = text[pageLang()];
  if (file.size > MAX_BYTES) throw new Error(t.tooBig);
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== "%PDF-") throw new Error(t.notPdf);
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs.getDocument({ data });
}

export async function pdfPictures(file: File, most: number) {
  const task = await openPdf(file);
  try {
    const doc = await task.promise;
    const pictures: HTMLCanvasElement[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, most); i++) {
      const page = await doc.getPage(i);
      const { width, height } = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(1568 / Math.max(width, height), 3) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pictures.push(canvas);
    }
    return pictures;
  } finally {
    await task.destroy();
  }
}

// The PDF is read here, in the browser, and only its text is kept: the file isn't uploaded. Checked by its
// bytes, not its name, and capped in size and pages so a hostile file can't hang the tab for long.
export async function pdfText(file: File) {
  const t = text[pageLang()];
  const task = await openPdf(file);
  try {
    const doc = await task.promise;
    const pages = Math.min(doc.numPages, MAX_PAGES);
    let found = "";
    let links: string[] = [];
    for (let i = 1; i <= pages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      if (i === 1) links = headerLinks((await page.getAnnotations()).flatMap((a) => (typeof a.url === "string" ? [{ url: a.url, y: a.rect[1] }] : [])));
      for (const it of items) if ("str" in it) found += it.str + (it.hasEOL ? "\n" : "");
      found += "\n\n";
    }
    found = found
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (!found) throw new Error(t.noText);
    const hidden = links.filter((u) => !found.includes(shown(u))).map((u) => `\n${labelled(u).label}: ${u}`).join("");
    return found.slice(0, MAX_CHARS - hidden.length) + hidden;
  } catch (e) {
    throw e instanceof Error && !e.name.endsWith("Exception") ? e : new Error(t.unreadable);
  } finally {
    await task.destroy();
  }
}

// a PDF goes through pdf.js, a Lattes export through lattes.ts, a text or Markdown file is read as it is
export async function readFile(file: File) {
  const t = text[pageLang()];
  if (file.size > MAX_BYTES) throw new Error(t.tooBig);
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return pdfText(file);
  if (/\.(zip|xml)$/i.test(file.name)) {
    const found = await readLattes(file);
    if (!found) throw new Error(t.notLattes);
    return found.slice(0, MAX_CHARS);
  }
  if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) return (await file.text()).trim().slice(0, MAX_CHARS);
  throw new Error(t.notPdf);
}

export const ACCEPT = "application/pdf,.pdf,text/plain,.txt,text/markdown,.md,.zip,.xml";
