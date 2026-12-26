import Link from "next/link";
import { Bug, Mail, ShieldCheck } from "lucide-react";
import { shareIn } from "../../share";
import { copy, } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { legal } from "../../legal/info";
import { Stamp } from "../stamp";
import { Stagger, StaggerItem, pageTitle } from "@/components/site";
import { PageSky } from "../../page-sky";


export const generateMetadata = shareIn({
  en: ["Contact · Rayume", "How to reach the Rayume team: questions, bugs and your data."],
  "pt-BR": ["Contato · Rayume", "Como falar com o time do Rayume: dúvidas, bugs e seus dados."],
});

const text = copy({
  en: {
    cards: [
      ["Say hi", "Questions about Rayume, the project or the three of us. Press and partnerships too.", legal.contact],
      ["Report a bug", "Open an issue on GitHub with what you did and what you expected. It's the fastest way to a fix.", "Open an issue"],
      ["Your data", "To see, correct, export or erase what we hold about you. We answer these first.", legal.email],
    ],
    title: "Write to us",
    lead: "Three students read every message, usually between classes, so give us a few days.",
    curious: ["Curious who you're writing to? ", "Read our letter", "."],
  },
  "pt-BR": {
    cards: [
      ["Diga oi", "Dúvidas sobre o Rayume, o projeto ou nós três. Imprensa e parcerias também.", legal.contact],
      ["Relate um bug", "Abra uma issue no GitHub contando o que você fez e o que esperava. É o caminho mais rápido para a correção.", "Abrir uma issue"],
      ["Seus dados", "Para ver, corrigir, exportar ou apagar o que guardamos sobre você. Respondemos esses primeiro.", legal.email],
    ],
    title: "Escreva pra gente",
    lead: "Três estudantes leem cada mensagem, normalmente entre uma aula e outra, então nos dê alguns dias.",
    curious: ["Quer saber para quem está escrevendo? ", "Leia nossa carta", "."],
  },
});

const icons = [Mail, Bug, ShieldCheck];
const hrefs = [`mailto:${legal.contact}`, "https://github.com/PUCTech/rayume/issues/new", `mailto:${legal.email}`];

// Three ways to reach us, as rows on one white sheet: what it's for on the left, the address to use on the right.
export default async function Contact() {
  const lang = await getLang();
  const t = text[lang];
  const cards = t.cards.map(([title, body, label], i) => ({ Icon: icons[i], title, body, label, href: hrefs[i] }));
  return (
    <div className="relative isolate">
    <PageSky />
    <section className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <div className="flex items-start justify-between gap-28">
        <div>
          <h1 className={`${pageTitle} max-w-[16ch]`}>{t.title}</h1>
          <p className="mt-5 max-w-[44ch] text-[17px] leading-[1.6] text-ink/70 sm:text-[18px]">{t.lead}</p>
        </div>
        <Stamp className="relative mr-2 mt-2 shrink-0 max-sm:hidden" />
      </div>

      <Stagger as="ul" className="mt-14 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card lg:mt-20">
        {cards.map(({ Icon, title, body, label, href }) => (
          <StaggerItem as="li" key={title}>
            <a href={href} className="group grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 p-6 transition duration-200 hover:bg-ink/[0.02] sm:p-8 lg:grid-cols-[2.5rem_minmax(0,1fr)_auto] lg:items-center lg:gap-x-6">
              <span className="grid size-10 place-items-center rounded-full bg-accent/10 text-accent-text">
                <Icon aria-hidden className="size-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="font-heading block text-[22px] leading-tight tracking-[-0.01em]">{title}</span>
                <span className="mt-1.5 block max-w-[52ch] text-[15px] leading-relaxed text-ink/70">{body}</span>
              </span>
              <span className="col-start-2 inline-flex items-center gap-2 text-[15px] font-medium text-accent-text lg:col-start-3 lg:justify-self-end">
                <span className="break-all underline decoration-current/30 underline-offset-4 transition group-hover:decoration-current">{label}</span>
              </span>
            </a>
          </StaggerItem>
        ))}
      </Stagger>

      <p className="mt-12 text-[15px] text-ink/70">
        {t.curious[0]}
        <Link href={"/about"} className="font-medium text-accent-text underline underline-offset-2">
          {t.curious[1]}
        </Link>
        {t.curious[2]}
      </p>
    </section>
    </div>
  );
}
