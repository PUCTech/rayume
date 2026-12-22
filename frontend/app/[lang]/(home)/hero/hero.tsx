"use client";

import type { CSSProperties } from "react";
import { copy } from "@/lib/i18n";
import { ButtonLink, Container } from "@/components/site";
import { useLang } from "../../lang";
import type { Cast } from "./world";
import { World } from "./world-canvas";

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

// one resume per company in the story, wearing its colour
const stand = (who: Cast, x: number, z: number) => ({ who, x, z });
const desktop = {
  cast: [stand("nubank", -0.8, 0.4), stand("stripe", -0.5, -2.2), stand("rayume", -0.2, 1), stand("ifood", 0.2, -1.6), stand("vtex", 0.53, 0.8), stand("stripe", 0.84, -0.8)],
  tall: 172,
  floor: 0.88,
};
const phone = { cast: [stand("nubank", -0.62, 0.2), stand("rayume", 0.02, 1), stand("ifood", 0.64, -0.6)], tall: 142, floor: 0.88 };

// The landing's first screen (docs/design/SYSTEM.md, The hero's world): the headline in the sky of a small dithered
// world where resumes live. The words are plain HTML on top; the world is decoration you can play with.
export function Hero({ onSale }: { onSale: boolean }) {
  const t = text[useLang()];
  // a CSS entrance, not motion's: the server's first frame is already the page, so nothing waits on hydration.
  // Reduced motion skips it (motion-safe).
  const rise = "motion-safe:animate-rise";
  const at = (delay: number) => ({ animationDelay: `${delay}s` }) as CSSProperties;
  let n = 0;

  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[linear-gradient(to_bottom,var(--color-water-top)_5%,var(--color-paper)_72%)]">
      <World desktop={desktop} phone={phone} melt />
      <Container className="w-full pb-[19rem] pt-28 text-center sm:pt-32 md:pb-[21rem] lg:pt-[clamp(7rem,15svh,9.5rem)]">
        <h1 id="hero-title" className="font-heading text-[clamp(2.9rem,12.6vw,4.75rem)] leading-[0.98] tracking-[-0.03em] md:text-[clamp(4.5rem,7.6vw,7rem)]">
          {t.title.map((line, l) => (
            <span key={l} className="block">
              {line.map((part, p) => (
                <span key={p} className="whitespace-nowrap max-md:block">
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

        <p style={at(0.45)} className={`${rise} mx-auto mt-5 max-w-[46ch] text-[17px] leading-[1.55] text-ink/80 sm:text-[18px] lg:mt-7`}>
          {t.pitch}
        </p>
        <div style={at(0.53)} className={`${rise} mt-6 flex flex-col items-center justify-center gap-3 min-[400px]:flex-row lg:mt-8`}>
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
      </Container>
    </section>
  );
}
