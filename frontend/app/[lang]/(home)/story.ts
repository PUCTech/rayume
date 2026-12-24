// The one record the landing follows (docs/design/SYSTEM.md, Continuity): Lucas Mendes and a Nubank job. Every
// section shows him in a new state with these same facts, so the page reads as one story. Never add outcomes,
// testimonials or metrics that aren't here.
import { copy } from "@/lib/i18n";

export const person = { name: "Lucas Mendes", email: "lucas@lucasmendes.dev", github: "github.com/lucasm", school: "PUC-SP" };
export const job = { company: "Nubank", logo: "/logos/nubank.svg", brand: "#820ad1", fit: 82, keywords: ["Go", "PostgreSQL", "Kafka", "gRPC"] };
// other postings his Master Resume is tailored to (logos in public/logos)
export const otherJobs = [
  { company: "iFood", logo: "/logos/ifood.svg", brand: "#ea1d2c", fit: 76 },
  { company: "Stripe", logo: "/logos/stripe.svg", brand: "#635bff", fit: 71 },
  { company: "VTEX", logo: "/logos/vtex.svg", brand: "#f71963", fit: 64 },
];

export const story = copy({
  en: {
    role: "Backend Engineer",
    where: "São Paulo, hybrid",
    degree: "B.Sc. in Computer Science, PUC-SP",
    employer: "Lumen Labs, Junior Full Stack Engineer",
    // what he typed, then what Rayume made of it with the numbers it asked for (sections/notes.tsx), then the Nubank wording of the same fact
    notes: [
      "worked on the backend of a scheduling app, go + postgres",
      "moved our service messages to kafka, way fewer failed syncs",
      "wrote tests, reviewed PRs",
    ],
    master: [
      "Built backend services in Go and PostgreSQL for a scheduling platform used by 1,200 clinics",
      "Moved service messaging to Kafka, cutting failed syncs by 40%",
      "Wrote tests, taking coverage from 41% to 78%, and reviewed every gRPC change",
    ],
    tailored: [
      "Shipped Go and PostgreSQL services for a scheduling platform used by 1,200 clinics",
      "Moved service messaging to Kafka, cutting failed syncs by 40%",
      "Raised test coverage from 41% to 78% and reviewed every gRPC change",
    ],
    match: { before: 54, after: 92 },
  },
  "pt-BR": {
    role: "Engenheiro de Backend",
    where: "São Paulo, híbrido",
    degree: "Bacharelado em Ciência da Computação, PUC-SP",
    employer: "Lumen Labs, Engenheiro Full Stack Júnior",
    notes: [
      "trabalhei no backend de um app de agendamento, go + postgres",
      "passei as mensagens dos serviços pro kafka, bem menos falha de sync",
      "escrevi testes, revisei PRs",
    ],
    master: [
      "Construí serviços de backend em Go e PostgreSQL para uma plataforma de agendamento usada por 1.200 clínicas",
      "Levei a troca de mensagens entre serviços para o Kafka, com 40% menos falhas de sincronização",
      "Escrevi testes, levando a cobertura de 41% para 78%, e revisei cada mudança em gRPC",
    ],
    tailored: [
      "Entreguei serviços em Go e PostgreSQL para uma plataforma de agendamento usada por 1.200 clínicas",
      "Levei a troca de mensagens entre serviços para o Kafka, com 40% menos falhas de sincronização",
      "Levei a cobertura de testes de 41% para 78% e revisei cada mudança em gRPC",
    ],
    match: { before: 54, after: 92 },
  },
});
