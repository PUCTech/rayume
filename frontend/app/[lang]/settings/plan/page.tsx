import { privateTitle } from "../../share";
import { PlanPage } from "./plan";

export const generateMetadata = privateTitle({ en: "Plan", "pt-BR": "Plano" });

export default function Page() {
  return <PlanPage />;
}
