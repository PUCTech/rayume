import { shareIn } from "../../share";
import { SignupForm } from "../form";

export const generateMetadata = shareIn({
  en: ["Create your account · Rayume", "Create a free Rayume account and turn your projects into LaTeX resumes tailored to every job."],
  "pt-BR": ["Crie sua conta · Rayume", "Crie uma conta grátis no Rayume e transforme seus projetos em currículos LaTeX feitos para cada vaga."],
});

// the heading lives in the form, under its progress bar
export default function Signup() {
  return <SignupForm />;
}
