import Link from "next/link";
import { Container, SectionHead, Stagger, StaggerItem, pageTitle } from "@/components/site";
import { BrandLogo } from "../(home)/brand-logo";
import { Chapter } from "../(home)/kit";
import { ChatWindow, ConnectApp } from "../(home)/sections/chat";
import { Questions } from "../(home)/sections/questions";
import { JsonLd, faqLd } from "../json-ld";
import { PageSky } from "../page-sky";
import { getLang } from "../server-lang";
import { shareIn } from "../share";
import { DraftCheck } from "./check";
import { words } from "./words";

export const generateMetadata = shareIn({ en: words.en.meta, "pt-BR": words["pt-BR"].meta });

const colour: Record<string, string> = { claude: "#D97757" };

export default async function ResumeMcp() {
  const t = words[await getLang()];
  return (
    <>
      <JsonLd data={faqLd(t.qs)} />
      <header className="relative isolate pb-14 pt-24 lg:pb-20 lg:pt-32">
        <PageSky className="top-0!" />
        <Container>
          <h1 className={`${pageTitle} max-w-[20ch]`}>{t.title}</h1>
          <p className="mt-5 max-w-[54ch] text-[17px] leading-[1.6] text-ink/80 sm:text-[18px]">{t.lead}</p>
          <ConnectApp className="mt-7" />
          <ChatWindow className="mt-10 lg:mt-14" />
        </Container>
      </header>

      <Chapter labelledBy="check" ground="right">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHead id="check" title={t.checkTitle} lead={t.checkLead} titleWidth="max-w-[22ch]" />
            <p className="mt-6 max-w-[48ch] text-[15px] leading-relaxed text-ink/70">{t.checkNote}</p>
          </div>
          <DraftCheck />
        </div>
      </Chapter>

      <Chapter labelledBy="ask">
        <SectionHead id="ask" title={t.askTitle} lead={t.askLead} />
        <table className="mt-10 w-full border-t border-ink/10 text-left text-[16px] leading-[1.6] lg:mt-12">
          <thead className="sr-only">
            <tr>
              <th scope="col">{t.you}</th>
              <th scope="col">{t.does}</th>
            </tr>
          </thead>
          <tbody>
            {t.asks.map(([ask, gets]) => (
              <tr key={ask} className="grid grid-cols-1 gap-x-8 gap-y-3 border-b border-ink/10 py-5 md:grid-cols-12 md:items-center">
                <th scope="row" className="font-normal md:col-span-5">
                  <span className="inline-block rounded-2xl bg-accent-deep px-4 py-2.5 text-[15px] leading-6 text-white">{ask}</span>
                </th>
                <td className="text-ink/70 md:col-span-7">{gets}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Chapter>

      <Chapter labelledBy="set-up" ground="left">
        <SectionHead id="set-up" title={t.setTitle} lead={t.setLead} />
        <Stagger as="ul" className="mt-10 grid grid-cols-1 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-surface lg:mt-12 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {t.apps.map((app) => (
            <StaggerItem as="li" key={app.name} className="flex flex-col p-6 lg:p-8">
              <span aria-hidden className="flex items-center gap-2.5">
                {app.logos.map((logo) => (
                  <BrandLogo key={logo} src={`/logos/apps/${logo}.svg`} color={colour[logo] ?? "var(--color-ink)"} size={22} />
                ))}
              </span>
              <h3 className="mt-5 font-heading text-[22px] leading-tight tracking-[-0.01em]">{app.name}</h3>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed marker:text-ink/65">
                {app.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <p className="mt-4 text-[14px] leading-relaxed text-ink/70">{app.note}</p>
              <Link href={app.href} aria-label={`${t.steps}: ${app.name}`} className="mt-auto inline-flex min-h-11 items-center self-start pt-4 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline">
                {t.steps}
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Chapter>

      <Chapter labelledBy="questions">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          <SectionHead id="questions" title={t.qTitle} titleWidth="max-w-[16ch]" className="lg:col-span-5" />
          <ul className="lg:col-span-7">
            <Questions items={t.qs} />
          </ul>
        </div>
      </Chapter>
    </>
  );
}
