import Link from "next/link";
import { ButtonLink } from "@/components/site";
import { copy, type Lang } from "@/lib/i18n";
import { Foot, Wordmark } from "./(auth)/chrome";
import { PageSky } from "./page-sky";

const text = copy({
  en: {
    title: "This page isn’t here",
    body: "The link may be old, or the resume or job it pointed to was deleted.",
    resumes: "Go to your resumes",
    home: "Rayume home",
    start: "Build my resume",
    or: "Or try",
    links: [
      ["/templates", "Templates", "LaTeX looks, filled in with your own data"],
      ["/jobs", "Your jobs", "The postings you saved and applied to"],
      ["/resources", "Resources", "Guides for your first tech job"],
      ["/docs", "Docs", "Connect an AI app, and what it can do"],
    ],
  },
  "pt-BR": {
    title: "Esta página não existe",
    body: "O link pode ser antigo, ou o currículo ou a vaga para onde ele apontava foi apagado.",
    resumes: "Ir para seus currículos",
    home: "Início do Rayume",
    start: "Criar meu currículo",
    or: "Ou tente",
    links: [
      ["/templates", "Modelos", "Visuais em LaTeX, preenchidos com os seus dados"],
      ["/jobs", "Suas vagas", "As vagas que você salvou e para as quais se candidatou"],
      ["/resources", "Conteúdos", "Guias para o primeiro emprego em tecnologia"],
      ["/docs", "Documentação", "Conecte um app de IA, e o que ele pode fazer"],
    ],
  },
});

// Any address the site doesn't have: say so plainly, then the ways on, in the auth pages' frame.
export function Missing({ lang }: { lang: Lang }) {
  const t = text[lang];
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-paper px-5 font-sans text-ink antialiased sm:px-8 lg:px-12">
      <PageSky className="top-0! h-full!" />
      <header className="flex h-20 shrink-0 items-center">
        <Wordmark lang={lang} />
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center pt-4 pb-16">
        <div className="transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:translate-y-3 starting:opacity-0">
          <h1 className="font-heading max-w-[18ch] text-[36px] leading-[1.05] tracking-[-0.02em] sm:text-[44px]">{t.title}</h1>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink/70">{t.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <span className="contents in-data-signed-in:hidden">
              <ButtonLink href="/signup" size="lg">
                {t.start}
              </ButtonLink>
            </span>
            <span className="hidden in-data-signed-in:contents">
              <ButtonLink href="/resumes" size="lg">
                {t.resumes}
              </ButtonLink>
            </span>
            <ButtonLink href="/" variant="secondary" size="lg">
              {t.home}
            </ButtonLink>
          </div>
          <h2 className="mt-14 text-[14px] font-medium text-ink/70">{t.or}</h2>
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-surface px-5 shadow-card">
            {t.links.map(([href, name, what]) => (
              <li key={href} className={href === "/jobs" ? "hidden in-data-signed-in:block" : ""}>
                <Link href={href} className="group flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <span className="text-[15px] font-medium transition-colors group-hover:text-accent-text">{name}</span>
                  <span className="text-[14px] text-ink/70">{what}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Foot lang={lang} className="border-t border-ink/10 py-5" />
    </div>
  );
}
