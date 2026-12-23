import { copy, intl, type Lang } from "@/lib/i18n";

// The resources pages' own words; the guides and posts are in articles/ and posts/, each with its pt-BR/ copy
export const words = copy({
  en: {
    resources: "Resources",
    lead: "Guides for your first tech job, in the order you will need them.",
    blog: "Blog",
    crumbs: "Breadcrumb",
    by: (who: string) => `By ${who}`,
    updated: "Updated",
    minutes: (n: number) => `${n} min read`,
    onPage: "On this page",
    linkTo: (title: string) => `Link to ${title}`,
    sources: "Sources",
    keepReading: "Keep reading",
    tryTitle: "Skip the blank page.",
    tryBody: "Tell Rayume what you did, in your own words. It writes the bullets, sets them in a template that parses, and tailors them to each job.",
    build: "Build my resume",
    prevGuide: "Previous guide",
    nextGuide: "Next guide",
    readBlog: "Read the blog",
    lastGuide: "That was the last guide",
    olderPost: "Older post",
    newerPost: "Newer post",
    readGuide: "Read the guide",
    blogLead: "Shorter notes on resumes, applicant tracking systems and the hiring side of tech, newest first.",
    sourcesN: (n: number) => `${n} sources`,
    minLeft: (n: number) => (n > 0 ? `${n} min left` : "Done"),
  },
  "pt-BR": {
    resources: "Conteúdos",
    lead: "Guias para o primeiro emprego em tecnologia, na ordem em que você vai precisar deles.",
    blog: "Blog",
    crumbs: "Navegação estrutural",
    by: (who: string) => `Por ${who}`,
    updated: "Atualizado em",
    minutes: (n: number) => `${n} min de leitura`,
    onPage: "Nesta página",
    linkTo: (title: string) => `Link para ${title}`,
    sources: "Fontes",
    keepReading: "Continue lendo",
    tryTitle: "Pule a página em branco.",
    tryBody: "Conte ao Rayume o que você fez, com suas palavras. Ele escreve os tópicos, coloca tudo em um modelo que o ATS lê e adapta a cada vaga.",
    build: "Criar meu currículo",
    prevGuide: "Guia anterior",
    nextGuide: "Próximo guia",
    readBlog: "Ler o blog",
    lastGuide: "Esse foi o último guia",
    olderPost: "Post anterior",
    newerPost: "Post mais recente",
    readGuide: "Ler o guia",
    blogLead: "Notas mais curtas sobre currículos, sistemas de recrutamento (ATS) e o lado da contratação em tecnologia, das mais novas para as mais antigas.",
    sourcesN: (n: number) => `${n} fontes`,
    minLeft: (n: number) => (n > 0 ? `Faltam ${n} min` : "Fim"),
  },
});

// "2026-11-17" as "November 17, 2026" (or "17 de novembro de 2026"), read as a calendar day so no time zone moves it
export const day = (d: string, lang: Lang = "en") =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString(intl[lang], { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });

