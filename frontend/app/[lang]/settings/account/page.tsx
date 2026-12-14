import { AccountPage } from "./account";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Account and data", "pt-BR": "Conta e dados" });

export default function Page() {
  return <AccountPage />;
}
