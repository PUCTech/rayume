"use client";

import { AnimatePresence, motion } from "motion/react";
import { extensionUrl } from "@/lib/extension";
import { copy } from "@/lib/i18n";
import { ButtonLink, ease } from "@/components/site";
import { Check, CircleNotch, FileText } from "@/components/icons";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { BrandLogo } from "../brand-logo";
import { job, otherJobs } from "../story";
import { Chapter, Statement, useSteps } from "../kit";

const text = copy({
  en: {
    title: "Start where you found the job.",
    rest: "The extension reads the posting for you, tells you how well you fit, and starts the resume right there.",
    get: "Get the extension",
    sites: "Works on LinkedIn, Greenhouse, Lever, Ashby, Workday, Indeed, Gupy and most career pages.",
    about: "About the job",
    need: "What we’re looking for",
    fit: "Your fit",
    have: "On your resume",
    miss: "Not on it yet",
    tailor: "Tailor my resume",
    writing: "Writing your version",
    ready: "Resume ready, 1 page",
    alt: "The Rayume extension reading two job postings, scoring each one against Lucas's resume and tailoring it",
    posts: [
      {
        role: "Backend Engineer",
        meta: "São Paulo, hybrid. Posted 3 days ago",
        about: "You’ll join the payments team, the group behind every card purchase and Pix transfer our customers make. We build small services in *Go* that talk to each other through *Kafka*, and we care about what happens when one of them fails at three in the morning.",
        list: ["Experience shipping services in *Go* or a similar language", "Comfort with *PostgreSQL* and data that can’t be wrong", "You’ve worked with *gRPC* or designed an API other teams use", "Some exposure to *Kubernetes* is a plus"],
        have: ["Go", "PostgreSQL", "Kafka", "gRPC"],
        miss: "Kubernetes",
      },
      {
        role: "New Grad Engineer",
        meta: "Remote, Brazil. Posted yesterday",
        about: "New grads here ship to production in their first weeks. You’ll own a part of an *API* that businesses rely on to get paid, write the *tests* that keep it honest, and read a lot of code from people who have done this for years.",
        list: ["You’ve built something real in *Go*, *TypeScript* or Ruby", "You write *tests* before someone asks for them", "You can explain a trade-off in plain words", "Knowing *Ruby* helps, and you can learn it here"],
        have: ["API", "Go", "TypeScript", "Tests"],
        miss: "Ruby",
      },
    ],
  },
  "pt-BR": {
    title: "Comece de onde você achou a vaga.",
    rest: "A extensão lê o anúncio por você, diz o quanto a vaga combina e começa o currículo ali mesmo.",
    get: "Baixar a extensão",
    sites: "Funciona no LinkedIn, Greenhouse, Lever, Ashby, Workday, Indeed, Gupy e na maioria das páginas de carreira.",
    about: "Sobre a vaga",
    need: "O que buscamos",
    fit: "O quanto combina",
    have: "No seu currículo",
    miss: "Ainda não está nele",
    tailor: "Adaptar meu currículo",
    writing: "Escrevendo a sua versão",
    ready: "Currículo pronto, 1 página",
    alt: "A extensão do Rayume lendo duas vagas, dizendo o quanto cada uma combina com o currículo do Lucas e adaptando",
    posts: [
      {
        role: "Engenheiro de Backend",
        meta: "São Paulo, híbrido. Publicada há 3 dias",
        about: "Você vai entrar no time de pagamentos, o grupo por trás de cada compra no cartão e de cada Pix dos nossos clientes. Construímos serviços pequenos em *Go* que conversam pelo *Kafka*, e a gente se importa com o que acontece quando um deles cai às três da manhã.",
        list: ["Experiência colocando serviços em *Go* ou linguagem parecida no ar", "Segurança com *PostgreSQL* e dados que não podem estar errados", "Já trabalhou com *gRPC* ou desenhou uma API que outros times usam", "Algum contato com *Kubernetes* é um diferencial"],
        have: ["Go", "PostgreSQL", "Kafka", "gRPC"],
        miss: "Kubernetes",
      },
      {
        role: "Engenheiro Recém-formado",
        meta: "Remoto, Brasil. Publicada ontem",
        about: "Aqui, quem acabou de se formar coloca código em produção nas primeiras semanas. Você vai cuidar de parte de uma *API* que empresas usam para receber, escrever os *testes* que a mantêm honesta e ler muito código de quem faz isso há anos.",
        list: ["Já construiu algo de verdade em *Go*, *TypeScript* ou Ruby", "Escreve *testes* antes que alguém peça", "Explica uma escolha técnica em palavras simples", "Saber *Ruby* ajuda, e dá para aprender aqui"],
        have: ["API", "Go", "TypeScript", "Testes"],
        miss: "Ruby",
      },
    ],
  },
});

const companies = [job, otherJobs[1]];
const HOLDS = [1500, 1500, 800, 1700, 1500, 1500, 800, 2600];

export function Extension() {
  const t = text[useLang()];
  const { ref, still, step } = useSteps<HTMLDivElement>(HOLDS);
  const at = Math.floor(step / 4);
  const beat = step % 4;
  const post = t.posts[at];
  const c = companies[at];
  const quick = still ? { duration: 0 } : { duration: 0.32, ease };
  let mark = 0;
  const read = (s: string) =>
    s.split("*").map((part, i) => {
      if (i % 2 === 0) return part;
      const n = mark++;
      const miss = part === post.miss;
      return (
        <motion.mark
          key={i}
          initial={{ backgroundSize: "0% 100%" }}
          animate={{ backgroundSize: "100% 100%" }}
          transition={still ? { duration: 0 } : { duration: 0.22, delay: 0.25 + n * 0.13, ease: "linear" }}
          className={`rounded-[3px] bg-transparent bg-no-repeat px-0.5 font-medium text-ink ${miss ? "bg-[linear-gradient(color-mix(in_oklab,var(--color-warning)_24%,transparent),color-mix(in_oklab,var(--color-warning)_24%,transparent))]" : "bg-[linear-gradient(var(--color-sky),var(--color-sky))]"}`}
        >
          {part}
        </motion.mark>
      );
    });

  return (
    <Chapter ground="right" id="extension" labelledBy="extension-title">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <Statement id="extension-title" rest={t.rest}>
          {t.title}
        </Statement>
        <ButtonLink href={extensionUrl} variant="secondary" size="lg" className="shrink-0 self-start md:mb-1 md:self-auto">
          {t.get}
        </ButtonLink>
      </div>

      <div ref={ref} role="img" aria-label={t.alt} className="mt-10 md:mt-16">
        <div aria-hidden className="grid h-[46rem] grid-rows-[1fr_auto] overflow-hidden rounded-2xl bg-surface shadow-float lg:h-[33rem] lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.article key={at} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.16 }} className="min-h-0 overflow-hidden p-6 md:p-10">
              <div className="flex items-start gap-4">
                <BrandLogo src={c.logo} color={c.brand} size={26} tile />
                <div>
                  <p className="text-[21px] font-medium leading-7 tracking-[-0.02em] md:text-[25px] md:leading-8">{post.role}</p>
                  <p className="text-[14px] leading-6 text-ink/65">
                    {c.company}, {post.meta}
                  </p>
                </div>
              </div>
              <p className="mt-7 text-[16px] font-medium">{t.about}</p>
              <p className="mt-2 max-w-[72ch] text-[15px] md:text-[16px] leading-[1.65] text-ink/75">{read(post.about)}</p>
              <p className="mt-6 text-[16px] font-medium">{t.need}</p>
              <ul className="mt-2 max-w-[72ch] list-disc space-y-1.5 pl-5 text-[15px] md:text-[16px] leading-[1.6] text-ink/75 marker:text-ink/30">
                {post.list.map((l) => (
                  <li key={l}>{read(l)}</li>
                ))}
              </ul>
            </motion.article>
          </AnimatePresence>

          <div className="flex flex-col bg-wash p-5 md:p-7">
            <p className="flex items-center gap-2 text-[14px] font-medium max-lg:hidden">
              <Mark className="h-4 w-auto" /> Rayume
            </p>
            <div className="flex items-end justify-between lg:mt-8 lg:block">
              <p className="text-[13px] text-ink/65 max-lg:pb-2">{t.fit}</p>
              <p className="font-heading text-[44px] leading-none tracking-[-0.05em] tabular-nums lg:mt-1 lg:text-[76px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={`${at}-${beat > 0}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.18 }} className={`inline-block ${beat ? "" : "text-ink/20"}`}>
                    {beat ? c.fit : "00"}
                  </motion.span>
                </AnimatePresence>
                <span className="text-[0.36em] tracking-[-0.02em] text-ink/60">/100</span>
              </p>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.08] lg:mt-5">
              <motion.div initial={false} animate={{ scaleX: beat ? c.fit / 100 : 0 }} transition={still ? { duration: 0 } : { duration: 0.6, ease }} className="h-full origin-left rounded-full bg-accent-deep" />
            </div>
            <p className="mt-6 text-[13px] text-ink/65 max-lg:hidden">{t.have}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5 lg:mt-2">
              {[...post.have, post.miss].map((k, i) => (
                <motion.li key={k} initial={false} animate={{ opacity: beat ? 1 : 0, scale: beat ? 1 : 0.85 }} transition={{ ...quick, delay: still || beat !== 1 ? 0 : 0.12 + i * 0.07 }} className={`rounded-lg px-2.5 py-1 text-[13px] font-medium leading-5 ${i < 4 ? "bg-sky text-accent-text" : "bg-[color-mix(in_oklab,var(--color-warning)_14%,var(--color-surface))] text-warning-text lg:hidden"}`}>
                  {k}
                </motion.li>
              ))}
            </ul>
            <p className="mt-5 text-[13px] text-ink/65 max-lg:hidden">{t.miss}</p>
            <motion.p initial={false} animate={{ opacity: beat ? 1 : 0 }} transition={{ ...quick, delay: still || beat !== 1 ? 0 : 0.45 }} className="mt-2 w-fit rounded-lg bg-[color-mix(in_oklab,var(--color-warning)_14%,var(--color-surface))] px-2.5 py-1 text-[13px] font-medium leading-5 text-warning-text max-lg:hidden">
              {post.miss}
            </motion.p>
            <div className={`relative mt-5 grid h-12 place-items-center rounded-full text-[15px] font-medium transition-colors duration-300 lg:mt-auto ${beat === 3 ? "bg-mint text-success-text" : "bg-accent-deep text-white"}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={Math.max(1, beat)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={quick} className="flex items-center gap-2 whitespace-nowrap">
                  {beat === 3 ? <FileText className="size-4" /> : beat === 2 ? <CircleNotch className="size-4 animate-spin motion-reduce:animate-none" /> : null}
                  {beat === 3 ? t.ready : beat === 2 ? t.writing : t.tailor}
                  {beat === 3 && <Check weight="bold" className="size-4" />}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-6 max-w-[80ch] text-[15px] leading-6 text-ink/70">{t.sites}</p>
    </Chapter>
  );
}
