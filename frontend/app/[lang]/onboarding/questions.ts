import type { CareerStage } from "@/lib/auth";
import type { Experience } from "@/lib/experiences";
import { copy, type Lang } from "@/lib/i18n";
import type { Ask } from "./ask";

export const pasts = ["project", "school", "helped", "taught", "volunteer", "event", "contest"] as const;
export const starts = ["course", "job", ...pasts] as const;
export type Past = (typeof starts)[number];

export type Q =
  | { kind: "links" }
  | { kind: "stage" }
  | { kind: "role" }
  | { kind: "language"; from: string }
  | { kind: "entry"; ask: Ask }
  | { kind: "intro"; was: string }
  | { kind: "city" }
  | { kind: "missing"; from: "cv" | "nothing" }
  | { kind: "tell"; past: Past };

export const keyOf = (q: Q) => (q.kind === "entry" ? `${q.ask.entry.public_id}-${q.ask.gap}` : q.kind === "tell" ? `tell-${q.past}` : q.kind);
export const nameOf = (e: Experience) => e.data.organization || e.data.title;

const TECH = /\b(dev|desenvolv|engenh|engineer|software|program|web|app|api|data|dados|front|back|full|mobile|qa|devops|cloud|bot|site|script|python|java|react|node|sql|comput|sistemas|(ti|it)\b)/i;
export const isTech = (e: Experience) => e.type === "project" || TECH.test([e.data.title, e.raw_text, ...e.data.hard_skills].join(" "));

export const choices = copy({
  en: {
    tech: ["Built new features", "Fixed bugs", "Worked on the interface", "Built or used an API", "Wrote tests", "Worked with data", "Automated a task", "Helped users"],
    other: ["Served customers", "Sold products", "Organized stock or files", "Made spreadsheets or reports", "Trained new people", "Solved complaints", "Planned events", "Ran social media"],
    reach: ["Only me", "A few people", "Dozens of people", "Hundreds of people", "Thousands of people"],
    areas: ["Full stack", "Front-end", "Back-end", "Mobile", "Data", "QA", "DevOps"],
    role: (stage: CareerStage | undefined, area: string) =>
      stage === "student" ? `${area} internship` : `${stage === "experienced" ? "" : "Junior "}${["Data", "QA", "DevOps"].includes(area) ? { Data: "data analyst", QA: "QA analyst", DevOps: "DevOps engineer" }[area] : `${area.toLowerCase()} developer`}`,
    pasts: {
      course: ["My course", "What do you study, and where?", "Computer science at UFMG, since 2023. I'm in the research group on…"],
      job: ["A job or internship", "Where did you work, and what did you do?", "Intern at a small agency in 2024. I updated client sites and…"],
      project: ["Something I made", "What did you make, and who used it?", "A Discord bot that reminds my class about deadlines. 80 people use it"],
      school: ["A class project", "What was the class project, and what was your part?", "A library system in Java, in a group of four. I did the database"],
      helped: ["Helping a family business or friend", "Who did you help, and what did you do?", "My uncle's shop. I moved the stock from paper to a spreadsheet"],
      taught: ["Tutoring or teaching", "What did you teach, and to whom?", "Calculus to first-years, twice a week for a semester"],
      volunteer: ["Volunteering or church", "What did you do there?", "I run the sound and the livestream on Sundays"],
      event: ["A student club or event", "What was your part?", "I organized the tech week with five others. 300 people came"],
      contest: ["A hackathon or competition", "Which one, and what did you do?", "HackPUC 2024, second place, with an app for…"],
    } as Record<Past, [string, string, string]>,
  },
  "pt-BR": {
    tech: ["Criei funcionalidades", "Corrigi bugs", "Trabalhei na interface", "Fiz ou usei uma API", "Escrevi testes", "Trabalhei com dados", "Automatizei uma tarefa", "Ajudei usuários"],
    other: ["Atendi clientes", "Vendi produtos", "Organizei estoque ou arquivos", "Fiz planilhas ou relatórios", "Treinei pessoas novas", "Resolvi reclamações", "Planejei eventos", "Cuidei das redes sociais"],
    reach: ["Só eu", "Poucas pessoas", "Dezenas de pessoas", "Centenas de pessoas", "Milhares de pessoas"],
    areas: ["Full stack", "Front-end", "Back-end", "Mobile", "Dados", "QA", "DevOps"],
    role: (stage: CareerStage | undefined, area: string) =>
      stage === "student" ? `Estágio em ${area === "Dados" ? "dados" : area}` : `${area === "Dados" ? "Analista de dados" : area === "QA" || area === "DevOps" ? area : `Dev ${area.toLowerCase()}`}${stage === "experienced" ? "" : " júnior"}`,
    pasts: {
      course: ["Meu curso", "O que você estuda, e onde?", "Ciência da computação na UFMG, desde 2023. Participo do grupo de pesquisa de…"],
      job: ["Um emprego ou estágio", "Onde você trabalhou, e o que fazia?", "Estágio numa agência pequena em 2024. Eu atualizava os sites dos clientes e…"],
      project: ["Algo que eu fiz", "O que você fez, e quem usou?", "Um bot de Discord que lembra a turma dos prazos. 80 pessoas usam"],
      school: ["Um trabalho da faculdade", "Qual foi o trabalho, e qual foi a sua parte?", "Um sistema de biblioteca em Java, em grupo de quatro. Fiz o banco de dados"],
      helped: ["Ajuda à família ou a um amigo", "Quem você ajudou, e o que você fez?", "A loja do meu tio. Passei o estoque do papel para uma planilha"],
      taught: ["Monitoria ou aulas", "O que você ensinou, e para quem?", "Cálculo para calouros, duas vezes por semana durante um semestre"],
      volunteer: ["Voluntariado ou igreja", "O que você fazia lá?", "Cuido do som e da transmissão aos domingos"],
      event: ["Uma atlética, grupo ou evento", "Qual foi a sua parte?", "Organizei a semana de tecnologia com mais cinco pessoas. Vieram 300"],
      contest: ["Um hackathon ou competição", "Qual foi, e o que você fez?", "HackPUC 2024, segundo lugar, com um app para…"],
    },
  },
});

export const pastName = (lang: Lang, p: Past) => choices[lang].pasts[p][0];
