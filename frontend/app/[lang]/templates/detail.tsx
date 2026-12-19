import { readFile } from "node:fs/promises";
import { Suspense } from "react";
import path from "node:path";
import { templates } from "./data";
import { Detail } from "./panel";
import { getTemplate } from "./api";
import { getLang } from "../server-lang";

// The six team templates' LaTeX shells from resumes/, keyed by file. The resume editor reads these to
// typeset (it only ever needs the six that compile); the gallery reads every template from the API.
export async function sources() {
  "use cache";
  const tex = await Promise.all(templates.map((t) => readFile(path.join(process.cwd(), "resumes", `${t.file}.tex`), "utf8")));
  return Object.fromEntries(templates.map((t, i) => [t.file, tex[i]]));
}

// the full page streams the template in: reading params outside <Suspense> would block the navigation
export function TemplateDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] animate-pulse bg-mist sm:min-h-[75vh] lg:h-full" />}>
      <Loaded params={params} />
    </Suspense>
  );
}

async function Loaded({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTemplate((await params).id);
  return <Detail t={t} tex={t.tex_source} lang={await getLang()} />;
}
