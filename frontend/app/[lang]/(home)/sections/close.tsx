import { copy } from "@/lib/i18n";
import { Container, ButtonLink, Reveal } from "@/components/site";
import { getLang } from "../../server-lang";
import { job, story } from "../story";
import { BrandLogo } from "../brand-logo";
import { CloseGlow } from "../backdrop";

const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";

const text = copy({
  en: {
    label: "Your job notebook",
    version: `Lucas Mendes, ${job.company}`,
    applied: "Applied",
    today: "today",
    sent: "Sent with",
    pages: "1\u00a0page PDF",
    title: "Your first tech job starts with one good page.",
    body: "Write it once. Tailor it in minutes. Send it with confidence.",
    build: "Build my resume",
    extension: "Get the extension",
  },
  "pt-BR": {
    label: "O seu caderno de vagas",
    version: `Lucas Mendes, ${job.company}`,
    applied: "Enviada",
    today: "hoje",
    sent: "Enviada com",
    pages: "PDF de 1\u00a0página",
    title: "Seu primeiro emprego em tecnologia começa com uma boa página.",
    body: "Escreva uma vez. Adapte em minutos. Envie com confiança.",
    build: "Criar meu currículo",
    extension: "Baixar a extensão",
  },
});

// The bookend: the hero's Nubank job comes back as a row in the job notebook, marked applied today (never an outcome
// past that), above the closing line and the two ways in. An ink panel, the page's one dark moment.
export async function Close() {
  const lang = await getLang();
  const t = text[lang];
  const s = story[lang];
  return (
    <section aria-labelledby="close-h" className="pb-8 pt-8 lg:pb-12">
      <Container>
        <Reveal className="relative isolate overflow-hidden rounded-[20px] bg-ink px-5 py-14 text-on-ink sm:px-12 sm:py-20 lg:px-16 lg:py-24">
          <CloseGlow />
          {/* the notebook row, as /jobs shows it */}
          <div className="mx-auto max-w-xl">
            <p className="text-[13px] text-on-ink/70">{t.label}</p>
            <div className="mt-3 rounded-2xl bg-surface p-4 text-ink shadow-float sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <BrandLogo src={job.logo} color={job.brand} size={22} tile className="rounded-[10px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium leading-snug">{s.role}</p>
                  <p className="truncate text-[13px] text-ink/70">
                    {job.company}
                    <span className="max-sm:hidden"> · {s.where}</span>
                  </p>
                </div>
                <p className="flex shrink-0 items-center gap-1.5 text-[13px]">
                  {/* the notebook's filled check (Phosphor's icons need a client component; this is a server one) */}
                  <svg aria-hidden viewBox="0 0 20 20" className="size-5 text-success">
                    <circle cx="10" cy="10" r="8.5" fill="currentColor" />
                    <path d="m6.4 10.2 2.4 2.4 4.8-5" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="font-medium text-success-text">{t.applied}</span>
                  <span className="text-ink/70 max-sm:hidden">{t.today}</span>
                </p>
              </div>
              <p className="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-3 text-[13px] text-ink/70">
                <span className="truncate">
                  {t.sent} <span className="font-medium text-ink">{t.version}</span>
                </span>
                <span className="shrink-0 max-sm:hidden">{t.pages}</span>
              </p>
            </div>
          </div>

          <h2 id="close-h" className="font-heading mx-auto mt-14 max-w-[18ch] text-center text-[clamp(1.85rem,4.4vw,3.5rem)] leading-[1.04] tracking-[-0.02em] sm:mt-16">
            {t.title}
          </h2>
          <p className="mx-auto mt-5 max-w-[40ch] text-center text-[17px] leading-[1.6] text-on-ink/70 sm:text-[18px]">{t.body}</p>
          <div className="mt-10 flex flex-col justify-center gap-3 min-[420px]:flex-row">
            <ButtonLink href="/signup" size="lg">
              {t.build}
            </ButtonLink>
            <ButtonLink href={extensionUrl} size="lg" variant="secondary" className="!shadow-none">
              {t.extension}
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
