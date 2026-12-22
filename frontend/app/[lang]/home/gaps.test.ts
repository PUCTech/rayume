import { expect, it } from "vitest";
import { gaps } from "./gaps";

it("ranks what several jobs ask for and the experience doesn't show", () => {
  const a = { keywords: ["Docker", "Python", "Kafka"], fit: { met: ["Python"] } };
  const b = { keywords: ["docker", "SQL databases", "Kafka"], fit: { met: ["SQL databases"] } };
  const c = { keywords: ["Docker", "Python", "Go"] }; // never checked
  expect(gaps([a, b, c], "").map((g) => [g.skill, g.jobs.length])).toEqual([["Docker", 3], ["Kafka", 2]]);
  // once the experience says it, it's gone, without a new score
  expect(gaps([a, b, c], "Shipped with Docker").map((g) => g.skill)).toEqual(["Kafka"]);
  // a degree one job's check found isn't missing from the others, and nobody asks about what was never checked
  const old = { keywords: ["Ciência da Computação", "Go"], fit: { met: null } };
  expect(gaps([old, old, { keywords: ["ciência da computação"], fit: { met: ["ciência da computação"] } }], "")).toEqual([]);
  expect(gaps([], "")).toEqual([]);
});
