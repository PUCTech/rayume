"use client";

import type { CSSProperties } from "react";
import { copy } from "@/lib/i18n";
import { ButtonLink, Container } from "@/components/site";
import { useLang } from "../../lang";
import { Sheets } from "../../sheets";

const text = copy({
  en: {
    // the headline, already broken where it reads best; phones break the second line once more
    title: [["Your resume,"], ["rewritten for", "every job."]],
    pitch: "Rayume writes your resume from your projects and internships, tailors it to each posting and typesets it in LaTeX.",
    build: "Build my resume",
    templates: "See the templates",
    beta: "Free while in beta. Sign in with GitHub or Google.",
    free: "Free to start. Sign in with GitHub or Google.",
  },
  "pt-BR": {
    title: [["Seu currículo,"], ["reescrito para", "cada vaga."]],
    pitch: "O Rayume escreve seu currículo a partir dos seus projetos e estágios, adapta a cada vaga e diagrama em LaTeX.",
    build: "Criar meu currículo",
    templates: "Ver os modelos",
    beta: "Grátis durante o beta. Entre com GitHub ou Google.",
    free: "Comece grátis. Entre com GitHub ou Google.",
  },
});

// The landing's first screen (docs/design/SYSTEM.md): the headline beside the sweep of pages, with the app's window
// (sections/tailor.tsx) coming up over its foot.
export function Hero({ onSale }: { onSale: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate -mt-20 overflow-hidden pt-20 sm:-mt-24 sm:pt-24">
      <Sheets shape="hero" className="[mask-image:linear-gradient(black_62%,transparent_96%)] max-md:hidden" />
      <Container className="w-full pb-10 pt-12 md:pb-[22rem] md:pt-20 lg:pt-28">
        <HeroText onSale={onSale} />
      </Container>
    </section>
  );
}

export function HeroText({ onSale, center = false }: { onSale: boolean; center?: boolean }) {
  const t = text[useLang()];
  // a CSS entrance, not motion's: the server's first frame is already the page, so nothing waits on hydration.
  // Reduced motion skips it (motion-safe).
  const rise = "motion-safe:animate-rise";
  const at = (delay: number) => ({ animationDelay: `${delay}s` }) as CSSProperties;
  let n = 0;

  return (
    <div className={center ? "text-center" : ""}>
      <h1 id="hero-title" className="font-heading text-[clamp(2.75rem,11.6vw,4rem)] leading-[1] tracking-[-0.055em] md:text-[clamp(3.5rem,5.6vw,5.25rem)]">
        {t.title.map((line, l) => (
          <span key={l} className="block">
            {line.map((part, p) => (
              <span key={p} className={`block whitespace-nowrap ${center ? "md:inline" : ""}`}>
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

      <p style={at(0.45)} className={`${rise} mt-6 max-w-[42ch] ${center ? "mx-auto" : ""} text-[17px] leading-[1.55] text-ink/80 sm:text-[18px] lg:mt-7`}>
        {t.pitch}
      </p>
      <div style={at(0.53)} className={`${rise} mt-8 flex flex-wrap items-center gap-3 ${center ? "justify-center" : ""}`}>
        <ButtonLink href="/signup" size="lg">
          {t.build}
        </ButtonLink>
        <ButtonLink href="/templates" variant="secondary" size="lg">
          {t.templates}
        </ButtonLink>
      </div>
      <p style={at(0.6)} className={`${rise} mt-4 text-[13px] text-ink/80`}>
        {onSale ? t.free : t.beta}
      </p>
    </div>
  );
}
