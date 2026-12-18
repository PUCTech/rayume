"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Check } from "@/components/icons";
import { Section, SectionHead, Reveal } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../../lang";
import { job, person, story } from "../story";

type Field = "name" | "contact" | "experience" | "dates" | "education" | "skills" | "keywords";

const text = copy({
  en: {
    title: "So it reads right, to people and to parsers.",
    lead: "LaTeX sets one clean column of real text, so an ATS reads the page the way a recruiter does.",
    hint: "Point at or tap a field to see where it sits on the page.",
    file: "lucas-mendes-nubank.pdf",
    pages: "1\u00a0page",
    parsed: "What an ATS reads",
    fields: { name: "Name", contact: "Email", experience: "Experience", dates: "Dates", education: "Education", skills: "Skills", keywords: `${job.company} keywords` } as Record<Field, string>,
    found: (n: number, of: number) => `${n} of ${of} in the resume`,
  },
  "pt-BR": {
    title: "Por isso é lido certo, por pessoas e por sistemas.",
    lead: "O LaTeX monta uma coluna limpa de texto de verdade, então o ATS lê a página do jeito que o recrutador lê.",
    hint: "Aponte ou toque em um campo e veja onde ele está na página.",
    file: "lucas-mendes-nubank.pdf",
    pages: "1\u00a0página",
    parsed: "O que um ATS lê",
    fields: { name: "Nome", contact: "E-mail", experience: "Experiência", dates: "Datas", education: "Formação", skills: "Habilidades", keywords: `Palavras-chave da ${job.company}` } as Record<Field, string>,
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
    lines: ["Built the course progress API in TypeScript and NestJS for 30,000 students", "Set up GitHub Actions pipelines with linting, tests and preview deployments for every pull request"],
  },
];
const skills = ["Go", "PostgreSQL", "Kafka", "gRPC", "TypeScript", "Docker"];
const values: Record<Exclude<Field, "keywords">, string | string[]> = {
  name: person.name,
  contact: person.email,
  experience: [`${role}, Lumen\u00a0Labs`, "Software Engineering Intern, Trilha"],
  dates: ["02/2025 – present", "07/2024 – 01/2025"],
  education: "B.S. Computer Science, PUC-SP, 2026",
  skills: skills.join(", "),
};
const found = job.keywords.filter((k) => [...r.tailored, ...skills].some((l) => l.includes(k)));

const serif = "font-['Times_New_Roman',Times,serif] text-[#111]";

// Why it gets read: the Nubank version typeset as a LaTeX page (HTML in its type), next to the fields an ATS pulls
// out of it. Pointing at (or focusing) a field marks where it sits on the page; the default is the Nubank keywords,
// which ties the posting from the hero back in. No score: only what's in the text.
export function Proof() {
  const t = text[useLang()];
  const [active, setActive] = useState<Field>("keywords");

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

  return (
    <Section labelledBy="proof-h">
      <SectionHead id="proof-h" title={t.title} lead={t.lead} titleWidth="max-w-[17ch]" />

      <Reveal className="mt-12 grid grid-cols-1 overflow-hidden rounded-[20px] bg-surface shadow-float lg:mt-16 lg:grid-cols-12">
        {/* the PDF */}
        <div className="bg-mist/60 p-4 sm:p-8 lg:col-span-7 lg:p-10">
          <p className="mb-3 flex justify-between gap-4 text-[13px] text-ink/70">
            <span className="truncate">{t.file}</span>
            <span className="shrink-0">{t.pages}</span>
          </p>
          <div lang="en" aria-hidden className={`@container bg-white px-[7%] pb-[9%] pt-[7%] shadow-card ${serif}`}>
            <div className="text-[2.35cqw] leading-[1.32]">
              <p className="text-center text-[4.8cqw] font-bold leading-none tracking-[0.01em]">
                <Hl on={active === "name"}>{person.name.toUpperCase()}</Hl>
              </p>
              <p className="mt-[1.6%] text-center">
                São Paulo, Brazil • <Hl on={active === "contact"} className="underline">{person.email}</Hl> • <span className="underline">{person.github}</span>
              </p>

              <Rule>Experience</Rule>
              {roles.map((x, n) => (
                <div key={x.at} className={n ? "mt-[2.2%]" : ""}>
                  <p className="flex justify-between font-bold">
                    <span>{x.at}</span>
                    <span className="font-normal">São Paulo, Brazil</span>
                  </p>
                  <p className="flex justify-between">
                    <Hl on={active === "experience"} className="font-bold">{x.role}</Hl>
                    <Hl on={active === "dates"}>{x.dates}</Hl>
                  </p>
                  <ul className="mt-[0.8%] space-y-[0.4%]">
                    {x.lines.map((l) => (
                      <li key={l} className="flex gap-[1.6%] pl-[2%]">
                        <span>•</span>
                        <span>{keyed(l)}.</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <Rule>Projects</Rule>
              <p>
                <b>Bandejão PUC</b> • Next.js, Supabase, {keyed("PostgreSQL")}
              </p>
              <p className="mt-[0.8%] flex gap-[1.6%] pl-[2%]">
                <span>•</span>
                <span>Built a web app that publishes the PUC-SP cafeteria menu and live queue estimates, used by about 2,000 students each month.</span>
              </p>

              <Rule>Education</Rule>
              <p className="flex justify-between">
                <Hl on={active === "education"}>
                  <b>B.S. in Computer Science</b> – PUC-SP
                </Hl>
                <span>2022 – 2026</span>
              </p>

              <Rule>Technical Skills</Rule>
              <p>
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
              </p>
            </div>
          </div>
        </div>

        {/* the parse */}
        <div className="p-5 sm:p-8 lg:col-span-5 lg:p-10">
          <h3 className="text-[15px] font-medium">{t.parsed}</h3>
          <p className="mt-1 text-[13px] text-ink/70">{t.hint}</p>
          <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {(Object.keys(values) as Exclude<Field, "keywords">[]).map((f) => (
              <Row key={f} f={f} label={t.fields[f]} active={active} set={setActive}>
                {[values[f]].flat().map((v) => (
                  <span key={v} lang="en" className="block">
                    {v}
                  </span>
                ))}
              </Row>
            ))}
            <Row f="keywords" label={t.fields.keywords} active={active} set={setActive}>
              <span className="flex flex-wrap gap-1.5">
                {job.keywords.map((k) => (
                  <span key={k} className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-0.5 text-[13px]">
                    {found.includes(k) && <Check aria-hidden weight="bold" className="size-3 text-success" />}
                    {k}
                  </span>
                ))}
              </span>
              <span className="mt-1.5 block text-[13px] text-ink/70">{t.found(found.length, job.keywords.length)}</span>
            </Row>
          </dl>
        </div>
      </Reveal>
    </Section>
  );
}

// a piece of the page that lights up while its field is active
function Hl({ on, children, className = "" }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={`rounded-[2px] transition-[background-color,box-shadow] duration-200 ${on ? "bg-accent/12 shadow-[0_0_0_2px_color-mix(in_oklab,var(--color-accent)_12%,transparent)]" : ""} ${className}`}>
      {children}
    </span>
  );
}

function Rule({ children }: { children: ReactNode }) {
  return <p className="mb-[1%] mt-[3.4%] border-b border-[#111] pb-[0.4%] text-[2.9cqw] leading-tight">{children}</p>;
}

function Row({ f, label, active, set, children }: { f: Field; label: string; active: Field; set: (f: Field) => void; children: ReactNode }) {
  const on = active === f;
  return (
    <div
      tabIndex={0}
      onMouseEnter={() => set(f)}
      onFocus={() => set(f)}
      className={`-mx-2 grid grid-cols-[7.5rem_1fr] gap-4 rounded-lg px-2 py-3 text-[14px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent-text ${on ? "bg-accent/[0.06]" : ""}`}
    >
      <dt className={on ? "text-ink" : "text-ink/70"}>{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
