import { extensionUrl } from "@/lib/extension";
import { copy } from "@/lib/i18n";
import { ButtonLink, Container, Reveal } from "@/components/site";
import { getLang } from "../../server-lang";
import { StageCanvas } from "../stage-canvas";

const text = copy({
  en: { title: "Write it once.", rest: "Send a hundred, each one different.", build: "Build my resume", extension: "Get the extension" },
  "pt-BR": { title: "Escreva uma vez.", rest: "Envie cem, cada um diferente.", build: "Criar meu currículo", extension: "Baixar a extensão" },
});

export async function Close() {
  const t = text[await getLang()];
  return (
    <section aria-labelledby="close-title" className="relative isolate mt-10 overflow-hidden pb-72 pt-24 lg:pb-[24rem] lg:pt-32">
      <StageCanvas piece="field" className="absolute inset-x-0 bottom-0 -z-10 h-[26rem] w-full [mask-image:linear-gradient(transparent,black_30%,black_80%,transparent)] lg:h-[34rem]" />
      <Container className="text-center">
        <Reveal as="h2" id="close-title" className="font-heading text-[clamp(2.25rem,5vw,4rem)] leading-[1.04] tracking-[-0.045em]">
          <span className="block">{t.title}</span>
          <span className="mx-auto block max-w-[20ch] text-ink/60 md:max-w-none">{t.rest}</span>
        </Reveal>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/signup" size="lg">
            {t.build}
          </ButtonLink>
          <ButtonLink href={extensionUrl} variant="secondary" size="lg">
            {t.extension}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
