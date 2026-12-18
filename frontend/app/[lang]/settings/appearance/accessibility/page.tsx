import { notFound } from "next/navigation";
import { darkMode } from "@/lib/flags";
import { Accessibility } from "../appearance";
import { privateTitle } from "../../../share";

export const generateMetadata = privateTitle({ en: "Accessibility", "pt-BR": "Acessibilidade" });

export default function AccessibilityPage() {
  if (!darkMode) notFound();
  return <Accessibility />;
}
