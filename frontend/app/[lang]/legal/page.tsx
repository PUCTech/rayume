import { shareIn } from "../share";
import { copy, localize } from "@/lib/i18n";
import { getLang } from "../server-lang";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { legal } from "./info";

const serif = GeistSerifRegular.className;

export const generateMetadata = shareIn({
  en: ["Legal · Rayume", "Rayume's privacy policy, terms of service and cookie policy."],
  "pt-BR": ["Legal · Rayume", "A política de privacidade, os termos de uso e a política de cookies do Rayume."],
});

// the parts people come here for (facts), each a line from the policies themselves; change them there first
const text = copy({
  en: {
    docs: [
      { href: "/legal/privacy", title: "Privacy Policy", body: "What we collect, who processes it with us, how long we keep it, and your rights under US state privacy laws." },
      { href: "/legal/terms", title: "Terms of Service", body: "Your account, your content, text the AI writes, what we can and can't promise, and how disputes are settled." },
      { href: "/legal/cookies", title: "Cookie Policy", body: "The cookies that keep you signed in and remember your language, and why there's no banner." },
    ],
    facts: [
      "We don't sell your data, show ads or use tracking cookies.",
      "Google's Gemini API writes and tailors your resumes, and isn't allowed to train on your text.",
      `Security logs are deleted after ${legal.logRetentionDays} days. Everything else stays until you ask us to erase it.`,
    ],
    title: "Legal",
    updated: `Updated ${legal.updated}`,
    english: "",
    short: "In short",
    write: ["To see, correct, export or erase your data, write to ", "."],
  },
  "pt-BR": {
    docs: [
      { href: "/legal/privacy", title: "Política de Privacidade", body: "O que coletamos, quem processa os dados com a gente, por quanto tempo guardamos e seus direitos." },
      { href: "/legal/terms", title: "Termos de Uso", body: "Sua conta, seu conteúdo, o texto que a IA escreve, o que podemos e não podemos prometer e como as disputas são resolvidas." },
      { href: "/legal/cookies", title: "Política de Cookies", body: "Os cookies que mantêm você conectado e lembram seu idioma, e por que não tem banner." },
    ],
    facts: [
      "Não vendemos seus dados, não mostramos anúncios e não usamos cookies de rastreamento.",
      "A API Gemini do Google escreve e adapta seus currículos, e não pode treinar com o seu texto.",
      `Os registros de segurança são apagados depois de ${legal.logRetentionDays} dias. O resto fica até você pedir para apagar.`,
    ],
    title: "Legal",
    updated: `Atualizado em ${legal.updated}`,
    english: "Os documentos abaixo valem na versão em inglês. A versão brasileira, de acordo com a LGPD, está em revisão.",
    short: "Em resumo",
    write: ["Para ver, corrigir, exportar ou apagar seus dados, escreva para ", "."],
  },
});

// The legal index: the three documents, the few facts most people want, and who to write to. No pitch.
export default async function LegalIndex() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 lg:pt-24">
      <div className="max-w-3xl">
        <h1
          className={`${serif} text-[2.5rem] leading-none tracking-[-0.02em]`}
        >
          {t.title}
        </h1>
        <p className="mt-3 text-sm text-ink/60">{t.updated}</p>
        {t.english && <p className="mt-6 rounded-2xl bg-accent/10 px-4 py-3 text-sm text-accent-text">{t.english}</p>}

        <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
          {t.docs.map((d) => (
            <li key={d.href}>
              <Link
                href={localize(lang, d.href)}
                className="group grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"
              >
                <span className="font-medium group-hover:text-accent-text group-hover:underline group-hover:underline-offset-4">
                  {d.title}
                </span>
                <span className="text-[15px] leading-relaxed text-ink/65">
                  {d.body}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-sm font-medium text-ink/60">{t.short}</h2>
        <ul className="mt-3 grid gap-2 text-[15px] leading-relaxed">
          {t.facts.map((f) => (
            <li key={f} className="flex gap-3">
              <span
                aria-hidden
                className="mt-[0.7em] size-1 shrink-0 rounded-full bg-ink/40"
              />
              {f}
            </li>
          ))}
        </ul>

        <p className="mt-12 text-[15px] text-ink/65">
          {t.write[0]}
          <a
            href={`mailto:${legal.email}`}
            className="font-medium text-accent-text underline underline-offset-2"
          >
            {legal.email}
          </a>
          {t.write[1]}
        </p>
      </div>
    </section>
  );
}
