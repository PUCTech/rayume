import { Missing } from "./missing";
import { getLang } from "./server-lang";
import { privateTitle } from "./share";

export const generateMetadata = privateTitle({ en: "Page not found", "pt-BR": "Página não encontrada" });

export default async function NotFound() {
  return <Missing lang={await getLang()} />;
}
