import { Experience } from "./experience";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Your experience", "pt-BR": "Sua experiência" });

export default function ExperiencePage() {
  return <Experience />;
}
