import { expect, it } from "vitest";
import type { ResumeContent, ResumeEntry } from "@/lib/api";
import { diff, type Line } from "./diff";

const entry = (title: string, bullets: string[], hard_skills: string[] = []): ResumeEntry => ({ type: "professional", title, organization: "Lumen", start: "2025-02", end: null, location: null, bullets, hard_skills, soft_skills: [] });
const resume = (entries: ResumeEntry[], summary: string | null = null): ResumeContent => ({ profile: { name: "Lucas", profession: null, summary, email: "l@example.com", phone: null, address: null, links: [] }, entries });
const show = (l: Line) => `${{ same: " ", add: "+", del: "-" }[l.kind]}${l.words.map((w) => (w.hit ? `[${w.text}]` : w.text)).join(" ")}`;

it("pairs a rewritten bullet with the master's, lights the words that changed, and keeps a dropped one in its place", () => {
  const [p] = diff(resume([entry("Engineer", ["Built services in Go", "Wrote tests for the team", "Moved messaging to Kafka"])]), resume([entry("Engineer", ["Built backend services in Go.", "Moved messaging to <b>Kafka</b>", "Led a guild"])]));
  expect(p.lines.map(show)).toEqual(["-Built services in Go", "+Built [backend] services in Go.", "-Wrote tests for the team", " Moved messaging to Kafka", "+Led a guild"]);
  expect([p.adds, p.dels, p.state]).toEqual([2, 2, "kept"]);
  expect(p.lines.map((l) => [l.old, l.now])).toEqual([[1, undefined], [undefined, 1], [2, undefined], [3, 2], [undefined, 3]]);
});

it("shows an entry left out, one added, and a title edited in place", () => {
  const master = resume([entry("Engineer", ["Built services"]), { ...entry("Intern", ["Fixed bugs"]), start: "2024-01" }]);
  const parts = diff(master, resume([entry("Senior Engineer", ["Built services"]), { ...entry("Tutor", ["Taught Go"]), organization: "PUC", start: "2023-01" }]));
  expect(parts.map((p) => [p.title, p.state])).toEqual([["Senior Engineer", "kept"], ["Tutor", "added"], ["Intern", "left"]]);
  expect(parts[0].lines.map(show)).toEqual(["-Engineer, Lumen", "+[Senior] Engineer, Lumen", " Built services"]);
});

it("compares the summary and the skills, whatever their case or groups", () => {
  const parts = diff(resume([entry("Engineer", [], ["Go", "PostgreSQL", "Kafka"])]), { ...resume([entry("Engineer", [])], "Backend developer"), skills: [{ label: "Languages", items: ["go", "Rust"] }, { label: "Data", items: ["PostgreSQL"] }] });
  expect(parts.find((p) => p.id === "summary")?.lines.map(show)).toEqual(["+Backend developer"]);
  expect(parts.find((p) => p.id === "skills")?.lines.map(show)).toEqual([" go, PostgreSQL", "-Kafka", "+Rust"]);
});

it("says nothing changed when nothing did", () => {
  const c = resume([entry("Engineer", ["Built services"], ["Go"])], "Hi");
  expect(diff(c, c).every((p) => !p.adds && !p.dels)).toBe(true);
});
