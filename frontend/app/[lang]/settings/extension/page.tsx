import { Extension } from "./extension";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Extension", "pt-BR": "Extensão" });

export default function ExtensionPage() {
  return <Extension />;
}
