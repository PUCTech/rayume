"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { copy } from "@/lib/i18n";
import { Button, SectionHead, ease, useStill } from "@/components/site";
import { Check, Copy } from "@/components/icons";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useLang } from "../lang";
import { Ground } from "../(home)/kit";

type Phrase = { name: string; use: string; body: string; href: string };

const text = copy({
  en: {
    title: "Words you can copy.",
    lead: "Fill in the blue parts with your own facts. The guide behind each one says why it works.",
    copy: "Copy",
    copied: "Copied",
    why: "Why it works",
    list: [
      {
        name: "Ask for a referral",
        use: "To someone you share a school, a club or a project with.",
        href: "/resources/applications#referrals",
        body: "Hi [name], I'm a [year] CS student at [university] too. I'm applying for the [role] on your team: [link].\n\nWould you be open to referring me? I've attached my resume and a two-line summary you could paste.\n\nNo worries at all if not.",
      },
      {
        name: "Write to a stranger",
        use: "To an engineer whose post, talk or repository you really read.",
        href: "/resources/applications#cold-messages",
        body: "Hi [name], I read your post on [topic]. I'm a CS student building something similar for [your project].\n\nCould I ask you one question about how you handled [the part you're stuck on]? Happy to keep it to email.",
      },
      {
        name: "Follow up",
        use: "To the recruiter, once, after two weeks with no answer.",
        href: "/resources/applications#tracking",
        body: "Hi [name], I applied for the [role] on [date] and I'm still interested.\n\nIs there any news on the next step, or anything else I can send you?\n\nThank you, [your name]",
      },
      {
        name: "Introduce your GitHub",
        use: "In the README at the top of your profile.",
        href: "/resources/github-profile#profile-readme",
        body: "CS student at [university], graduating [month and year]. I build [backends, apps, data] in [languages].\n\nRight now: [project], which [what it does, for whom].\nShipped: [project], [one number].\nReach me: [email or LinkedIn].",
      },
      {
        name: "Ask the interviewer",
        use: "In the last five minutes, when they ask if you have questions.",
        href: "/resources/interview-prep#questions",
        body: "What does the first 90 days look like for someone in this role?\n\nHow is code reviewed, and how quickly do juniors get feedback?\n\nWhat has the team shipped recently?\n\nWhen should I expect to hear back?",
      },
      {
        name: "Ask for more",
        use: "By email, after you have the offer in writing.",
        href: "/resources/first-offer#how-to-ask",
        body: "Thank you, I'm really excited about the team and I'd like to make this work.\n\nBased on what I've seen for [role] in [city], I was expecting closer to [amount]. Is there flexibility on the base, or on [a sign-on bonus]?",
      },
    ] as Phrase[],
  },
  "pt-BR": {
    title: "Textos para copiar.",
    lead: "Troque as partes em azul pelos seus fatos. O guia de cada texto explica por que ele funciona.",
    copy: "Copiar",
    copied: "Copiado",
    why: "Por que funciona",
    list: [
      {
        name: "Pedir uma indicação",
        use: "Para alguém que tem a faculdade, um clube ou um projeto em comum com você.",
        href: "/resources/applications#referrals",
        body: "Oi, [nome]! Também faço Computação na [universidade], estou no [ano]. Estou me candidatando à vaga de [cargo] no seu time: [link].\n\nVocê toparia me indicar? Mando em anexo o currículo e um resumo de duas linhas para você colar.\n\nSem problema nenhum se não der.",
      },
      {
        name: "Escrever a quem não conhece",
        use: "Para quem escreveu um post, deu uma palestra ou fez um repositório que você leu mesmo.",
        href: "/resources/applications#cold-messages",
        body: "Oi, [nome]! Li seu post sobre [assunto]. Faço Computação e estou construindo algo parecido em [seu projeto].\n\nPosso te fazer uma pergunta sobre como vocês resolveram [a parte em que você travou]? Pode ser por email.",
      },
      {
        name: "Cobrar uma resposta",
        use: "Para quem cuida da vaga, uma vez só, depois de duas semanas sem resposta.",
        href: "/resources/applications#tracking",
        body: "Oi, [nome]! Eu me candidatei à vaga de [cargo] em [data] e continuo com interesse.\n\nVocê tem alguma novidade sobre a próxima etapa, ou posso mandar mais alguma coisa?\n\nAgradeço desde já, [seu nome]",
      },
      {
        name: "Apresentar seu GitHub",
        use: "No README que aparece no topo do seu perfil.",
        href: "/resources/github-profile#profile-readme",
        body: "Estudante de Computação na [universidade], formatura em [mês e ano]. Faço [backends, apps, dados] em [linguagens].\n\nAgora: [projeto], que [o que faz e para quem].\nNo ar: [projeto], [um número].\nContato: [email ou LinkedIn].",
      },
      {
        name: "Perguntar na entrevista",
        use: "Nos últimos cinco minutos, quando perguntarem se você tem dúvidas.",
        href: "/resources/interview-prep#questions",
        body: "Como são os primeiros 90 dias de alguém nesta vaga?\n\nComo funciona o code review, e em quanto tempo os juniores recebem feedback?\n\nO que o time entregou recentemente?\n\nQuando devo ter retorno?",
      },
      {
        name: "Pedir mais",
        use: "Por email, depois de receber a proposta por escrito.",
        href: "/resources/first-offer#how-to-ask",
        body: "Agradeço muito, gostei demais do time e quero que isso dê certo.\n\nPelo que vi para [cargo] em [cidade], eu esperava algo mais perto de [valor]. Existe flexibilidade no salário base, ou em [um bônus de contratação]?",
      },
    ] as Phrase[],
  },
});

const parts = (body: string) =>
  body.split(/(\[[^\]]+\])/).map((p, i) =>
    p.startsWith("[") ? (
      <mark key={i} className="rounded-[4px] bg-tint px-[3px] py-0.5 text-accent-text">
        {p.slice(1, -1)}
      </mark>
    ) : (
      p
    ),
  );

export function Phrases() {
  const t = text[useLang()];
  const still = useStill();
  const [at, setAt] = useState(0);
  const { isCopied, copyToClipboard } = useCopyToClipboard({ copiedDuration: 2000 });
  const p = t.list[at];
  return (
    <section aria-labelledby="phrases" className="relative isolate mt-24 lg:mt-36">
      <Ground side="left" />
      <SectionHead id="phrases" title={t.title} lead={t.lead} />
      <div className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-12 lg:gap-8">
        <ul className="flex flex-wrap gap-2 lg:col-span-4 lg:flex-col lg:gap-0 lg:self-start lg:divide-y lg:divide-ink/10 lg:border-y lg:border-ink/10">
          {t.list.map((x, i) => (
            <li key={x.name}>
              <button
                type="button"
                aria-pressed={i === at}
                onClick={() => setAt(i)}
                className={`flex min-h-11 w-full items-center gap-3 text-left text-[15px] transition-colors duration-200 max-lg:rounded-full max-lg:px-4 lg:min-h-[3.75rem] lg:text-[17px] ${i === at ? "font-medium text-accent-text max-lg:bg-tint" : "text-ink/80 hover:text-ink max-lg:bg-surface max-lg:shadow-card"}`}
              >
                <span aria-hidden className={`h-5 w-0.5 rounded-full transition-colors duration-200 max-lg:hidden ${i === at ? "bg-accent-deep" : "bg-transparent"}`} />
                {x.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col rounded-2xl bg-surface shadow-float lg:col-span-8">
          <p className="border-b border-ink/10 px-5 py-4 text-[15px] leading-normal text-ink/70 sm:px-8">{p.use}</p>
          <div className="min-h-[19rem] flex-1 px-5 py-6 sm:min-h-[15rem] sm:px-8 sm:py-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={at} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={still ? { duration: 0 } : { duration: 0.22, ease }} className="max-w-[60ch] whitespace-pre-line text-[17px] leading-[1.7]">
                {parts(p.body)}
              </motion.p>
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-5 px-5 pb-6 sm:px-8 sm:pb-8">
            <Button onClick={() => copyToClipboard(p.body)} aria-live="polite">
              {isCopied ? <Check aria-hidden weight="bold" /> : <Copy aria-hidden />}
              {isCopied ? t.copied : t.copy}
            </Button>
            <Link href={p.href} className="text-[15px] text-accent-text underline decoration-current/40 underline-offset-[3px] transition hover:decoration-current">
              {t.why}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
