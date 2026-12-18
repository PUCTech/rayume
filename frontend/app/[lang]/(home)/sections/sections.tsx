import Image from "next/image";
import Link from "next/link";
import { copy } from "@/lib/i18n";
import { getLang } from "../../server-lang";
import { BrandMark, type Brand } from "../../brands";
import { Mark } from "../../logo";
import { LoopVideo, Reveal } from "./motion";

// The landing below the hero, in the hero's language: centred section heads, white cards on hairlines, liquid glass
// only over colour (the experience panel and the closing panel), one entrance per block as it scrolls in.

const h2 = "font-heading text-[clamp(2.1rem,4.6vw,3.5rem)] leading-[1.02] tracking-[-0.045em]";
const lede = "mt-5 text-[17px] leading-[1.6] text-ink/65 sm:text-[18px]";
const card = "rounded-[28px] bg-surface shadow-card";

function Head({ id, title, body }: { id: string; title: string; body?: string }) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <h2 id={id} className={h2}>
        {title}
      </h2>
      {body && <p className={`${lede} mx-auto max-w-xl`}>{body}</p>}
    </Reveal>
  );
}

// ---- what counts as experience -----------------------------------------------------------------------------------

type Source = { note: string; line: string; skills: string[] };
const sourcesText = copy({
  en: {
    title: "Entry level doesn't mean an empty page.",
    body: "The things you did between classes are real experience. Write them the way you'd say them, and Rayume finds the skills hiding in them.",
    you: "What you wrote",
    us: "What Rayume made of it",
    sources: [
      { note: "did the database for our software eng project, 5 of us", line: "Designed the PostgreSQL schema for a 5-person course project and wrote its migration scripts", skills: ["SQL", "Teamwork"] },
      { note: "bookstore job on campus, crazy busy at semester start", line: "Handled 40+ customer requests a shift at a campus bookstore during semester rush", skills: ["Communication", "Pressure"] },
      { note: "hackathon last month, react app, we pitched it", line: "Shipped a working React prototype in 36 hours and pitched it to a panel of engineers", skills: ["React", "Shipping fast"] },
      { note: "ran the coding club events this year", line: "Organized 8 workshops for 200+ students as events lead of the coding club", skills: ["Leadership", "Planning"] },
    ] as Source[],
  },
  "pt-BR": {
    title: "Início de carreira não é página em branco.",
    body: "O que você fez entre uma aula e outra é experiência de verdade. Escreva do jeito que você falaria, e o Rayume encontra as habilidades escondidas ali.",
    you: "O que você escreveu",
    us: "O que o Rayume fez disso",
    sources: [
      { note: "fiz o banco do projeto de eng de software, éramos 5", line: "Modelou o schema PostgreSQL de um projeto de disciplina com 5 pessoas e escreveu os scripts de migração", skills: ["SQL", "Trabalho em equipe"] },
      { note: "trampo na livraria do campus, lotado no começo do semestre", line: "Atendeu mais de 40 clientes por turno na livraria do campus durante o começo do semestre", skills: ["Comunicação", "Pressão"] },
      { note: "hackathon mês passado, app em react, a gente apresentou", line: "Entregou um protótipo em React funcionando em 36 horas e apresentou para uma banca de engenheiros", skills: ["React", "Entregar rápido"] },
      { note: "cuidei dos eventos do clube de programação esse ano", line: "Organizou 8 workshops para mais de 200 alunos como responsável pelos eventos do clube de programação", skills: ["Liderança", "Planejamento"] },
    ],
  },
});

export async function Sources() {
  const t = sourcesText[await getLang()];
  return (
    <section aria-labelledby="sources" className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
      <Head id="sources" title={t.title} body={t.body} />
      {/* the colour panel the glass cards sit on; it keeps its light look in dark mode */}
      <Reveal className="mt-14">
        <div data-theme="light" className="relative overflow-hidden rounded-[32px] bg-accent-deep p-3 sm:p-5 lg:p-6">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_15%_10%,var(--color-accent)_0%,transparent_60%),radial-gradient(50%_70%_at_90%_90%,color-mix(in_oklab,var(--color-accent)_60%,white)_0%,transparent_60%)] opacity-90" />
          <ul className="relative grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
            {t.sources.map((s, i) => (
              <li key={s.note}>
                <Reveal delay={0.08 * i} className="glass glass-dark h-full rounded-[24px] p-5 text-white sm:p-6">
                  <p className="text-[12px] font-medium text-white/70">{t.you}</p>
                  <p className="mt-1.5 text-[15px] text-white/80">&ldquo;{s.note}&rdquo;</p>
                  <div aria-hidden className="my-4 flex items-center gap-2 text-white/50">
                    <span className="h-px flex-1 bg-white/20" />
                    <Mark className="h-3.5 w-auto" />
                    <span className="h-px flex-1 bg-white/20" />
                  </div>
                  <p className="sr-only">{t.us}</p>
                  <p className="text-[18px] font-medium leading-snug tracking-[-0.015em] sm:text-[19px]">{s.line}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {s.skills.map((k) => (
                      <li key={k} className="rounded-full bg-white px-2.5 py-1 text-[12px] font-medium text-accent-text">
                        {k}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

// ---- how it works: a real sequence, so it's numbered ---------------------------------------------------------------

const howText = copy({
  en: {
    title: "Three steps, then you're applying.",
    body: "Write your story once. Every application after that takes a couple of minutes.",
    steps: [
      ["Tell Rayume what you've done", "In your own words, as messy as you like. It asks follow-up questions and keeps everything in one Master Resume."],
      ["Paste the job you want", "From LinkedIn or any job page. Rayume picks what fits and rewrites it in the posting's words."],
      ["Download a PDF that gets read", "Typeset in LaTeX, one page, laid out so applicant tracking systems parse every line."],
    ],
    say: "I built the backend for our TCC, a Go API with Kafka",
    paste: "linkedin.com/jobs/view/backend-engineer",
    tailor: "Tailor",
    file: "lucas-mendes-nubank.pdf",
    meta: "1 page, ready to send",
  },
  "pt-BR": {
    title: "Três passos e você já está se candidatando.",
    body: "Conte sua história uma vez. Depois disso, cada candidatura leva poucos minutos.",
    steps: [
      ["Conte ao Rayume o que você fez", "Do seu jeito, bagunçado mesmo. Ele faz perguntas e guarda tudo em um Currículo Mestre."],
      ["Cole a vaga que você quer", "Do LinkedIn ou de qualquer site de vagas. O Rayume escolhe o que combina e reescreve com as palavras da vaga."],
      ["Baixe um PDF que é lido", "Diagramado em LaTeX, em uma página, organizado para os sistemas de recrutamento lerem cada linha."],
    ],
    say: "Fiz o backend do nosso TCC, uma API em Go com Kafka",
    paste: "linkedin.com/jobs/view/backend-engineer",
    tailor: "Adaptar",
    file: "lucas-mendes-nubank.pdf",
    meta: "1 página, pronto para enviar",
  },
});

export async function How() {
  const t = howText[await getLang()];
  const ui = [
    <div key="say" className="flex items-center gap-2 rounded-full bg-paper py-1.5 pl-4 pr-1.5 text-[13px] text-ink/80 shadow-card">
      <span className="min-w-0 flex-1 truncate">{t.say}</span>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-deep text-white" aria-hidden>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" /></svg>
      </span>
    </div>,
    <div key="paste" className="flex items-center gap-2 rounded-full bg-paper py-1.5 pl-4 pr-1.5 text-[13px] text-ink/70 shadow-card">
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-ink/50" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" /></svg>
      <span className="min-w-0 flex-1 truncate">{t.paste}</span>
      <span className="rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-on-ink">{t.tailor}</span>
    </div>,
    <div key="file" className="flex items-center gap-3 rounded-2xl bg-paper p-2.5 text-[13px] shadow-card">
      <span className="grid h-10 w-8 shrink-0 place-items-center rounded-md bg-error/10 text-[9px] font-bold text-error-text" aria-hidden>PDF</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{t.file}</span>
        <span className="block text-[12px] text-ink/70">{t.meta}</span>
      </span>
      <span className="grid size-8 place-items-center rounded-full bg-success/12 text-success-text" aria-hidden>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>
      </span>
    </div>,
  ];
  return (
    <section id="how" aria-labelledby="how-h" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
      <Head id="how-h" title={t.title} body={t.body} />
      <ol className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {t.steps.map(([title, body], i) => (
          <li key={title}>
            <Reveal delay={0.1 * i} className={`${card} flex h-full flex-col p-6 sm:p-7`}>
              <span className="grid size-8 place-items-center rounded-full bg-accent-deep text-[13px] font-semibold text-white">{i + 1}</span>
              <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.02em]">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{body}</p>
              <div aria-hidden className="mt-auto pt-8">
                <div className="rounded-[20px] bg-mist/70 p-4">{ui[i]}</div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- the product, as one grid --------------------------------------------------------------------------------------

const productText = copy({
  en: {
    title: "Everything between your notes and the offer.",
    body: "Tailoring, a real editor, a browser extension and your own AI app, all working on the same resume.",
    tTitle: "One resume, tailored to every job",
    tBody: "Paste a posting and Rayume rewords your experience in its language. It never invents what you didn't do.",
    tVideo: "Rayume tailoring a resume to a backend internship posting in the editor",
    edTitle: "Edit it like a document",
    edBody: "Click any line and type. The LaTeX PDF is typeset again in under a second.",
    edAlt: "Lucas Mendes's resume, with one bullet being edited",
    exTitle: "Tailor from the job post",
    exBody: "On LinkedIn, Greenhouse, Lever, Workday, Gupy and most job pages.",
    exVideo: "The Rayume extension tailoring a resume from a LinkedIn job",
    exLink: "Get the extension",
    aiTitle: "Or ask your AI for it",
    aiBody: "Claude, ChatGPT, Grok, Claude Code, Codex and Cursor can write and tailor from your real experience.",
    aiLink: "Connect an app",
    tpTitle: "Six LaTeX templates",
    tpBody: "Each one previews with your own data before you pick it.",
    tpLink: "See the templates",
  },
  "pt-BR": {
    title: "Tudo entre suas anotações e a proposta.",
    body: "Adaptação, um editor de verdade, uma extensão do navegador e o seu app de IA, todos no mesmo currículo.",
    tTitle: "Um currículo, adaptado a cada vaga",
    tBody: "Cole uma vaga e o Rayume reescreve sua experiência com as palavras dela. Nunca inventa o que você não fez.",
    tVideo: "O Rayume adaptando um currículo a uma vaga de estágio em backend no editor",
    edTitle: "Edite como um documento",
    edBody: "Clique em qualquer linha e digite. O PDF em LaTeX é diagramado de novo em menos de um segundo.",
    edAlt: "O currículo de Lucas Mendes, com um tópico sendo editado",
    exTitle: "Adapte direto da vaga",
    exBody: "No LinkedIn, Greenhouse, Lever, Workday, Gupy e na maioria dos sites de vagas.",
    exVideo: "A extensão do Rayume adaptando um currículo a partir de uma vaga do LinkedIn",
    exLink: "Baixar a extensão",
    aiTitle: "Ou peça para a sua IA",
    aiBody: "Claude, ChatGPT, Grok, Claude Code, Codex e Cursor escrevem e adaptam a partir da sua experiência real.",
    aiLink: "Conectar um app",
    tpTitle: "Seis modelos em LaTeX",
    tpBody: "Cada um mostra uma prévia com os seus dados antes de você escolher.",
    tpLink: "Ver os modelos",
  },
});

const apps: [string, string][] = [
  ["claude", "Claude"],
  ["openai", "ChatGPT"],
  ["grok", "Grok"],
  ["claude-code", "Claude Code"],
  ["codex", "Codex"],
  ["cursor", "Cursor"],
];
const extensionUrl = "https://github.com/PUCTech/rayume/releases/latest/download/rayume-extension.zip";
const more = "mt-4 inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline";

function CardText({ title, body }: { title: string; body: string }) {
  return (
    <>
      <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink/65">{body}</p>
    </>
  );
}

export async function Product() {
  const t = productText[await getLang()];
  return (
    <section aria-labelledby="product-h" className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
      <Head id="product-h" title={t.title} body={t.body} />
      <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
        {/* tailoring: the widest card, with the real clip */}
        <Reveal className="md:col-span-2 lg:col-span-4">
          <article id="tailoring" className={`${card} flex h-full scroll-mt-24 flex-col overflow-hidden`}>
            <div className="p-6 sm:p-7">
              <CardText title={t.tTitle} body={t.tBody} />
            </div>
            <div className="mt-auto px-3 pb-3 sm:px-4 sm:pb-4">
              <LoopVideo name="tailoring" label={t.tVideo} className="aspect-[16/10] w-full rounded-[20px] bg-mist object-cover object-top" />
            </div>
          </article>
        </Reveal>

        {/* the editor: the real render with a bullet clicked into */}
        <Reveal delay={0.08} className="lg:col-span-2">
          <article id="editor" className={`${card} flex h-full scroll-mt-24 flex-col overflow-hidden`}>
            <div className="p-6 sm:p-7">
              <CardText title={t.edTitle} body={t.edBody} />
            </div>
            <div className="relative mx-6 mt-auto h-64 overflow-hidden rounded-t-[14px] shadow-card sm:mx-7 lg:h-auto lg:flex-1">
              <Image src="/resumes/classic.png" alt={t.edAlt} fill sizes="(min-width: 1024px) 320px, 90vw" className="object-cover object-top" />
              <span aria-hidden className="absolute left-[5%] top-[15.5%] h-[3%] w-[90%] rounded-[4px] bg-accent/10 ring-2 ring-accent/50" />
            </div>
          </article>
        </Reveal>

        {/* the extension */}
        <Reveal className="lg:col-span-2">
          <article id="extension" className={`${card} flex h-full scroll-mt-24 flex-col overflow-hidden`}>
            <div className="p-6 sm:p-7">
              <CardText title={t.exTitle} body={t.exBody} />
              <a href={extensionUrl} className={more}>{t.exLink}</a>
            </div>
            <div className="mt-auto px-3 pb-3 sm:px-4 sm:pb-4">
              <LoopVideo name="extension" label={t.exVideo} className="aspect-[4/3] w-full rounded-[20px] bg-mist object-cover object-left-top" />
            </div>
          </article>
        </Reveal>

        {/* AI apps */}
        <Reveal delay={0.08} className="lg:col-span-2">
          <article id="ai-apps" className={`${card} flex h-full scroll-mt-24 flex-col p-6 sm:p-7`}>
            <CardText title={t.aiTitle} body={t.aiBody} />
            <Link href="/docs" className={more}>{t.aiLink}</Link>
            <ul className="mt-auto grid grid-cols-3 gap-2 pt-6">
              {apps.map(([file, name]) => (
                <li key={file} className="flex flex-col items-center gap-2 rounded-2xl bg-mist/70 px-2 py-4 text-center text-[12px] text-ink/70">
                  <Image src={`/logos/apps/${file}.svg`} alt="" width={28} height={28} className="size-7" />
                  {name}
                </li>
              ))}
            </ul>
          </article>
        </Reveal>

        {/* templates: three of the six, fanned */}
        <Reveal delay={0.16} className="md:col-span-2 lg:col-span-2">
          <article className={`${card} group flex h-full flex-col overflow-hidden p-6 sm:p-7`}>
            <CardText title={t.tpTitle} body={t.tpBody} />
            <Link href="/templates" className={more}>{t.tpLink}</Link>
            <div aria-hidden className="relative -mx-6 -mb-6 mt-auto h-60 sm:-mx-7 sm:-mb-7">
              {["jake", "classic", "modern"].map((n, i) => (
                <div
                  key={n}
                  className={`absolute -bottom-16 left-1/2 aspect-[8.5/11] w-[46%] overflow-hidden rounded-lg bg-white shadow-float transition-transform duration-500 ease-out ${
                    ["-translate-x-[110%] -rotate-6 group-hover:-translate-x-[118%] group-hover:-rotate-9", "-translate-x-1/2 z-10 group-hover:-translate-y-2", "translate-x-[10%] rotate-6 group-hover:translate-x-[18%] group-hover:rotate-9"][i]
                  }`}
                >
                  <Image src={`/resumes/${n}.png`} alt="" fill sizes="200px" className="object-cover object-top" />
                </div>
              ))}
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

// ---- the comparison ------------------------------------------------------------------------------------------------

type Mark3 = "yes" | "part" | "no";
const tools: { name: string; brand?: Brand; cells: Mark3[] }[] = [
  { name: "Rayume", cells: ["yes", "yes", "yes", "yes"] },
  { name: "Canva", brand: "canva", cells: ["part", "part", "no", "yes"] },
  { name: "Word", brand: "word", cells: ["yes", "part", "no", "yes"] },
  { name: "Google Docs", brand: "docs", cells: ["yes", "part", "no", "yes"] },
  { name: "Notion", brand: "notion", cells: ["no", "part", "no", "yes"] },
  { name: "Overleaf", brand: "overleaf", cells: ["yes", "no", "no", "no"] },
  { name: "ChatGPT", brand: "openai", cells: ["no", "yes", "part", "yes"] },
];
const compareText = copy({
  en: {
    title: "Why not just use what you already have?",
    body: "Every other tool does one part of the job. Rayume does all four.",
    criteria: [["Reads well in ATS", "ATS"], ["Writes it with you", "Writes"], ["Tailors to each job", "Tailors"], ["No code", "No code"]],
    notes: ["Writes it, tailors it, typesets it. You just hit send.", "Gorgeous, until the ATS reads it as alphabet soup.", "Move one bullet and a mystery page two appears.", "Free, fine, and identical to the other 400 applicants.", "Cute as a link. Exports like a ransom note.", "Stunning, right after you spend a weekend learning LaTeX.", "Calls you “synergy-driven.” Formatting not included."],
    tick: { yes: "Yes", part: "Partly", no: "No" },
    tool: "Tool",
    note: "Note",
  },
  "pt-BR": {
    title: "Por que não usar o que você já tem?",
    body: "Cada ferramenta faz uma parte do trabalho. O Rayume faz as quatro.",
    criteria: [["Lido direito pelo ATS", "ATS"], ["Escreve com você", "Escreve"], ["Adapta a cada vaga", "Adapta"], ["Sem código", "Sem código"]],
    notes: ["Escreve, adapta e diagrama. Você só aperta enviar.", "Lindo, até o ATS ler como sopa de letrinhas.", "Mexa em um tópico e surge uma página dois misteriosa.", "De graça, ok, e igualzinho ao dos outros 400 candidatos.", "Fofo como link. Exporta como bilhete de sequestro.", "Impecável, logo depois de você passar um fim de semana aprendendo LaTeX.", "Te chama de “orientado a sinergia”. Formatação não inclusa."],
    tick: { yes: "Sim", part: "Em parte", no: "Não" },
    tool: "Ferramenta",
    note: "Observação",
  },
});

function Tick({ v, us, label }: { v: Mark3; us: boolean; label: string }) {
  return (
    <span className="inline-flex">
      <span
        aria-hidden
        className={`grid size-6 place-items-center rounded-full ${v === "yes" ? (us ? "bg-accent-deep text-white" : "bg-ink text-on-ink") : v === "part" ? "bg-ink/[0.08] text-ink/70" : "text-ink/30"}`}
      >
        {v === "yes" ? (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>
        ) : v === "part" ? (
          <svg viewBox="0 0 16 16" className="size-3" fill="currentColor"><path d="M8 2a6 6 0 0 1 0 12z" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4.5 8h7" /></svg>
        )}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export async function Compare() {
  const t = compareText[await getLang()];
  return (
    <section id="why" aria-labelledby="why-h" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
      <Head id="why-h" title={t.title} body={t.body} />
      <Reveal className={`${card} mt-14 overflow-hidden p-2 sm:p-3`}>
        <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[15px]">
          <colgroup>
            <col className="w-[38%] sm:w-44" />
            <col span={4} />
            <col className="max-lg:hidden lg:w-[36%]" />
          </colgroup>
          <thead>
            <tr className="text-[12px] text-ink/70 sm:text-[13px]">
              <th scope="col" className="px-3 pb-3 pt-3 font-normal sm:px-4"><span className="sr-only">{t.tool}</span></th>
              {t.criteria.map(([label, short]) => (
                <th key={label} scope="col" className="px-1 pb-3 pt-3 text-center font-normal leading-tight">
                  <span className="lg:hidden"><abbr title={label} className="no-underline">{short}</abbr></span>
                  <span className="max-lg:hidden">{label}</span>
                </th>
              ))}
              <th scope="col" className="pb-3 pt-3 font-normal max-lg:hidden"><span className="sr-only">{t.note}</span></th>
            </tr>
          </thead>
          <tbody>
            {tools.map((r, i) => {
              const us = !r.brand;
              const cell = `py-3.5 sm:py-4 ${us ? "bg-accent/[0.07]" : "border-t border-ink/[0.07]"}`;
              return (
                <tr key={r.name}>
                  <th scope="row" className={`${cell} px-3 font-medium sm:px-4 ${us ? "rounded-l-2xl" : ""}`}>
                    <span className="inline-flex items-center gap-2.5">
                      {r.brand ? <BrandMark brand={r.brand} className="size-4 shrink-0 text-ink/70" /> : <Mark className="h-5 w-auto shrink-0 text-accent-text" />}
                      <span className="truncate">{r.name}</span>
                    </span>
                  </th>
                  {r.cells.map((c, j) => (
                    <td key={j} className={`${cell} text-center ${us && j === 3 ? "max-lg:rounded-r-2xl" : ""}`}>
                      <Tick v={c} us={us} label={t.tick[c]} />
                    </td>
                  ))}
                  <td className={`${cell} pr-4 text-[14px] max-lg:hidden ${us ? "rounded-r-2xl font-medium text-ink" : "text-ink/70"}`}>{t.notes[i]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Reveal>
    </section>
  );
}

// ---- the closing panel -----------------------------------------------------------------------------------------------

const closingText = copy({
  en: { title: "Your first tech job starts with one good page.", body: "Write it once. Tailor it in minutes. Send it with confidence.", build: "Build my resume", extension: "Get the extension" },
  "pt-BR": { title: "Seu primeiro emprego em tecnologia começa com uma boa página.", body: "Escreva uma vez. Adapte em minutos. Envie com confiança.", build: "Criar meu currículo", extension: "Baixar a extensão" },
});

export async function Closing() {
  const t = closingText[await getLang()];
  return (
    <section className="px-3 pb-6 pt-8 sm:px-6">
      <Reveal>
        <div data-theme="light" className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-accent-deep px-6 py-24 text-center text-white sm:py-32">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_90%_at_50%_120%,color-mix(in_oklab,var(--color-accent)_55%,white)_0%,transparent_60%),radial-gradient(50%_60%_at_0%_0%,var(--color-accent)_0%,transparent_70%)]" />
          <div className="relative">
            <Mark className="mx-auto h-12 w-auto" />
            <h2 className={`${h2} mx-auto mt-8 max-w-3xl`}>{t.title}</h2>
            <p className="mx-auto mt-5 max-w-md text-[18px] text-white/80">{t.body}</p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-[15px] font-medium text-accent-text shadow-[0_10px_30px_-12px_rgb(10_6_90/0.6)] transition duration-300 hover:-translate-y-px active:scale-[0.98]">
                {t.build}
              </Link>
              <a href={extensionUrl} className="glass glass-dark inline-flex h-12 items-center justify-center rounded-full px-7 text-[15px] font-medium text-white transition duration-300 hover:-translate-y-px hover:bg-white/15 active:scale-[0.98]">
                {t.extension}
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
