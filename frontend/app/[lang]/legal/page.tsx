import { shareIn } from "../share";
import { copy, intl, } from "@/lib/i18n";
import { getLang } from "../server-lang";
import Link from "next/link";
import { legal } from "./info";
import "../resources/motion/motion.css";
import { pageTitle } from "@/components/site";
import { PageSky } from "../page-sky";


const latest = [legal.termsUpdated, legal.privacyUpdated, legal.cookiesUpdated, legal.accessibilityUpdated].reduce((a, b) => (Date.parse(a) < Date.parse(b) ? b : a));

export const generateMetadata = shareIn({
  en: ["Legal · Rayume", "Rayume's privacy policy, terms of service, cookie policy and accessibility."],
  "pt-BR": ["Legal · Rayume", "A política de privacidade, os termos de uso, a política de cookies e a acessibilidade do Rayume."],
});

// the parts people come here for (facts), each a line from the policies themselves; change them there first
const text = copy({
  en: {
    docs: [
      { href: "/legal/privacy", title: "Privacy Policy", body: "What we collect, who processes it with us, how long we keep it, and your rights under US state privacy laws." },
      { href: "/legal/terms", title: "Terms of Service", body: "Your account, your content, text the AI writes, what we can and can't promise, and how disputes are settled." },
      { href: "/legal/cookies", title: "Cookie Policy", body: "The cookies that keep you signed in and remember your language, and why there's no banner." },
      { href: "/legal/accessibility", title: "Accessibility", body: "How to make Rayume fit you: contrast, colors, zoom, voice and keyboard, and what's still missing." },
    ],
    facts: [
      "We don't sell your data, show ads or use tracking cookies.",
      "AI models, reached through OpenRouter, write and tailor your resumes, and aren't allowed to train on your text.",
      `Security logs are deleted after ${legal.logRetentionDays} days. Delete your account and what's in it is erased ${legal.eraseDays} days later. Payment records stay ${legal.paymentYears} years, for tax.`,
    ],
    title: "Legal",
    updated: `Updated ${latest}`,
    short: "In short",
    write: ["To see, correct, export or erase your data, write to ", "."],
  },
  "pt-BR": {
    docs: [
      { href: "/legal/privacy", title: "Política de Privacidade", body: "O que coletamos, com base em quê, quem processa os dados com a gente, por quanto tempo guardamos e seus direitos pela LGPD." },
      { href: "/legal/terms", title: "Termos de Uso", body: "Sua conta, seu conteúdo, o texto que a IA escreve, o que podemos e não podemos prometer, e a lei e o foro que valem." },
      { href: "/legal/cookies", title: "Política de Cookies", body: "Os cookies que mantêm você conectado e lembram seu idioma, e por que não tem banner." },
      { href: "/legal/accessibility", title: "Acessibilidade", body: "Como deixar o Rayume do seu jeito: contraste, cores, zoom, voz e teclado, e o que ainda falta." },
    ],
    facts: [
      "Não vendemos seus dados, não mostramos anúncios e não usamos cookies de rastreamento.",
      "Modelos de IA, acessados pelo OpenRouter, escrevem e adaptam seus currículos, e não podem treinar com o seu texto.",
      `Os registros de segurança são apagados depois de ${legal.logRetentionDays} dias. Exclua a conta e o que há nela é apagado ${legal.eraseDays} dias depois. Os registros de pagamento ficam ${legal.paymentYears} anos, para os impostos.`,
    ],
    title: "Legal",
    updated: `Atualizado em ${new Date(latest).toLocaleDateString(intl["pt-BR"], { day: "numeric", month: "long", year: "numeric" })}`,
    short: "Em resumo",
    write: ["Para ver, corrigir, exportar ou apagar seus dados, escreva para ", "."],
  },
});

// The legal index: the documents, the few facts most people want, and who to write to. No pitch.
export default async function LegalIndex() {
  const lang = await getLang();
  const t = text[lang];
  return (
    <div className="relative isolate">
    <PageSky piece="skyPlain" className="h-[30rem]!" />
    <section className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <header className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8">
        <h1 className={`${pageTitle} lg:col-span-5`}>{t.title}</h1>
        <p className="text-[14px] text-ink/70 lg:col-span-7 lg:col-start-6 lg:self-end lg:pb-3">{t.updated}</p>
      </header>

      <ul className="mt-12 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card lg:mt-16">
        {t.docs.map((d) => (
          <li key={d.href}>
            <Link href={d.href} className="group grid gap-2 p-6 transition duration-200 hover:bg-ink/[0.02] sm:p-8 lg:grid-cols-12 lg:gap-8">
              <span className="font-heading text-[24px] leading-tight tracking-[-0.01em] lg:col-span-4">
                <span className="draw-line">{d.title}</span>
              </span>
              <span className="max-w-[56ch] text-[15px] leading-relaxed text-ink/70 lg:col-span-7 lg:col-start-6">{d.body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-16 grid grid-cols-1 gap-6 border-t border-ink/10 pt-10 lg:mt-24 lg:grid-cols-12 lg:gap-8">
        <h2 className="font-heading text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.08] tracking-[-0.02em] lg:col-span-4">{t.short}</h2>
        <div className="lg:col-span-7 lg:col-start-6">
          <ul className="grid gap-3 text-[16px] leading-relaxed">
            {t.facts.map((f) => (
              <li key={f} className="flex gap-3">
                <span aria-hidden className="mt-[0.7em] size-1 shrink-0 rounded-full bg-ink/40" />
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[15px] text-ink/70">
            {t.write[0]}
            <a href={`mailto:${legal.email}`} className="font-medium text-accent-text underline underline-offset-2">
              {legal.email}
            </a>
            {t.write[1]}
          </p>
        </div>
      </div>
    </section>
    </div>
  );
}
