import { renderPdf, say } from "@/lib/api";
import { copy, pageLang } from "@/lib/i18n";
import { dismiss, toast } from "../toast";
import { report } from "../usage";

const text = copy({
  en: { getting: "Getting the PDF ready…", done: "Downloaded" },
  "pt-BR": { getting: "Preparando o PDF…", done: "Baixado" },
});

// The API's PDF of a resume, saved to disk: its current version, or the one asked for
export async function downloadPdf(r: { id: string; title: string }, version?: number) {
  const t = text[pageLang()];
  const note = toast(t.getting, { ms: 60_000 });
  try {
    const a = document.createElement("a");
    a.href = await renderPdf(r.id, version);
    a.download = `${r.title}.pdf`;
    a.click();
    report({ name: "resume.downloaded", resume_id: r.id });
    toast(t.done);
  } catch (e) {
    toast(say(e), { tone: "error" });
  } finally {
    dismiss(note);
  }
}
