// The hero's job switcher: Lucas's Master Resume and three versions of it, one per job (docs/design/references/hero.md).
// Every version only rewords and reorders the facts in story.ts (the services, the Kafka move, the tests); never add
// a fact, a number or an outcome here that story.ts doesn't have. Nubank's version is story.ts's own.
import { copy } from "@/lib/i18n";
import { job, otherJobs, story } from "../story";

export type Fact = "services" | "kafka" | "tests";
export type Version = {
  id: "master" | "nubank" | "ifood" | "stripe" | "vtex";
  company?: { logo: string; brand: string; name: string };
  // the words the job asks for, marked on the page
  keys: string[];
  bullets: { id: Fact; text: string }[];
};

const [ifood, stripe, vtexJob] = otherJobs;
const facts = (lines: string[], order: Fact[] = ["services", "kafka", "tests"]) => lines.map((text, i) => ({ id: order[i], text }));

export const versions = copy<Version[]>({
  en: [
    { id: "master", keys: job.keywords, bullets: facts(story.en.master) },
    { id: "nubank", company: { ...job, name: job.company }, keys: job.keywords, bullets: facts(story.en.tailored) },
    {
      id: "ifood",
      company: { ...ifood, name: ifood.company },
      keys: ["Kafka", "event-driven", "Go", "PostgreSQL"],
      bullets: facts(
        [
          "Moved service messaging to Kafka, cutting failed syncs by 40%",
          "Built event-driven Go and PostgreSQL services for a platform used by 1,200 clinics",
          "Raised test coverage from 41% to 78% and reviewed the backend team's code",
        ],
        ["kafka", "services", "tests"],
      ),
    },
    {
      id: "stripe",
      company: { ...stripe, name: stripe.company },
      keys: ["gRPC", "API", "Go", "test coverage"],
      bullets: facts(
        [
          "Shipped Go services for a scheduling platform used by 1,200 clinics, reviewing every gRPC API change",
          "Raised test coverage from 41% to 78% across the backend",
          "Cut failed syncs by 40% by moving service messaging to Kafka",
        ],
        ["services", "tests", "kafka"],
      ),
    },
  ],
  "pt-BR": [
    { id: "master", keys: job.keywords, bullets: facts(story["pt-BR"].master) },
    { id: "nubank", company: { ...job, name: job.company }, keys: job.keywords, bullets: facts(story["pt-BR"].tailored) },
    {
      id: "ifood",
      company: { ...ifood, name: ifood.company },
      keys: ["Kafka", "orientados a eventos", "Go", "PostgreSQL"],
      bullets: facts(
        [
          "Levou a troca de mensagens entre serviços para o Kafka, com 40% menos falhas de sincronização",
          "Construiu serviços orientados a eventos em Go e PostgreSQL para uma plataforma usada por 1.200 clínicas",
          "Levou a cobertura de testes de 41% para 78% e revisou o código do time de backend",
        ],
        ["kafka", "services", "tests"],
      ),
    },
    {
      id: "stripe",
      company: { ...stripe, name: stripe.company },
      keys: ["gRPC", "API", "Go", "cobertura de testes"],
      bullets: facts(
        [
          "Entregou serviços em Go para uma plataforma de agendamento usada por 1.200 clínicas, revisando cada mudança de API em gRPC",
          "Levou a cobertura de testes de 41% para 78% em todo o backend",
          "Reduziu em 40% as falhas de sincronização ao levar as mensagens entre serviços para o Kafka",
        ],
        ["services", "tests", "kafka"],
      ),
    },
  ],
});

// a fifth version, shown only where they all are at once (sections/versions.tsx and the 3D stage's last act)
export const vtex = copy<Version>({
  en: {
    id: "vtex",
    company: { ...vtexJob, name: vtexJob.company },
    keys: ["distributed", "messaging", "tests"],
    bullets: facts([
        "Developed distributed backend services in Go and PostgreSQL for a scheduling platform",
        "Moved inter-service messaging to Kafka, reducing failed syncs by 40%",
        "Wrote tests and reviewed code for the backend team",
      ]),
  },
  "pt-BR": {
    id: "vtex",
    company: { ...vtexJob, name: vtexJob.company },
    keys: ["distribuídos", "mensageria", "testes"],
    bullets: facts([
        "Desenvolveu serviços de backend distribuídos em Go e PostgreSQL para uma plataforma de agendamento",
        "Levou a mensageria entre serviços para o Kafka, reduzindo as falhas de sincronização em 40%",
        "Escreveu testes e revisou código do time de backend",
      ]),
  },
});
