import { Apps } from "./apps";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Connected apps", "pt-BR": "Apps conectados" });

export default function AppsPage() {
  return <Apps />;
}
