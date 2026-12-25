import type { Metadata } from "next";
import { Suspense } from "react";
import { copy } from "@/lib/i18n";
import { safePath } from "@/lib/auth";
import { getLang } from "../../server-lang";
import { share } from "../../share";
import { Bones, Offer } from "./offer";

const text = copy({
  en: ["Create a passkey · Rayume", "Sign in to Rayume with your fingerprint, face or screen lock."],
  "pt-BR": ["Criar uma chave de acesso · Rayume", "Entre no Rayume com sua digital, seu rosto ou o bloqueio de tela."],
});
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { ...share(text[lang][0], text[lang][1], undefined, lang), robots: { index: false } };
}

async function Where({ searchParams }: Pick<PageProps<"/[lang]/passkey">, "searchParams">) {
  const { redirect_to, restored } = await searchParams;
  return <Offer to={safePath(redirect_to)} restored={restored !== undefined} />;
}

export default function PasskeyPage({ searchParams }: PageProps<"/[lang]/passkey">) {
  return (
    <Suspense fallback={<Bones />}>
      <Where searchParams={searchParams} />
    </Suspense>
  );
}
