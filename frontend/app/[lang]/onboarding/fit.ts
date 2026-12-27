import { ApiError, type ResumeContent, type ResumeSetup } from "@/lib/api";
import { typeset } from "../resumes/typeset";
import { firstPage } from "./thumb";

// The looks tried until the resume is one page: the backend's own (one_page.py, TIGHTER). The master is never cut, so
// one that is still too long keeps its template's margins and type.
const looks: ResumeSetup[] = [
  { font: null, size: null, margin: null },
  { font: null, size: null, margin: "narrow" },
  { font: null, size: "10", margin: "narrow" },
];
const sleep = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

export type Fitted = { pdf: string; pic: string; setup: ResumeSetup };
// gone: nobody is waiting for it anymore, so the next look isn't typeset
export async function fitted(content: ResumeContent, file: string, tex: string, onePage: boolean, gone = () => false): Promise<Fitted> {
  const set = async (setup: ResumeSetup) => {
    for (let tries = 0; ; tries++) {
      try {
        const pdf = await typeset({ ...content, setup }, file, tex);
        return { pdf, setup, ...(await firstPage(pdf, 720)) };
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 429) || tries === 2) throw e;
        await sleep(1000);
      }
    }
  };
  const first = await set(looks[0]);
  if (!onePage || first.pages < 2) return first;
  for (const look of looks.slice(1)) {
    if (gone()) return first;
    const tighter = await set(look).catch(() => null);
    if (tighter?.pages === 1) return tighter;
  }
  return first;
}
