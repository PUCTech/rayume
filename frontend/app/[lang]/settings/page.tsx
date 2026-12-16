import { Profile } from "./profile/profile";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({ en: "Settings", "pt-BR": "Configurações" });

// The list of settings on a phone (settings/frame.tsx); beside it on a wide screen, the first page
export default function SettingsPage() {
  return <Profile />;
}
