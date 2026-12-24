"use client";

import type { ReactNode } from "react";
import { copy } from "@/lib/i18n";
import { person } from "./story";

type Job = { at: string; place: string; role: string; when: string; lines: string[] };
type Resume = { contact: string; heads: string[]; jobs: Job[]; projects: { name: string; with: string; lines: string[] }[]; study: [string, string, string]; extra: string; skills: [string, string][] };

export const resume = copy<Resume>({
  en: {
    contact: `São Paulo, Brazil | ${person.email} | ${person.github} | LinkedIn | Portfolio`,
    heads: ["Experience", "Projects", "Education", "Technical Skills"],
    jobs: [
      {
        at: "Lumen Labs",
        place: "São Paulo, Brazil",
        role: "Junior Full Stack Engineer",
        when: "February 2025 – Present",
        lines: [
          "Ship features end to end for a B2B scheduling platform used by 1,200 clinics, from PostgreSQL migrations and Node.js APIs to React interfaces.",
          "Cut the main dashboard’s median load time from 3.8 s to 1.1 s with cursor pagination, Redis caching and lazy-loaded charts.",
          "Built the Stripe billing integration (subscriptions, webhooks, idempotent retries), now processing over R$ 2M per month with zero double charges.",
          "Review pull requests and mentor two interns on testing; raised backend test coverage from 41% to 78%.",
        ],
      },
      {
        at: "Trilha",
        place: "São Paulo, Brazil (Hybrid)",
        role: "Software Engineering Intern",
        when: "July 2024 – January 2025",
        lines: [
          "Built the course progress API in TypeScript and NestJS for 30,000 students, with role-based access for teachers and admins.",
          "Rewrote the quiz editor in React with drag-and-drop and autosave, cutting teacher-reported content errors by 35%.",
          "Set up GitHub Actions pipelines with linting, tests and preview deployments for every pull request.",
        ],
      },
      {
        at: "Quintal Logística",
        place: "São Paulo, Brazil",
        role: "Frontend Developer Intern",
        when: "January 2024 – June 2024",
        lines: [
          "Developed a real-time delivery tracking map with Next.js and WebSockets covering 400 daily routes.",
          "Turned Figma designs into a library of 40+ accessible React components shared across three internal apps.",
        ],
      },
    ],
    projects: [
      { name: "Bandejão PUC", with: "Next.js, Supabase, PostgreSQL, PWA", lines: ["Built a progressive web app that publishes the PUC-SP cafeteria menu and live queue estimates, used by about 2,000 students each month."] },
      { name: "pix-kit", with: "TypeScript, open source", lines: ["Published an npm library that generates and validates Pix payment QR codes, with full test coverage and 300+ GitHub stars."] },
      { name: "Rota Segura", with: "React Native, FastAPI, PostGIS", lines: ["Led a team of four to build in 36 hours a mobile app that suggests well-lit walking routes around campus using open city data."] },
    ],
    study: ["B.S. in Computer Science", "Pontifical Catholic University of São Paulo (PUC-SP)", "2022 – 2026 (Expected)"],
    extra: "Member, PUC Tech League; Teaching Assistant, Data Structures (2023); Organizer, PUC-SP Academic Week (2024).",
    skills: [
      ["Languages", "TypeScript, JavaScript, Python, Go, SQL, HTML/CSS"],
      ["Frontend", "React, Next.js, TailwindCSS, React Query, Playwright"],
      ["Backend", "Node.js, NestJS, FastAPI, REST, gRPC, Kafka, WebSockets"],
      ["Data & Cloud", "PostgreSQL, Redis, Prisma, Docker, AWS (ECS, S3, RDS), Vercel"],
    ],
  },
  "pt-BR": {
    contact: `São Paulo, Brasil | ${person.email} | ${person.github} | LinkedIn | Portfólio`,
    heads: ["Experiência", "Projetos", "Formação", "Habilidades Técnicas"],
    jobs: [
      {
        at: "Lumen Labs",
        place: "São Paulo, Brasil",
        role: "Engenheiro Full Stack Júnior",
        when: "fevereiro de 2025 – atual",
        lines: [
          "Entrego funcionalidades de ponta a ponta em uma plataforma B2B de agendamento usada por 1.200 clínicas, das migrações em PostgreSQL e APIs em Node.js às telas em React.",
          "Reduzi o tempo mediano de carregamento do painel principal de 3,8 s para 1,1 s com paginação por cursor, cache em Redis e gráficos sob demanda.",
          "Construí a integração de cobrança com a Stripe (assinaturas, webhooks, novas tentativas idempotentes), que processa mais de R$ 2 mi por mês sem cobrança em dobro.",
          "Reviso pull requests e oriento dois estagiários em testes; levei a cobertura de testes do backend de 41% para 78%.",
        ],
      },
      {
        at: "Trilha",
        place: "São Paulo, Brasil (híbrido)",
        role: "Estagiário de Engenharia de Software",
        when: "julho de 2024 – janeiro de 2025",
        lines: [
          "Construí a API de progresso dos cursos em TypeScript e NestJS para 30.000 alunos, com acesso por perfil para professores e administradores.",
          "Reescrevi o editor de questionários em React com arrastar e soltar e salvamento automático, com 35% menos erros de conteúdo.",
          "Configurei pipelines no GitHub Actions com lint, testes e ambientes de prévia em cada pull request.",
        ],
      },
      {
        at: "Quintal Logística",
        place: "São Paulo, Brasil",
        role: "Estagiário de Desenvolvimento Frontend",
        when: "janeiro de 2024 – junho de 2024",
        lines: [
          "Desenvolvi um mapa de rastreamento de entregas em tempo real com Next.js e WebSockets, cobrindo 400 rotas diárias.",
          "Transformei designs do Figma em uma biblioteca com mais de 40 componentes React acessíveis, usada em três sistemas internos.",
        ],
      },
    ],
    projects: [
      { name: "Bandejão PUC", with: "Next.js, Supabase, PostgreSQL, PWA", lines: ["Construí um app web que publica o cardápio do refeitório da PUC-SP e a fila ao vivo, usado por cerca de 2.000 alunos por mês."] },
      { name: "pix-kit", with: "TypeScript, código aberto", lines: ["Publiquei uma biblioteca npm que gera e valida QR codes de Pix, com cobertura total de testes e mais de 300 estrelas no GitHub."] },
      { name: "Rota Segura", with: "React Native, FastAPI, PostGIS", lines: ["Liderei um time de quatro pessoas para criar em 36 horas um app que sugere rotas a pé bem iluminadas perto do campus."] },
    ],
    study: ["Bacharelado em Ciência da Computação", "Pontifícia Universidade Católica de São Paulo (PUC-SP)", "2022 – 2026 (previsão)"],
    extra: "Membro da PUC Tech League; monitor de Estruturas de Dados (2023); organizador da Semana Acadêmica da PUC-SP (2024).",
    skills: [
      ["Linguagens", "TypeScript, JavaScript, Python, Go, SQL, HTML/CSS"],
      ["Frontend", "React, Next.js, TailwindCSS, React Query, Playwright"],
      ["Backend", "Node.js, NestJS, FastAPI, REST, gRPC, Kafka, WebSockets"],
      ["Dados e nuvem", "PostgreSQL, Redis, Prisma, Docker, AWS (ECS, S3, RDS), Vercel"],
    ],
  },
});

const Head = ({ children }: { children: ReactNode }) => <p className="mb-[0.7cqw] mt-[1.7cqw] border-b border-ink/70 text-[2.05cqw] leading-[1.25] [font-variant:small-caps]">{children}</p>;
const Line = ({ children }: { children: ReactNode }) => (
  <li className="flex gap-[1cqw]">
    <span aria-hidden>•</span>
    <span className="min-w-0 flex-1">{children}</span>
  </li>
);

export function Paper({ lang, first, line, className = "" }: { lang: "en" | "pt-BR"; first?: ReactNode[]; line?: (job: number, i: number, text: string) => ReactNode; className?: string }) {
  const r = resume[lang];
  return (
    <div data-theme="light" className={`@container bg-white font-['Times_New_Roman',Times,serif] text-ink ${className}`}>
      <div className="px-[6cqw] pb-[6cqw] pt-[5cqw] text-[1.72cqw] leading-[1.34]">
        <p className="text-center text-[4.4cqw] font-bold leading-none">{person.name}</p>
        <p className="mt-[1.1cqw] text-center text-[1.55cqw]">{r.contact}</p>
        <Head>{r.heads[0]}</Head>
        {r.jobs.map((j, k) => (
          <div key={j.at} className="mb-[1cqw]">
            <p className="flex justify-between gap-[2cqw] text-[1.85cqw] font-bold">
              {j.at} <span className="font-normal">{j.place}</span>
            </p>
            <p className="flex justify-between gap-[2cqw] italic">
              {j.role} <span>{j.when}</span>
            </p>
            <ul className="ml-[2cqw] mt-[0.3cqw]">{k === 0 && first ? first.map((n, i) => <Line key={i}>{n}</Line>) : j.lines.map((text, i) => <Line key={i}>{line?.(k, i, text) ?? text}</Line>)}</ul>
          </div>
        ))}
        <Head>{r.heads[1]}</Head>
        {r.projects.map((p) => (
          <div key={p.name} className="mb-[0.7cqw]">
            <p>
              <b>{p.name}</b> | <i>{p.with}</i>
            </p>
            <ul className="ml-[2cqw]">
              {p.lines.map((l) => (
                <Line key={l}>{l}</Line>
              ))}
            </ul>
          </div>
        ))}
        <Head>{r.heads[2]}</Head>
        <p className="flex justify-between gap-[2cqw]">
          <span>
            <b>{r.study[0]}</b>, {r.study[1]}
          </span>
          <span className="shrink-0">{r.study[2]}</span>
        </p>
        <ul className="ml-[2cqw]">
          <Line>{r.extra}</Line>
        </ul>
        <Head>{r.heads[3]}</Head>
        {r.skills.map(([k, v]) => (
          <p key={k}>
            <b>{k}:</b> {v}
          </p>
        ))}
      </div>
    </div>
  );
}
