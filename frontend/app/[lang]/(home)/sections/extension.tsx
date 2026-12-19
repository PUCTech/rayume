"use client";

import { copy } from "@/lib/i18n";
import { ButtonLink, Section, SectionHead, Stagger, StaggerItem, keepLast } from "@/components/site";
import { Briefcase, DownloadSimple, FileText, MagnifyingGlass } from "@/components/icons";
import { useLang } from "../../lang";
import { Mark } from "../../logo";
import { LoopVideo } from "./motion";

const DOWNLOAD = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";

const text = copy({
  en: {
    title: "So it starts right on the job post.",
    lead: "When Lucas finds the Nubank post on LinkedIn, he doesn't copy anything. The extension reads the post where it is.",
    clip: "The Rayume extension on a LinkedIn job: it reads the post, tailors the resume and takes a change in the chat",
    points: [
      ["Reads the post", "On LinkedIn, or any careers page that describes its job, without copy and paste."],
      ["Saves the job", "Save it for later and it waits in your jobs, with the post attached."],
      ["Tailors from your Master Resume", "One click for a version, a chat for changes, then the PDF."],
    ],
    get: "Get the extension",
    note: "For Chrome and other Chromium browsers.",
  },
  "pt-BR": {
    title: "Por isso, tudo começa na própria vaga.",
    lead: "Quando o Lucas acha a vaga do Nubank no LinkedIn, ele não copia nada. A extensão lê a vaga onde ela está.",
    clip: "A extensão do Rayume numa vaga do LinkedIn: lê a vaga, adapta o currículo e aceita um pedido de mudança no chat",
    points: [
      ["Lê a vaga", "No LinkedIn ou em qualquer página de carreiras que descreva a vaga, sem copiar e colar."],
      ["Salva a vaga", "Salve para depois e ela espera nas suas vagas, com o anúncio junto."],
      ["Adapta a partir do currículo mestre", "Um clique para uma versão, um chat para mudanças e depois o PDF."],
    ],
    get: "Baixar a extensão",
    note: "Para o Chrome e outros navegadores Chromium.",
  },
});

const icons = [MagnifyingGlass, Briefcase, FileText];

// "From the post": the browser extension, shown by its real clip (public/demos/extension.*) inside a quiet browser
// frame, playing only while in view and never under reduced motion, beside a short list of what it does.
export function FromThePost() {
  const t = text[useLang()];
  return (
    <Section id="extension" labelledBy="extension-title">
      <SectionHead id="extension-title" title={keepLast(t.title)} lead={keepLast(t.lead)} titleWidth="max-w-[16ch]" />

      <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-12">
        <figure className="overflow-hidden rounded-[20px] bg-surface shadow-float lg:col-span-8">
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
            <ButtonLink href={DOWNLOAD} variant="secondary">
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
