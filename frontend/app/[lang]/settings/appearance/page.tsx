import { notFound } from "next/navigation";
import { darkMode } from "@/lib/flags";
import { Appearance } from "./appearance";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Appearance", "pt-BR": "Aparência" });

export default function AppearancePage() {
  if (!darkMode) notFound();
  return <Appearance />;
}
