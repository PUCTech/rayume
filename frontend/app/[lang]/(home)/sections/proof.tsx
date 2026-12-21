"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { motion, useInView } from "motion/react";
import { REST, useLoop } from "../loop";
import { Check } from "@/components/icons";
import {
  Section,
  SectionHead,
  Reveal,
  useStill,
  ease,
} from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { job, person, story } from "../story";
import { Dither } from "../dither";

type Stage = "tex" | "page" | "wire";
const stages: Stage[] = ["tex", "page", "wire"];
type Field =
  | "name"
  | "contact"
  | "experience"
  | "dates"
  | "education"
  | "skills"
  | "keywords";

const text = copy({
  en: {
    title: "So it reads right, to people and to parsers.",
    lead: "LaTeX sets one clean column of real text, so an ATS reads the page the way a recruiter does.",
    hint: "Point at or tap a field to see where it sits on the page.",
    file: {
      tex: "lucas-mendes-nubank.tex",
      page: "lucas-mendes-nubank.pdf",
      wire: "lucas-mendes-nubank.txt",
    } as Record<Stage, string>,
    views: "Show the resume as",
    stages: { tex: "LaTeX", page: "PDF", wire: "ATS" } as Record<Stage, string>,
    parsed: "What an ATS reads",
    fields: {
      name: "Name",
      contact: "Email",
      experience: "Experience",
      dates: "Dates",
      education: "Education",
      skills: "Skills",
      keywords: `${job.company} keywords`,
    } as Record<Field, string>,
    found: (n: number, of: number) => `${n} of ${of} in the resume`,
  },
  "pt-BR": {
    title: "Por isso é lido certo, por pessoas e por sistemas.",
    lead: "O LaTeX monta uma coluna limpa de texto de verdade, então o ATS lê a página do jeito que o recrutador lê.",
    hint: "Aponte ou toque em um campo e veja onde ele está na página.",
    file: {
      tex: "lucas-mendes-nubank.tex",
      page: "lucas-mendes-nubank.pdf",
      wire: "lucas-mendes-nubank.txt",
    } as Record<Stage, string>,
    views: "Mostrar o currículo como",
    stages: { tex: "LaTeX", page: "PDF", wire: "ATS" } as Record<Stage, string>,
    parsed: "O que um ATS lê",
    fields: {
      name: "Nome",
      contact: "E-mail",
      experience: "Experiência",
      dates: "Datas",
      education: "Formação",
      skills: "Habilidades",
      keywords: `Palavras-chave da ${job.company}`,
    } as Record<Field, string>,
    found: (n: number, of: number) => `${n} de ${of} no currículo`,
  },
});

// Lucas's Nubank version, as its PDF says it (in English: resumes keep their own language).
const r = story.en;
const role = r.employer.split(", ")[1];
const roles = [
  { at: "Lumen Labs", role, dates: "Feb 2025 – Present", lines: r.tailored },
  {
    at: "Trilha",
    role: "Software Engineering Intern",
    dates: "Jul 2024 – Jan 2025",
    lines: [
      "Built the course progress API in TypeScript and NestJS for 30,000 students",
      "Set up GitHub Actions pipelines with linting, tests and preview deployments for every pull request",
    ],
  },
];
const skills = ["Go", "PostgreSQL", "Kafka", "gRPC", "TypeScript", "Docker"];
const values: Record<Exclude<Field, "keywords">, string | string[]> = {
  name: person.name,
  contact: person.email,
  experience: [
    `${role}, Lumen\u00a0Labs`,
    "Software Engineering Intern, Trilha",
  ],
  dates: ["02/2025 – present", "07/2024 – 01/2025"],
  education: "B.S. Computer Science, PUC-SP, 2026",
  skills: skills.join(", "),
};
const found = job.keywords.filter((k) =>
  [...r.tailored, ...skills].some((l) => l.includes(k)),
);

const serif = "font-['Times_New_Roman',Times,serif] text-[#111]";
// how the source shows LaTeX's special characters (display only: this text is never compiled)
const esc = (x: string) => x.replace(/[\\%&]/g, (c) => (c === "\\" ? "\\textbackslash{}" : `\\${c}`));

// Why it gets read, in three states of one sheet: the LaTeX source Rayume writes, the page it typesets, and what an
// ATS keeps of it, every line stripped to a hairline of plain text (no columns, no images, nothing to misread).
// In view it plays source → page → hairlines and the parsed fields fill in on the right, rests, and plays again;
// the switch picks any state (and stops the loop). Pointing at a field marks where it sits, on the page or on the hairlines. No score, only what's in the
// text.
export function Proof() {
  const t = text[useLang()];
  const still = useStill();
  const [active, setActive] = useState<Field>("keywords");
  const sheet = useRef<HTMLDivElement>(null);
  const seen = useInView(sheet, { once: true, margin: "0px 0px -25% 0px" });
  const onScreen = useInView(sheet, { amount: 0.2 });
  const [played, setPlayed] = useState<Stage>("tex");
  const [picked, setPicked] = useState<Stage | null>(null);
  // reduced motion opens on the finished state
  const stage = picked ?? (still ? "wire" : played);
  const read = still || stage === "wire" || played === "wire";

  // source → page → hairlines, a rest on the hairlines, then from the source again; picking a state stops it
  const cycle = useLoop(seen && onScreen && !still && !picked, 4200 + 1300 + REST);
  useEffect(() => {
    if (!seen || still || picked) return;
    const ids = [setTimeout(() => setPlayed("tex"), 0), setTimeout(() => setPlayed("page"), 1600), setTimeout(() => setPlayed("wire"), 4200)];
    return () => ids.forEach(clearTimeout);
  }, [seen, still, picked, cycle]);

  // marks the posting's keywords inside a line
  const keyed = (line: string) =>
    line.split(new RegExp(`(${job.keywords.join("|")})`)).map((part, i) =>
      job.keywords.includes(part) ? (
        <Hl key={i} on={active === "keywords"}>
          {part}
        </Hl>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );

  let n = 0; // each line's place, for the top-to-bottom cascade

  return (
    <Section labelledBy="proof-h">
      <SectionHead
        id="proof-h"
        title={t.title}
        lead={t.lead}
        titleWidth="max-w-[17ch]"
      />

      <Reveal className="mt-10 grid grid-cols-1 overflow-hidden rounded-[32px] bg-surface shadow-float lg:mt-12 lg:grid-cols-12">
        {/* the sheet, in its three states */}
        <div className="relative isolate bg-(--color-pool) p-4 sm:p-8 lg:col-span-7 lg:p-10">
          <Dither color="var(--color-accent)" className="-z-10 opacity-60" />
          <div className="mb-3 flex items-center justify-between gap-4">
            <p className="truncate text-[13px] text-ink/70">{t.file[stage]}</p>
            <div
              role="group"
              aria-label={t.views}
              className="flex shrink-0 rounded-full bg-ink/[0.05] p-0.5"
            >
              {stages.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={stage === s}
                  onClick={() => setPicked(s)}
                  className={`relative h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] transition-colors active:scale-[0.97] sm:h-8 pointer-coarse:h-11 ${stage === s ? "text-ink" : "text-ink/70 hover:text-ink"}`}
                >
                  {stage === s && (
                    <motion.span
                      layoutId="proof-stage"
                      aria-hidden
                      transition={
                        still
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-full bg-surface shadow-card"
                    />
                  )}
                  <span className="relative">{t.stages[s]}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            ref={sheet}
            lang="en"
            aria-hidden
            data-stage={stage}
            className={`group/sheet relative overflow-hidden @container rounded-[24px] bg-white px-[7%] pb-[9%] pt-[7%] shadow-float ${serif}`}
          >
            {/* the parser's pass: one accent hairline sweeping down as the page turns to text */}
            {stage === "wire" && !still && (
              <motion.span
                key={`scan-${picked ?? "auto"}`}
                aria-hidden
                initial={{ top: "0%", opacity: 1 }}
                animate={{ top: "100%", opacity: [1, 1, 0] }}
                transition={{ duration: 1.3, ease }}
                className="pointer-events-none absolute inset-x-0 z-10 h-px bg-accent shadow-[0_0_12px_2px_color-mix(in_oklab,var(--color-accent)_35%,transparent)]"
              />
            )}
            <div className="text-[2.35cqw] leading-[1.32]">
              <Line
                i={n++}
                tex={<Cmd c="name" a={[person.name]} />}
                className="text-center"
              >
                <p className="text-[4.8cqw] font-bold leading-none tracking-[0.01em]">
                  <Hl on={active === "name"}>{person.name.toUpperCase()}</Hl>
                </p>
              </Line>
              <Line
                i={n++}
                tex={
                  <Cmd
                    c="contact"
                    a={["São Paulo, Brazil", person.email, person.github]}
                  />
                }
                className="mt-[1.6%] text-center"
              >
                São Paulo, Brazil •{" "}
                <span className="underline">
                  <Hl on={active === "contact"}>{person.email}</Hl>
                </span>{" "}
                • <span className="underline">{person.github}</span>
              </Line>

              <Line i={n++} tex={<Cmd c="section" a={["Experience"]} />} rule>
                Experience
              </Line>
              {roles.map((x, k) => (
                <Fragment key={x.at}>
                  <Line
                    i={n++}
                    tex={
                      <Cmd
                        c="role"
                        a={[x.at, x.role, x.dates.replace("–", "--")]}
                      />
                    }
                    className={k ? "mt-[2.2%]" : ""}
                  >
                    <p className="flex justify-between font-bold">
                      <span>{x.at}</span>
                      <span className="font-normal">São Paulo, Brazil</span>
                    </p>
                    <p className="flex justify-between">
                      <Hl on={active === "experience"} className="font-bold">
                        {x.role}
                      </Hl>
                      <Hl on={active === "dates"}>{x.dates}</Hl>
                    </p>
                  </Line>
                  {x.lines.map((l, j) => (
                    <Line
                      i={n++}
                      key={l}
                      tex={<Item text={l} />}
                      className={`pl-[2%] ${j ? "mt-[0.4%]" : "mt-[0.8%]"}`}
                    >
                      <p className="flex gap-[1.6%]">
                        <span>•</span>
                        <span>{keyed(l)}.</span>
                      </p>
                    </Line>
                  ))}
                </Fragment>
              ))}

              <Line i={n++} tex={<Cmd c="section" a={["Projects"]} />} rule>
                Projects
              </Line>
              <Line
                i={n++}
                tex={
                  <Cmd
                    c="project"
                    a={["Bandejão PUC", "Next.js, Supabase, PostgreSQL"]}
                  />
                }
              >
                <b>Bandejão PUC</b> • Next.js, Supabase, {keyed("PostgreSQL")}
              </Line>
              <Line
                i={n++}
                tex={
                  <Item text="Built a web app that publishes the PUC-SP cafeteria menu and live queue estimates" />
                }
                className="mt-[0.8%] pl-[2%]"
              >
                <p className="flex gap-[1.6%]">
                  <span>•</span>
                  <span>
                    Built a web app that publishes the PUC-SP cafeteria menu and
                    live queue estimates, used by about 2,000 students each
                    month.
                  </span>
                </p>
              </Line>

              <Line i={n++} tex={<Cmd c="section" a={["Education"]} />} rule>
                Education
              </Line>
              <Line
                i={n++}
                tex={
                  <Cmd
                    c="degree"
                    a={["B.S. in Computer Science", "PUC-SP", "2022 -- 2026"]}
                  />
                }
              >
                <p className="flex justify-between">
                  <Hl on={active === "education"}>
                    <b>B.S. in Computer Science</b> – PUC-SP
                  </Hl>
                  <span>2022 – 2026</span>
                </p>
              </Line>

              <Line
                i={n++}
                tex={<Cmd c="section" a={["Technical Skills"]} />}
                rule
              >
                Technical Skills
              </Line>
              <Line
                i={n++}
                tex={
                  <Cmd
                    c="skills"
                    a={["Languages and data", skills.join(", ")]}
                  />
                }
              >
                <b>Languages and data: </b>
                <Hl on={active === "skills"}>
                  {skills.map((s, i) => (
                    <Fragment key={s}>
                      {i > 0 && ", "}
                      {keyed(s)}
                    </Fragment>
                  ))}
                </Hl>
                .
              </Line>
            </div>
          </div>
        </div>

        {/* the parse: it fills in as the parser passes */}
        <div className="p-5 sm:p-8 lg:col-span-5 lg:p-10">
          <h3 className="text-[15px] font-medium">{t.parsed}</h3>
          <p className="mt-1 text-[13px] text-ink/70">{t.hint}</p>
          <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {(Object.keys(values) as Exclude<Field, "keywords">[]).map(
              (f, i) => (
                <Row
                  key={f}
                  f={f}
                  i={i}
                  read={read}
                  still={still}
                  label={t.fields[f]}
                  active={active}
                  set={setActive}
                >
                  {[values[f]].flat().map((v) => (
                    <span key={v} lang="en" className="block">
                      {v}
                    </span>
                  ))}
                </Row>
              ),
            )}
            <Row
              f="keywords"
              i={6}
              read={read}
              still={still}
              label={t.fields.keywords}
              active={active}
              set={setActive}
            >
              <span className="flex flex-wrap gap-1.5">
                {job.keywords.map((k) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[13px] text-success-text"
                  >
                    {found.includes(k) && (
                      <Check aria-hidden weight="bold" className="size-3" />
                    )}
                    {k}
                  </span>
                ))}
              </span>
              <span className="mt-1.5 block text-[13px] text-ink/70">
                {t.found(found.length, job.keywords.length)}
              </span>
            </Row>
          </dl>
        </div>
      </Reveal>
    </Section>
  );
}

// LaTeX source, coloured the way an editor would: the command, its braces, its text
function Cmd({ c, a }: { c: string; a: string[] }) {
  return (
    <>
      <span className="text-accent-text">\{c}</span>
      {a.map((x, i) => (
        <Fragment key={i}>
          <span className="text-ink/40">{"{"}</span>
          {esc(x)}
          <span className="text-ink/40">{"}"}</span>
        </Fragment>
      ))}
    </>
  );
}
function Item({ text }: { text: string }) {
  return (
    <>
      <span className="pl-[3%] text-accent-text">\item</span> {esc(text)}
    </>
  );
}

type LineProps = {
  tex: ReactNode;
  i: number;
  rule?: boolean;
  className?: string;
  children: ReactNode;
};

// One line of the sheet: its source and its typeset form share a grid cell and swap. On the hairline state the
// typeset text turns transparent and its strike-through (the exact width of the words) stays: text with no form.
function Line({ tex, i, rule = false, className = "", children }: LineProps) {
  const delay = { transitionDelay: `${i * 45}ms` } as CSSProperties;
  return (
    <div className={`grid ${rule ? "mb-[1%] mt-[3.4%]" : ""} ${className}`}>
      <p
        style={delay}
        className="col-start-1 row-start-1 truncate text-left font-mono text-[2cqw] leading-[1.32] text-ink/85 opacity-0 transition-opacity duration-500 group-data-[stage=tex]/sheet:opacity-100"
      >
        {tex}
      </p>
      <div
        style={delay}
        className={`col-start-1 row-start-1 line-through decoration-transparent decoration-1 transition-[opacity,translate,color,text-decoration-color,border-color] duration-500 group-data-[stage=tex]/sheet:translate-y-[0.6cqw] group-data-[stage=tex]/sheet:opacity-0 group-data-[stage=wire]/sheet:text-transparent group-data-[stage=wire]/sheet:decoration-ink/45 ${
          rule
            ? "border-b border-[#111] pb-[0.4%] text-[2.9cqw] leading-tight group-data-[stage=tex]/sheet:border-transparent group-data-[stage=wire]/sheet:border-ink/15"
            : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}

// a piece of the page that lights up while its field is active (on the hairlines, its wire turns accent)
function Hl({
  on,
  children,
  className = "",
}: {
  on: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`rounded-[2px] line-through decoration-transparent transition-[background-color,box-shadow,text-decoration-color] duration-200 ${
        on
          ? "bg-accent/12 shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-accent)_12%,transparent)] group-data-[stage=wire]/sheet:decoration-accent group-data-[stage=wire]/sheet:bg-transparent group-data-[stage=wire]/sheet:shadow-none group-data-[stage=wire]/sheet:decoration-2"
          : ""
      } ${className}`}
    >
      {children}
    </span>
  );
}

function Row({
  f,
  i,
  read,
  still,
  label,
  active,
  set,
  children,
}: {
  f: Field;
  i: number;
  read: boolean;
  still: boolean;
  label: string;
  active: Field;
  set: (f: Field) => void;
  children: ReactNode;
}) {
  const on = active === f;
  return (
    <div
      tabIndex={0}
      onMouseEnter={() => set(f)}
      onFocus={() => set(f)}
      className={`-mx-2 grid grid-cols-[7.5rem_1fr] gap-4 rounded-lg px-2 py-3 text-[14px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent-text ${on ? "bg-accent/[0.06]" : ""}`}
    >
      <dt className={on ? "text-ink" : "text-ink/70"}>{label}</dt>
      <motion.dd
        initial={false}
        animate={read ? { opacity: 1, x: 0 } : { opacity: 0.18, x: -4 }}
        transition={
          still
            ? { duration: 0 }
            : { duration: 0.5, delay: read ? 0.35 + i * 0.12 : 0, ease }
        }
        className="min-w-0 break-words"
      >
        {children}
      </motion.dd>
    </div>
  );
}
