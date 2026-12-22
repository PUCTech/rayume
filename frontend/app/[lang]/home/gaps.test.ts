import { expect, it } from "vitest";
import type { Skill } from "../../../lib/api";
import { gaps } from "./gaps";

const skill = (en: string, over: Partial<Skill> = {}): Skill => ({ public_id: en, names: { en, "pt-BR": en }, kind: "tool", status: "missing", stale: false, hidden: false, jobs: 2, ...over });

it("asks about what several jobs want and the resume doesn't show", () => {
  const tests = skill("Testing", { kind: "practice", names: { en: "Testing", "pt-BR": "Testes de software" } });
  const list = [
    skill("Docker", { jobs: 3 }),
    tests,
    skill("Python", { status: "shown" }),
    skill("Go", { status: "unknown" }),
    skill("Kafka", { hidden: true }),
    skill("Rust", { jobs: 1 }),
    skill("Innovation", { kind: "trait" }),
    skill("Computer Science", { kind: "field" }),
  ];
  expect(gaps(list, "", "en").map((g) => [g.skill, g.jobs])).toEqual([["Docker", 3], ["Testing", 2]]);
  expect(gaps(list, "", "pt-BR").map((g) => g.skill)).toEqual(["Docker", "Testes de software"]);
  // once the experience says it, in either language, it's gone without a new check
  expect(gaps(list, "Shipped with Docker\nEscrevi testes de software", "en")).toEqual([]);
});
