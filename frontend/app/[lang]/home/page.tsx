import type { Metadata } from "next";
import { Home } from "./home";
import { Welcome } from "./welcome";
import { getLang } from "../server-lang";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLang()) === "en";
  return { title: en ? "Home · Rayume" : "Início · Rayume", description: en ? "What each job you saved needs next." : "O que cada vaga salva precisa agora.", robots: { index: false } };
}

export default function HomePage() {
  return (
    <>
      <Home />
      <Welcome />
    </>
  );
}
