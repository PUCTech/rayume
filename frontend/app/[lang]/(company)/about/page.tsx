import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { shareIn } from "../../share";
import { copy, localize, type Lang } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { BrandMark, type Brand } from "../../brands";
import { Stamp } from "../stamp";
import { Tilt } from "../tilt";
import { Team } from "./team";
import "../letter.css";

const serif = GeistSerifRegular.className;

export const generateMetadata = shareIn({
  en: ["About · Rayume", "An open letter from the three students at PUCTech who build Rayume."],
  "pt-BR": ["Sobre · Rayume", "Uma carta aberta dos três estudantes da PUCTech que fazem o Rayume."],
});

// photos are each member's GitHub avatar, saved in public/team/ so a renamed account can't break the page
const team = [
  { name: "Raul Kolaric", github: "raulkolaric" },
  { name: "Lorenzo Cunha", github: "Lo-cunha" },
  { name: "Thierry Nadjarian", github: "ThieNadjarian" },
];

const tried: Brand[] = ["canva", "overleaf", "openai"];

const link = "font-medium text-accent-text underline underline-offset-2";

// A paragraph of the letter with an optional note: in the page's outer margin from xl, under the paragraph below it
// (or only on xl when `wide`).
function Para({
  note,
  wide,
  children,
}: {
  note?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative mt-4 first:mt-0">
      <p>{children}</p>
      {note && (
        <aside
          className={`mt-2 flex items-start ${wide ? "max-xl:hidden" : ""} gap-2 text-sm leading-snug text-accent-text xl:absolute xl:left-full xl:top-0 xl:ml-[6.5rem] xl:mt-0 xl:w-52`}
        >
          {/* a hand-drawn arrow: pointing up at its paragraph below xl, back at the page from the margin on xl */}
          <svg
            aria-hidden
            viewBox="0 0 32 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="mt-0.5 w-6 shrink-0 -scale-y-100 rotate-90 opacity-70 xl:mt-1 xl:w-8 xl:scale-y-100 xl:rotate-0"
          >
            <path d="M31 14C22 18 10 17 3 6" />
            <path d="M2 13 3 6l7 1.5" />
          </svg>
          <span>{note}</span>
        </aside>
      )}
    </div>
  );
}

const letterText = copy({
  en: {
    place: "PUCTech, PUC-SP. December 2026.",
    title: "An open letter to anyone about to write a resume",
    dear: "Dear job hunter,",
    hiNote: "Hi. This is us, between classes.",
    p1: "We're Raul, Lorenzo and Thierry, three students at PUCTech looking for tech jobs, same as you. When we sat down to write our own resumes, the formatting wasn't the hard part. The hard part was that nobody tells you what counts.",
    strikeNote: "Every recruiter has read the crossed-out line ten thousand times. Nobody has read yours.",
    p2: ["Most first resumes say things like ", "results-driven team player with strong communication skills", " when what you actually did was ", "build a bot your whole class used every week", ", and you left it out because it wasn't a real job. It was. That's the experience."],
    crossed: "Canva, Overleaf and ChatGPT, crossed out",
    p3: "Then came the tools. Canva made it pretty, and an applicant tracking system read it as soup. Overleaf made it beautiful, after a weekend of LaTeX errors. ChatGPT wrote it in seconds and handed back text we still had to lay out line by line.",
    p4: "So we built the one we wanted. You tell Rayume what you did, in your own words, however messy. It finds the skills in it, including the ones a list of frameworks hides, writes the bullets, tailors them to every job you save, and typesets the page in LaTeX you never have to see.",
    bugNote: "Bug reports welcome. Compliments also welcome.",
    p5: ["It's a university project, and we build it in the open: every line is ", "on GitHub", ". That also means it isn't finished. If it gets your resume wrong, tell us. We read everything, usually between classes."],
    bye: "See you on the other side of the interview,",
    ps: ["Want to say something back? ", "Write to us", ", or ", "build your resume", " and tell us how it went."],
  },
  "pt-BR": {
    place: "PUCTech, PUC-SP. Dezembro de 2026.",
    title: "Uma carta aberta para quem está prestes a escrever um currículo",
    dear: "Oi, você que está procurando emprego,",
    hiNote: "Oi. Somos nós, entre uma aula e outra.",
    p1: "Somos Raul, Lorenzo e Thierry, três estudantes da PUCTech procurando emprego em tecnologia, igual a você. Quando sentamos para escrever nossos currículos, a formatação não era a parte difícil. A parte difícil era que ninguém te conta o que conta.",
    strikeNote: "Todo recrutador já leu a frase riscada dez mil vezes. Ninguém leu a sua.",
    p2: ["A maioria dos primeiros currículos diz coisas como ", "proativo, focado em resultados e com ótima comunicação", " quando o que você fez de verdade foi ", "criar um bot que a sala inteira usava toda semana", ", e você deixou isso de fora porque não era um emprego de verdade. Era. Isso é experiência."],
    crossed: "Canva, Overleaf e ChatGPT, riscados",
    p3: "Aí vieram as ferramentas. O Canva deixou bonito, e o sistema de recrutamento leu como sopa de letrinhas. O Overleaf deixou lindo, depois de um fim de semana de erros de LaTeX. O ChatGPT escreveu em segundos e devolveu um texto que ainda tínhamos que diagramar linha por linha.",
    p4: "Então fizemos o que a gente queria. Você conta ao Rayume o que fez, com suas palavras, do jeito mais bagunçado que for. Ele encontra as habilidades ali, até as que uma lista de frameworks esconde, escreve os tópicos, adapta a cada vaga que você salva e diagrama a página em LaTeX, que você nunca precisa ver.",
    bugNote: "Relatos de bug são bem-vindos. Elogios também.",
    p5: ["É um projeto da faculdade, feito em público: cada linha está ", "no GitHub", ". Isso também quer dizer que ele não está pronto. Se ele errar o seu currículo, conta pra gente. Lemos tudo, normalmente entre uma aula e outra."],
    bye: "Nos vemos do outro lado da entrevista,",
    ps: ["Quer responder? ", "Escreva pra gente", ", ou ", "crie seu currículo", " e conta como foi."],
  },
});

// The letter in five parts. From xl they share one US Letter page; below it they run on as plain text.
const letter = (lang: Lang): ReactNode[] => {
  const t = letterText[lang];
  return [
    <>
      <Stamp className="letter-stamp absolute right-0 top-0 xl:right-8 xl:top-8" />
      <p className="pt-[7rem] text-sm text-ink/55 xl:pt-0">{t.place}</p>
      <h1 className={`${serif} mt-2 max-w-[30rem] text-[1.65rem] leading-[1.05] tracking-[-0.03em] text-ink xl:text-[2.6rem]`}>{t.title}</h1>
      <p className={`${serif} mt-5 text-xl text-ink xl:mt-7`}>{t.dear}</p>
      <div className="mt-3">
        {/* wide: on a phone the first page has no room for this aside */}
        <Para wide note={t.hiNote}>
          {t.p1}
        </Para>
      </div>
    </>,
    <>
      <Para note={t.strikeNote}>
        {t.p2[0]}
        <del className="letter-strike text-ink/45">{t.p2[1]}</del>
        {t.p2[2]}
        <ins className="letter-mark rounded px-1 text-accent-text no-underline">{t.p2[3]}</ins>
        {t.p2[4]}
      </Para>
    </>,
    <>
      <Para
        note={
          <span className="flex items-center gap-3">
            {tried.map((b) => (
              <span key={b} className="relative grid size-7 place-items-center">
                <BrandMark brand={b} className="size-5 text-ink/50" />
                <span className="absolute h-px w-8 -rotate-45 bg-accent-text" />
              </span>
            ))}
            <span className="sr-only">{t.crossed}</span>
          </span>
        }
      >
        {t.p3}
      </Para>
    </>,
    <>
      <Para>{t.p4}</Para>
      <Para note={t.bugNote}>
        {t.p5[0]}
        <a href="https://github.com/PUCTech/rayume" className={link}>
          {t.p5[1]}
        </a>
        {t.p5[2]}
      </Para>
    </>,
    <>
      <p>{t.bye}</p>
      {/* signed with polaroids taped to the page */}
      <ul className="mt-6 grid max-w-[30rem] grid-cols-3 gap-3 sm:gap-5">
        {team.map((p, i) => (
          <li key={p.github} className={`relative ${["-rotate-3", "rotate-2 translate-y-1.5", "-rotate-1"][i]}`}>
            <span
              aria-hidden
              className={`absolute -top-2 left-1/2 z-10 h-4 w-12 -translate-x-1/2 bg-mist/90 shadow-[0_1px_2px_rgb(22_27_34/0.1)] ${["rotate-3", "-rotate-6", "rotate-2"][i]}`}
            />
            <figure className="bg-white p-1.5 pb-2.5 shadow-[0_10px_24px_-12px_rgb(22_27_34/0.45)] ring-1 ring-ink/5 sm:p-2 sm:pb-3">
              <Image src={`/team/${p.github}.jpg`} alt={p.name} width={200} height={200} sizes="(min-width: 640px) 140px, 30vw" className="aspect-square w-full object-cover" />
              <figcaption className={`${serif} mt-1.5 text-[15px] leading-tight text-ink sm:mt-2`}>{p.name}</figcaption>
            </figure>
            <a href={`https://github.com/${p.github}`} className="mt-2 block truncate text-xs text-ink/60 transition hover:text-accent-text">
              @{p.github}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 border-t border-ink/10 pt-4 text-[15px] text-ink/70 xl:mt-auto">
        <span className="font-medium text-ink">P.S.</span> {t.ps[0]}
        <Link href={localize(lang, "/contact")} className={link}>
          {t.ps[1]}
        </Link>
        {t.ps[2]}
        <Link href={localize(lang, "/signup")} className={link}>
          {t.ps[3]}
        </Link>
        {t.ps[4]}
      </p>
    </>,
  ];
};

export default async function About() {
  const parts = letter(await getLang());
  return (
    <section className="relative mx-auto max-w-6xl px-4 pb-28 pt-10 sm:px-6 lg:pt-16">
      {/* colour for the paper to sit on, so the sheet has somewhere to cast its shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-[18%] top-40 size-[36rem] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]"
      />

      <div className="letter-in relative max-w-[26rem] xl:w-[816px] xl:max-w-none">
        <Tilt className="relative">
          {/* the pile under the page on xl: two sheets fanned out a little (paper stays light in dark mode) */}
          <div data-theme="light" aria-hidden className="max-xl:hidden">
            <div className="letter-fan letter-under absolute inset-0 -rotate-[1.3deg] translate-x-[-6px] translate-y-3 [--depth:10] rounded-2xl bg-white shadow-[0_16px_40px_-24px_rgb(22_27_34/0.4)] ring-1 ring-ink/5" />
            <div className="letter-fan letter-under absolute inset-0 rotate-[0.9deg] translate-x-2 translate-y-1.5 [--depth:5] rounded-2xl bg-white shadow-[0_16px_40px_-24px_rgb(22_27_34/0.4)] ring-1 ring-ink/5" />
          </div>

          {/* one US Letter page at its real size on xl (816 × 1056, the editor's 100%), with 0.75 in margins */}
          <article
            data-theme="light"
            className="letter-sheet relative text-[15px] leading-[1.65] text-ink/85 xl:flex xl:aspect-[8.5/11] xl:flex-col xl:rounded-2xl xl:px-[72px] xl:py-16 xl:text-[15px]"
          >
            {parts.map((part, i) => (
              <div
                key={i}
                className={`letter-part max-xl:relative mt-6 first:mt-0 xl:mt-4 ${i === parts.length - 1 ? "xl:flex xl:flex-1 xl:flex-col xl:pt-4" : ""}`}
              >
                {part}
              </div>
            ))}
          </article>
        </Tilt>
      </div>

      {/* the footer's Team link (/about#team) lands here */}
      <Team serif={serif} />
    </section>
  );
}
