import { shareIn } from "../../share";
import { Recover } from "../recover";

export const generateMetadata = shareIn({
  en: ["Reset your password · Rayume", "Get a code by email and choose a new Rayume password."],
  "pt-BR": ["Redefinir sua senha · Rayume", "Receba um código por email e escolha uma nova senha do Rayume."],
});

export default function Forgot() {
  return <Recover />;
}
