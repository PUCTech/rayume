import type { Metadata } from "next";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";

import { ResetForm } from "../form";

const serif = GeistSerifRegular.className;

// the link's token is in the fragment; no-referrer anyway, in case the page links out
const text = copy({
  en: { title: "Choose a new password", description: "Choose a new Rayume password.", lead: "This signs you out everywhere else." },
  "pt-BR": { title: "Escolha uma nova senha", description: "Escolha uma nova senha do Rayume.", lead: "Isso desconecta você de todos os outros lugares." },
});
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const t = text[lang];
  return { ...share(`${t.title} · Rayume`, t.description, undefined, lang), referrer: "no-referrer", robots: { index: false } };
}

export default async function Reset() {
  const t = text[await getLang()];
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>{t.title}</h1>
      <p className="mt-3 text-ink/65">{t.lead}</p>
      <ResetForm />
    </>
  );
}
