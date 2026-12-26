import type { Metadata } from "next";
import { share } from "../../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { UnsubscribeForm, title } from "../form";

// the link's token is in the fragment; no-referrer anyway, in case the page links out
const text = copy({
  en: { title: "Reminder emails", description: "Stop Rayume's reminder emails." },
  "pt-BR": { title: "Emails de lembrete", description: "Pare de receber os emails de lembrete do Rayume." },
});
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const t = text[lang];
  return { ...share(`${t.title} · Rayume`, t.description, undefined, lang), referrer: "no-referrer", robots: { index: false } };
}

export default async function Unsubscribe() {
  const t = text[await getLang()];
  return (
    <>
      <h1 className={title}>{t.title}</h1>
      <UnsubscribeForm />
    </>
  );
}
