import { GeistSerifRegular } from "geist/font/serif/regular";
import { shareIn } from "../../share";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";

import { ForgotForm } from "../form";

const serif = GeistSerifRegular.className;

export const generateMetadata = shareIn({
  en: ["Reset your password · Rayume", "Get a link to choose a new Rayume password."],
  "pt-BR": ["Redefinir sua senha · Rayume", "Receba um link para escolher uma nova senha do Rayume."],
});

const text = copy({
  en: { title: "Reset your password", lead: "We'll email you a link to choose a new one." },
  "pt-BR": { title: "Redefina sua senha", lead: "Vamos mandar por email um link para você escolher uma nova." },
});

export default async function Forgot() {
  const t = text[await getLang()];
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>{t.title}</h1>
      <p className="mt-3 text-ink/65">{t.lead}</p>
      <ForgotForm />
    </>
  );
}
