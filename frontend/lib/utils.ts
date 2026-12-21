import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// class names joined, later Tailwind classes winning over earlier ones (shadcn's helper, which the copied
// assistant-ui components import)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// accents and case don't matter: "exibicao" finds Exibição
export const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// whether a text says a word or phrase, whole: "Java" isn't in "JavaScript", nor "C" in "C++"
export const says = (text: string, phrase: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${plain(phrase.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}+#])`, "u").test(plain(text));
