import { toPdf, type ResumeContent } from "@/lib/api";
import { buildBody, entriesOf, startDoc } from "./model";
import { inline, styled, withDoc } from "./tex";

// A resume's content set in one template, as the editor opens it (no edits yet), typeset: a blob URL of the PDF.
// source is the template's LaTeX
export function typeset(content: ResumeContent, file: string, source: string) {
  const doc = startDoc(content);
  return toPdf(file, inline(styled(source, doc.setup, doc.lang), withDoc(buildBody(content), doc, entriesOf(content).flatMap((e) => e.bullets))));
}
