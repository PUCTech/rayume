"use client";

import type { CSSProperties } from "react";
import { copy } from "@/lib/i18n";
import { ButtonLink, Container } from "@/components/site";
import { useLang } from "../../lang";
import { StageCanvas } from "../stage-canvas";

const text = copy({
  en: {
    // the headline, already broken where it reads best; phones break the second line once more
    title: [["Your resume,"], ["rewritten for", "every job."]],
    pitch: "Tell Rayume what you’ve worked on. It writes the resume, fits it to each posting, and remembers which one you sent where.",
    build: "Build my resume",
    templates: "See the templates",
    beta: "Free while in beta. Sign in with GitHub or Google.",
    free: "Free to start. Sign in with GitHub or Google.",
  },
  "pt-BR": {
    title: [["Seu currículo,"], ["reescrito para", "cada vaga."]],
    pitch: "Conte no que você já trabalhou. O Rayume escreve o currículo, adapta a cada vaga e lembra qual você mandou para onde.",
    build: "Criar meu currículo",
    templates: "Ver os modelos",
    beta: "Grátis durante o beta. Entre com GitHub ou Google.",
    free: "Comece grátis. Entre com GitHub ou Google.",
  },
});

// The landing's first screen (docs/design/SYSTEM.md): the headline beside the pile of resumes that peels itself.
export function Hero({ onSale }: { onSale: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate -mt-20 overflow-hidden pt-20 sm:-mt-24 sm:pt-24 lg:flex lg:min-h-svh lg:flex-col lg:justify-center">
      <Container className="w-full pb-[27rem] pt-12 md:pb-[35rem] md:pt-20 lg:pb-32 lg:pt-10">
        <HeroText onSale={onSale} />
      </Container>
      <StageCanvas piece="peel" className="absolute inset-0 -z-10 h-full w-full [mask-image:linear-gradient(black_78%,transparent)]" />
    </section>
  );
}

function HeroText({ onSale }: { onSale: boolean }) {
  const t = text[useLang()];
  // a CSS entrance, not motion's: the server's first frame is already the page, so nothing waits on hydration.
  // Reduced motion skips it (motion-safe).
  const rise = "motion-safe:animate-rise";
  const at = (delay: number) => ({ animationDelay: `${delay}s` }) as CSSProperties;
  let n = 0;

  return (
    <div>
      <h1 id="hero-title" className="font-heading text-[clamp(2.75rem,11.6vw,4rem)] leading-[1] tracking-[-0.055em] md:text-[clamp(3.5rem,5.6vw,5.25rem)]">
        {t.title.map((line, l) => (
          <span key={l} className="block">
            {line.map((part, p) => (
              <span key={p} className="block whitespace-nowrap">
                {part.split(" ").map((w, i, all) => (
                  <span key={i} style={at(0.1 + n++ * 0.05)} className={`inline-block whitespace-pre ${rise}`}>
                    {w}
                    {l < t.title.length - 1 || p < line.length - 1 || i < all.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>
            ))}
          </span>
        ))}
      </h1>

      <p style={at(0.45)} className={`${rise} mt-6 max-w-[42ch] text-[17px] lg:max-w-[36ch] xl:max-w-[42ch] leading-[1.55] text-ink/80 sm:text-[18px] lg:mt-7`}>
        {t.pitch}
      </p>
      <div style={at(0.53)} className={`${rise} mt-8 flex flex-wrap items-center gap-3`}>
        <ButtonLink href="/signup" size="lg">
          {t.build}
        </ButtonLink>
        <ButtonLink href="/templates" variant="secondary" size="lg">
          {t.templates}
        </ButtonLink>
      </div>
      <p style={at(0.6)} className={`${rise} mt-5 text-[15px] font-medium text-ink`}>
        {onSale ? t.free : t.beta}
      </p>
    </div>
  );
}
