import { DisplayLanguage } from "../languages";
import { privateTitle } from "../../../share";

export const generateMetadata = privateTitle({ en: "Display language", "pt-BR": "Idioma de exibição" });

export default function DisplayLanguagePage() {
  return <DisplayLanguage />;
}
