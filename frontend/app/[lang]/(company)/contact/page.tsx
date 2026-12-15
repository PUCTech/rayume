import Link from "next/link";
import { Bug, Mail, ShieldCheck } from "lucide-react";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { shareIn } from "../../share";
import { copy, localize } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { legal } from "../../legal/info";
import { Stamp } from "../stamp";

const serif = GeistSerifRegular.className;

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

// Three postcards, tilted a little from lg like they were dropped on a desk; straight on phones so they read cleanly.
const tilt = ["lg:-rotate-1", "lg:translate-y-6 lg:rotate-1", "lg:-rotate-[0.5deg]"];

export default async function Contact() {
  const lang = await getLang();
  const t = text[lang];
  const cards = t.cards.map(([title, body, label], i) => ({ Icon: icons[i], title, body, label, href: hrefs[i] }));
  return (
    <section className="mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 lg:pt-24">
      <div className="flex items-start justify-between gap-8">
        <div>
          <h1 className={`${serif} text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em]`}>{t.title}</h1>
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-ink/70">
            {t.lead}
          </p>
        </div>
        <Stamp className="relative mr-2 mt-2 shrink-0 max-sm:hidden" />
      </div>

      {/* white sheets keep their light look in dark mode */}
      <ul data-theme="light" className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {cards.map(({ Icon, title, body, label, href }, i) => (
          <li
            key={title}
            className={`flex flex-col rounded-2xl bg-white p-6 text-ink shadow-[0_20px_48px_-24px_rgb(22_27_34/0.45)] sm:p-7 ${tilt[i]}`}
          >
            <span className="grid size-10 place-items-center rounded-full bg-accent/10 text-accent-text">
              <Icon aria-hidden className="size-5" />
            </span>
            <h2 className={`${serif} mt-6 text-[1.75rem] leading-tight tracking-[-0.02em]`}>{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/70">{body}</p>
            {/* the dashed rule is the postcard's address line */}
            <div className="mt-auto pt-8">
              <a
                href={href}
                className="block border-t border-dashed border-ink/20 pt-4 font-medium break-all text-accent-text underline-offset-4 hover:underline"
              >
                {label}
              </a>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-16 text-[15px] text-ink/65 lg:mt-20">
        {t.curious[0]}
        <Link href={localize(lang, "/about")} className="font-medium text-accent-text underline underline-offset-2">
          {t.curious[1]}
        </Link>
        {t.curious[2]}
      </p>
    </section>
  );
}
