import { Profile } from "./profile";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Personal information", "pt-BR": "Dados pessoais" });

export default function ProfilePage() {
  return <Profile />;
}
