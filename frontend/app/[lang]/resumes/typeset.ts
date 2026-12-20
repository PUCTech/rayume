import { livePdf, type ResumeContent } from "@/lib/api";
import { buildBody, entriesOf, startDoc } from "./model";
import { inline, styled, withDoc } from "./tex";

// On the dev server the page is typeset by the local Tectonic (/api/render), which needs no API; anywhere else by
// the compile sandbox, through the API's live preview (POST /renders/live). Both answer a PDF as you type.
export const local = process.env.NODE_ENV === "development";
export async function localPdf(file: string, tex: string) {
  const res = await fetch("/api/render", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file, tex }) });
  if (!res.ok) throw new Error(await res.text());
  return URL.createObjectURL(await res.blob());
}

// A resume's content set in one template, as the editor opens it (no edits yet), typeset: a blob URL of the PDF.
// source is the template's LaTeX (templates/detail.tsx's sources)
export function typeset(content: ResumeContent, file: string, source: string) {
  const doc = startDoc(content);
  const tex = inline(styled(source, doc.setup, doc.lang), withDoc(buildBody(content), doc, entriesOf(content).flatMap((e) => e.bullets)));
  return local ? localPdf(file, tex) : livePdf(file, tex);
}
