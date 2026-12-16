import { Languages } from "./languages";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Languages", "pt-BR": "Idiomas" });

export default function LanguagesPage() {
  return <Languages />;
}
