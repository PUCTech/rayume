"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { ease } from "@/components/site";
import { Check } from "@/components/icons";
import { useLang } from "../lang";
import { Morph, useSteps } from "../(home)/kit";
import { AsciiEye } from "../(home)/sections/ascii-eye";

const text = copy({
  en: {
    bullet: {
      head: "Projects",
      name: "Campus app",
      with: "React Native, Firebase",
      weak: "Built a campus app using React Native and Firebase.",
      strong: "Built the class-schedule screen used by 1,200 students, cutting load time from 3.1 s to 0.8 s.",
      keys: ["1,200 students", "3.1", "0.8"],
    },
    repo: {
      bio: "CS student at PUC-SP. I build backends in Python and Go.",
      pinned: "Pinned",
      weak: ["my-app", "Final project. Made with React."],
      strong: ["bandejao", "Today’s menu for the 4 PUC-SP cafeterias. 300 weekly users."],
      stack: "Next.js, PostgreSQL",
    },
    ats: ["One column", "No tables for layout", "Contact details in the body", "Plain section headings"],
    ask: {
      to: "To Marina, engineer",
      weak: "Hi, can you refer me to your company? Here is my CV.",
      strong: "Hi Marina, I’m a CS student at PUC-SP too. I’m applying for the 2027 backend internship on your team. Would you be open to referring me?",
      keys: ["2027", "backend", "internship"],
      why: ["Who you are", "Which job", "One small ask"],
    },
    rounds: [
      ["Recruiter screen", "“Tell me about yourself.”"],
      ["Take-home or online test", "“Show how you think it through.”"],
      ["Technical interview", "“Talk while you write the code.”"],
      ["Behavioral", "“When did something go wrong?”"],
    ],
    offer: {
      title: "R$ 5,000 a month, over a year",
      rows: ["12 salaries", "13th salary", "Vacation third", "FGTS"],
      sums: ["R$ 60,000", "R$ 65,000", "R$ 66,667", "about R$ 72,000"],
      base: "R$ 60,000",
    },
    verbs: [
      ["Responsible for", "Wrote", "the FastAPI backend"],
      ["Helped with", "Migrated", "40 components"],
      ["Spearheaded", "Built", "a Python pipeline"],
    ],
  },
  "pt-BR": {
    bullet: {
      head: "Projetos",
      name: "App de campus",
      with: "React Native, Firebase",
      weak: "Desenvolvi um app para o campus usando React Native e Firebase.",
      strong: "Desenvolvi a tela de horários usada por 1.200 alunos, reduzindo o carregamento de 3,1 s para 0,8 s.",
      keys: ["1.200 alunos", "3,1", "0,8"],
    },
    repo: {
      bio: "Estudante de Computação na PUC-SP. Faço backends em Python e Go.",
      pinned: "Fixados",
      weak: ["meu-app", "Projeto final. Feito com React."],
      strong: ["bandejao", "O cardápio do dia dos 4 bandejões da PUC-SP. 300 usuários por semana."],
      stack: "Next.js, PostgreSQL",
    },
    ats: ["Uma coluna só", "Sem tabelas no layout", "Contato no corpo da página", "Títulos de seção simples"],
    ask: {
      to: "Para Marina, engenheira",
      weak: "Oi, você pode me indicar na sua empresa? Segue meu CV.",
      strong: "Oi, Marina! Também faço Computação na PUC-SP. Estou me candidatando ao estágio de backend 2027 no seu time. Você toparia me indicar?",
      keys: ["estágio", "backend", "2027"],
      why: ["Quem é você", "Qual vaga", "Um pedido pequeno"],
    },
    rounds: [
      ["Conversa com o recrutador", "“Me fale sobre você.”"],
      ["Teste online ou desafio", "“Mostre como você pensou.”"],
      ["Entrevista técnica", "“Fale enquanto escreve o código.”"],
      ["Comportamental", "“Quando algo deu errado?”"],
    ],
    offer: {
      title: "R$ 5.000 por mês, em um ano",
      rows: ["12 salários", "13º salário", "Terço de férias", "FGTS"],
      sums: ["R$ 60.000", "R$ 65.000", "R$ 66.667", "cerca de R$ 72.000"],
      base: "R$ 60.000",
    },
    verbs: [
      ["Responsável pelo", "Escrevi", "o backend em FastAPI"],
      ["Auxiliei na", "Migrei", "40 componentes"],
      ["Capitaneei", "Construí", "um pipeline em Python"],
    ],
  },
});

const card = "w-full rounded-2xl bg-surface shadow-float";
const swap = (still: boolean) => (still ? { duration: 0 } : { duration: 0.4, ease });

function Bullet() {
  const t = text[useLang()].bullet;
  const { ref, still, step } = useSteps<HTMLDivElement>([1500, 900, 4200]);
  return (
    <div ref={ref} data-theme="light" className="w-full max-w-[28rem] rounded-[6px] bg-white px-7 pb-7 pt-6 font-serif text-ink shadow-float">
      <p className="border-b border-ink/70 pb-1 text-[15px] font-semibold">{t.head}</p>
      <p className="mt-2.5 flex justify-between gap-3 text-[14px]">
        <span className="font-semibold">{t.name}</span>
        <span className="text-ink/70">{t.with}</span>
      </p>
      <div className="mt-2 grid min-h-[5rem] grid-cols-[0.9rem_1fr] text-[16px] leading-[1.55]">
        <span>•</span>
        <span className={`transition-colors duration-300 ${step === 1 ? "text-ink/45 line-through" : ""}`}>
          <Morph text={step < 2 ? t.weak : t.strong} keys={t.keys} color="var(--color-accent-text)" still={still} />
        </span>
      </div>
    </div>
  );
}

function Repo() {
  const t = text[useLang()].repo;
  const { ref, still, step } = useSteps<HTMLDivElement>([1900, 4200]);
  const [name, about] = step ? t.strong : t.weak;
  return (
    <div ref={ref} className={`${card} max-w-[22rem] p-5`}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint text-[14px] font-medium text-accent-text">LM</span>
        <p className="text-[13px] leading-[1.4] text-ink/75">{t.bio}</p>
      </div>
      <p className="mt-4 text-[13px] font-medium">{t.pinned}</p>
      <div className={`mt-2 h-[7.4rem] rounded-xl border p-3.5 transition-colors duration-500 ${step ? "border-accent-text/40 bg-tint" : "border-ink/10"}`}>
        <p className="font-mono text-[13px] font-medium text-accent-text">
          <Morph text={name} still={still} />
        </p>
        <p className="mt-1.5 text-[13px] leading-[1.45] text-ink/80">
          <Morph text={about} still={still} />
        </p>
        <p className={`mt-1.5 text-[12px] text-ink/70 transition-opacity duration-500 ${step ? "" : "opacity-0"}`}>{t.stack}</p>
      </div>
    </div>
  );
}

function Ats() {
  const t = text[useLang()].ats;
  const { ref, running, step } = useSteps<HTMLDivElement>([700, 800, 800, 800, 3200]);
  const done = step === 4;
  return (
    <div ref={ref} className={`${card} max-w-[22rem] px-5 pb-5 pt-4`}>
      <div className="mx-auto w-[13rem]">
        <AsciiEye mood={done ? "passes" : "reading"} line={step / 4} moving={running} />
      </div>
      <ul className="mt-3 space-y-2">
        {t.map((line, i) => (
          <li key={line} className={`flex items-center gap-2.5 text-[13px] transition-colors duration-300 ${i < step ? "text-ink" : "text-ink/65"}`}>
            <span className={`grid size-4.5 place-items-center rounded-full transition-colors duration-300 ${i < step ? "bg-success text-white" : "bg-ink/10 text-transparent"}`}>
              <Check weight="bold" className="size-2.5" />
            </span>
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Ask() {
  const t = text[useLang()].ask;
  const { ref, still, step } = useSteps<HTMLDivElement>([1700, 700, 500, 500, 3600]);
  return (
    <div ref={ref} className={`${card} max-w-[22rem] p-5`}>
      <p className="border-b border-ink/10 pb-3 text-[13px] text-ink/70">{t.to}</p>
      <div className="min-h-[7.4rem] pt-3 text-[14px] leading-[1.5]">
        <Morph text={step ? t.strong : t.weak} keys={t.keys} color="var(--color-accent-text)" still={still} />
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {t.why.map((w, i) => (
          <li key={w} className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors duration-300 ${step > i + 1 ? "bg-mint text-success-text" : "bg-ink/[0.05] text-ink/70"}`}>
            {w}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Rounds() {
  const rounds = text[useLang()].rounds;
  const { ref, still, step } = useSteps<HTMLDivElement>(rounds.map(() => 1900), 0);
  return (
    <div ref={ref} className={`${card} max-w-[21rem] p-2.5`}>
      {rounds.map(([name, said], i) => (
        <div key={name} className="relative rounded-xl px-3.5 py-2.5">
          {i === step && <motion.span layoutId="round" transition={swap(still)} className="absolute inset-0 rounded-xl bg-tint" />}
          <p className="relative flex items-center gap-2.5 text-[14px] font-medium">
            <span className={`size-2 rounded-full transition-colors duration-300 ${i <= step ? "bg-accent-deep" : "bg-ink/20"}`} />
            {name}
          </p>
          <p className={`relative mt-1 pl-[1.15rem] text-[13px] transition-colors duration-300 ${i === step ? "text-ink/80" : "text-ink/65"}`}>{said}</p>
        </div>
      ))}
    </div>
  );
}

const parts = [60, 5, 1.7, 5.3];
const fills = ["bg-accent-deep", "bg-accent-deep/75", "bg-accent-deep/55", "bg-accent-deep/40"];

function Offer() {
  const t = text[useLang()].offer;
  const { ref, still, step } = useSteps<HTMLDivElement>([1300, 1000, 1000, 3800]);
  return (
    <div ref={ref} className={`${card} max-w-[22rem] p-5`}>
      <p className="text-[13px] text-ink/70">{t.title}</p>
      {["CLT", "PJ"].map((kind, k) => (
        <div key={kind} className="mt-4">
          <p className="flex items-baseline justify-between text-[14px]">
            <span className="font-medium">{kind}</span>
            <span className="tabular-nums">{k ? t.base : <Morph text={t.sums[step]} still={still} quick />}</span>
          </p>
          <span className="mt-2 flex h-7 gap-[2px]">
            {parts.slice(0, k ? 1 : 4).map((p, i) => (
              <motion.span key={i} initial={false} animate={{ width: i <= step || k ? `${(p / 72) * 100}%` : "0%" }} transition={swap(still)} className={`h-full rounded-[4px] ${k ? "bg-ink/25" : fills[i]}`} />
            ))}
          </span>
        </div>
      ))}
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
        {t.rows.map((r, i) => (
          <li key={r} className={`flex items-center gap-2 transition-colors duration-300 ${i <= step ? "text-ink" : "text-ink/65"}`}>
            <span className={`size-2.5 rounded-[3px] ${fills[i]}`} />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Verbs() {
  const verbs = text[useLang()].verbs;
  const { ref, still, step } = useSteps<HTMLDivElement>([1100, 1700, 1100, 1700, 1100, 1700], 1);
  const [weak, strong, what] = verbs[step >> 1];
  const fixed = step % 2 === 1;
  return (
    <div ref={ref} className="grid w-full max-w-[24rem] font-heading text-[30px] leading-[1.15] tracking-[-0.03em] md:text-[40px]">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.p key={weak} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={swap(still)}>
          <span className={`block transition-colors duration-300 ${fixed ? "text-ink/65 line-through decoration-2" : ""}`}>{weak}</span>
          <span className={`block text-accent-text transition duration-500 motion-reduce:transition-none ${fixed ? "" : "translate-y-2 opacity-0"}`}>{strong}</span>
          <span className="block">{what}</span>
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

const scenes: Record<string, () => ReactNode> = {
  "resume-guide": Bullet,
  "github-profile": Repo,
  "ats-checklist": Ats,
  applications: Ask,
  "interview-prep": Rounds,
  "first-offer": Offer,
  blog: Verbs,
};

export function Scene({ slug }: { slug: string }) {
  const Piece = scenes[slug];
  return Piece ? <Piece /> : null;
}
