import type { Message, Mode } from "./chat";
import type { Quote } from "./resume";
import { postings, refined, type Entry, type Posting } from "./data";
import { copy, pageLang } from "@/lib/i18n";

const text = copy({
  en: {
    sharper: "Here's a sharper version that leads with the result:",
    notBullet: "That part isn't one of your bullets. Paste a bullet and I'll rewrite it around its impact.",
    select: "Select a line on your resume and paste it here, and I'll rewrite it around its impact.",
    tell: "Tell me about it in your own words: where, when, what you did and what changed because of it.",
    draft: "Here's a draft entry. Check it, then add it to your Master Resume.",
    newExperience: "New experience",
    which: "Which job? Paste the posting, or pick one you saved:",
    covers: (company: string, title: string, asks: number, covered: number, missing: string[]) =>
      `${company}'s ${title} posting asks for ${asks} things and your Master Resume covers ${covered}. Missing: ${missing.join(" and ")}. I'd lead with the Lumen Labs billing and dashboard work. Want the tailored version?`,
    skills: (hard: number, soft: number) => `Across your entries I found ${hard} hard skills and ${soft} soft skills. The ones you use most come first.`,
  },
  "pt-BR": {
    sharper: "Aqui vai uma versão mais forte, que começa pelo resultado:",
    notBullet: "Esse trecho não é um dos seus tópicos. Cole um tópico e eu reescrevo destacando o impacto.",
    select: "Selecione uma linha do seu currículo e cole aqui, que eu reescrevo destacando o impacto.",
    tell: "Me conte com suas palavras: onde, quando, o que você fez e o que mudou por causa disso.",
    draft: "Aqui vai um rascunho. Confira e depois adicione ao seu Currículo Mestre.",
    newExperience: "Nova experiência",
    which: "Qual vaga? Cole a vaga, ou escolha uma que você salvou:",
    covers: (company: string, title: string, asks: number, covered: number, missing: string[]) =>
      `A vaga ${title} (${company}) pede ${asks} coisas e seu Currículo Mestre cobre ${covered}. Faltando: ${missing.join(" e ")}. Eu começaria pelo trabalho de billing e dashboard na Lumen Labs. Quer a versão adaptada?`,
    skills: (hard: number, soft: number) => `Nas suas experiências eu encontrei ${hard} habilidades técnicas e ${soft} comportamentais. As que você mais usa vêm primeiro.`,
  },
});

const hardSkills = (list: Entry[]) => {
  const n = new Map<string, number>();
  list.forEach((e) => e.hard_skills.forEach((s) => n.set(s, (n.get(s) ?? 0) + 1)));
  return [...n].sort((a, b) => b[1] - a[1]);
};
const softSkills = (list: Entry[]) => [...new Set(list.flatMap((e) => e.soft_skills))];

// What Rayume answers in each mode. shortcut: scripted until the API's AI routes exist
// (POST /experiences and /experiences/{id}/refine, POST /resumes for tailoring); replace with fetches then.
// The chat speaks the interface's language; what it writes for the resume (the rewrites, the drafted bullets) stays
// in the resume's
export function answer(mode: Mode, typed: string, quote: Quote | null, list: Entry[]): Omit<Message, "id" | "from"> {
  const t = text[pageLang()];
  if (mode === "refine") {
    if (quote?.bulletId && refined[quote.bulletId]) return { text: t.sharper, suggestion: { bulletId: quote.bulletId, text: refined[quote.bulletId] } };
    if (quote) return { text: t.notBullet };
    return { text: t.select };
  }
  if (mode === "add") {
    const said = [quote?.text, typed].filter(Boolean).join(" ").trim();
    if (!said) return { text: t.tell };
    const bullets = said
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.length > 3)
      .map((s, i) => ({ id: `new-${Date.now()}-${i}`, text: s[0].toUpperCase() + s.slice(1).replace(/[.!?]?$/, ".") }));
    const today = new Date().toISOString().slice(0, 7);
    return {
      text: t.draft,
      draft: { entry: { id: `new-${Date.now()}`, type: "project", title: t.newExperience, organization: "", start: today, end: today, bullets, hard_skills: [], soft_skills: [] } },
    };
  }
  if (mode === "tailor") {
    const posting = postings.find((p) => (typed + " " + (quote?.text ?? "")).toLowerCase().includes(p.company.toLowerCase())) ?? (typed || quote ? postings[0] : undefined);
    if (!posting) return { text: t.which, postings };
    const covered = posting.keywords.length - posting.missing.length;
    return {
      text: t.covers(posting.company, posting.title, posting.keywords.length, covered, posting.missing),
      tailored: { posting },
    };
  }
  const hard = hardSkills(list);
  return { text: t.skills(hard.length, softSkills(list).length), skills: { hard, soft: softSkills(list) } };
}
