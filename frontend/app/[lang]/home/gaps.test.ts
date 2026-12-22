import { expect, it } from "vitest";
import { gaps } from "./gaps";

it("ranks what several jobs ask for and the experience doesn't show", () => {
  const a = { keywords: ["Docker", "Python", "Kafka"], fit: { met: ["Python"] } };
  const b = { keywords: ["docker", "SQL databases", "Kafka"], fit: { met: ["SQL databases"] } };
  const c = { keywords: ["Docker", "Go"] };
  expect(gaps([a, b, c], "").map((g) => [g.skill, g.jobs.length])).toEqual([["Docker", 3], ["Kafka", 2]]);
  // once the experience says it, it's gone, without a new score
  expect(gaps([a, b, c], "Shipped with Docker").map((g) => g.skill)).toEqual(["Kafka"]);
  expect(gaps([], "")).toEqual([]);
});
