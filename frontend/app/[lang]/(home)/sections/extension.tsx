"use client";

import { extensionUrl } from "@/lib/extension";
import { copy } from "@/lib/i18n";
import { ButtonLink, Section, SectionHead, Stagger, StaggerItem, keepLast } from "@/components/site";
import { Briefcase, DownloadSimple, FileText, MagnifyingGlass } from "@/components/icons";
import { useLang } from "../../lang";
import { Place, Plush } from "../sewn";
import { Mark } from "../../logo";
import { LoopVideo } from "./motion";
import { BrandLogo } from "../brand-logo";
import { job, story } from "../story";

const text = copy({
  en: {
    title: "Found a job? Start right on its page.",
    lead: "When Lucas finds a post on LinkedIn, he doesn't copy anything. The extension reads the post where it is.",
    clip: "The Rayume extension on a LinkedIn job: it reads the post, tailors the resume and takes a change in the chat",
    points: [
      ["Reads the post", "On LinkedIn, or any careers page that describes its job, without copy and paste."],
      ["Saves the job", "Save it for later and it waits in your jobs, with the post attached."],
      ["Tailors from your Master Resume", "One click for a version, a chat for changes, then the PDF."],
    ],
    get: "Get the extension",
    note: "For Chrome and other Chromium browsers.",
    popup: "The Rayume extension open on the Nubank job",
    myJobs: "My jobs",
    from: "From linkedin.com",
    save: "Save for later",
    tailor: "Tailor my resume",
  },
  "pt-BR": {
    title: "Achou uma vaga? Comece na página dela.",
    lead: "Quando o Lucas acha uma vaga no LinkedIn, ele não copia nada. A extensão lê a vaga onde ela está.",
    clip: "A extensão do Rayume numa vaga do LinkedIn: lê a vaga, adapta o currículo e aceita um pedido de mudança no chat",
    points: [
      ["Lê a vaga", "No LinkedIn ou em qualquer página de carreiras que descreva a vaga, sem copiar e colar."],
      ["Salva a vaga", "Salve para depois e ela espera nas suas vagas, com o anúncio junto."],
      ["Adapta a partir do currículo mestre", "Um clique para uma versão, um chat para mudanças e depois o PDF."],
    ],
    get: "Baixar a extensão",
    note: "Para o Chrome e outros navegadores Chromium.",
    popup: "A extensão do Rayume aberta na vaga do Nubank",
    myJobs: "Minhas vagas",
    from: "Do linkedin.com",
    save: "Salvar para depois",
    tailor: "Adaptar meu currículo",
  },
});

const icons = [MagnifyingGlass, Briefcase, FileText];

// "From the post": the browser extension, shown by its real clip (public/demos/extension.*) inside a quiet browser
// frame, playing only while in view and never under reduced motion, beside a short list of what it does.
export function FromThePost() {
  const lang = useLang();
  const t = text[lang];
  return (
    <Section id="extension" labelledBy="extension-title">
      <SectionHead id="extension-title" title={keepLast(t.title)} lead={keepLast(t.lead)} titleWidth="max-w-[16ch]" />

      <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-12">
        {/* phones: the clip's browser would shrink to a smudge, so the popup itself, at a size you can read */}
        <Popup t={t} role={story[lang].role} where={story[lang].where} />
        <div className="relative isolate overflow-hidden rounded-[32px] bg-mint p-10 max-lg:hidden lg:col-span-8 xl:p-12">
        <Place hills="#5fae7e" sky="#ffe9a8" sun={[0.05, 0.9]} />
        <figure className="overflow-hidden rounded-[24px] bg-surface shadow-float">
          <div aria-hidden className="flex h-11 items-center gap-3 border-b border-ink/10 px-4">
            <span className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
              <span className="size-2.5 rounded-full bg-ink/15" />
            </span>
            <span className="mx-auto truncate rounded-md bg-ink/[0.05] px-3 py-1 text-[12px] text-ink/70">linkedin.com/jobs/view</span>
            <span className="grid size-6 place-items-center rounded-md bg-ink/[0.05]">
              <Mark className="h-3.5 w-auto" />
            </span>
          </div>
          <LoopVideo name="extension" label={t.clip} className="block aspect-[16/10] w-full bg-mist object-cover" />
        </figure>
        <Plush who="nina" className="absolute -bottom-4 -left-2 w-40" />
        </div>

        <div className="lg:col-span-4">
          <Stagger as="ul" className="divide-y divide-ink/10 border-y border-ink/10">
            {t.points.map(([title, body], i) => {
              const Icon = icons[i];
              return (
                <StaggerItem as="li" key={title} className="flex gap-4 py-5">
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink/70" />
                  <div>
                    <p className="text-[15px] font-medium">{title}</p>
                    <p className="mt-1 max-w-[40ch] text-[14px] leading-relaxed text-ink/70">{body}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <ButtonLink href={extensionUrl} variant="secondary">
              <DownloadSimple aria-hidden />
              {t.get}
            </ButtonLink>
            <p className="text-[13px] text-ink/70">{t.note}</p>
          </div>
        </div>
      </div>
    </Section>
  );
}

// The extension's popup on the Nubank post, as it looks today (extension/src/popup.tsx): the pool banner, the job card
// and its two actions. A picture, not a control, so none of it takes focus.
function Popup({ t, role, where }: { t: (typeof text)["en"]; role: string; where: string }) {
  return (
    <figure aria-label={t.popup} className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[24px] bg-paper shadow-float lg:hidden">
      <div aria-hidden className="relative h-[88px] bg-(--color-pool)">
        {/* eslint-disable-next-line @next/next/no-img-element -- a 17 KB still of the landing's water */}
        <img src="/demos/pool.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="relative flex items-center justify-between px-4 pt-4">
          <span data-theme="light" className="glass inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-heading text-[17px] text-ink">
            <Mark className="h-4 w-auto" />
            Rayume
          </span>
          <span data-theme="light" className="glass inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-ink">{t.myJobs}</span>
        </div>
      </div>
      <div aria-hidden className="relative -mt-6 rounded-t-[24px] bg-paper p-4">
        <div className="rounded-[20px] bg-surface p-5 shadow-card">
          <div className="flex items-center gap-3">
            <BrandLogo src={job.logo} color={job.brand} size={20} tile />
            <div className="min-w-0">
              <p className="font-heading text-[22px] leading-tight tracking-[-0.01em]">{role}</p>
              <p className="text-[13px] text-ink/70">
                {job.company} · {where}
              </p>
            </div>
          </div>
          <p className="mt-4 text-[13px] text-ink/70">{t.from}</p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {job.keywords.map((k) => (
              <span key={k} className="rounded-full bg-tint px-2.5 py-1 text-[12px] font-medium text-accent-text">
                {k}
              </span>
            ))}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full bg-surface px-3 text-[14px] font-medium shadow-card">{t.save}</span>
          <span className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full bg-accent-deep px-3 text-[14px] font-medium text-white">{t.tailor}</span>
        </div>
      </div>
    </figure>
  );
}
