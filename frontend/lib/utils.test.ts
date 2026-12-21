import { expect, it } from "vitest";
import { says } from "./utils";

it("says finds whole words, whatever their case or accents", () => {
  expect(says("Built APIs in Python.", "python")).toBe(true);
  expect(says("Comunicação com o time", "comunicacao")).toBe(true);
  expect(says("JavaScript and C++", "Java")).toBe(false);
  expect(says("JavaScript and C++", "C")).toBe(false);
  expect(says("JavaScript and C++", "C++")).toBe(true);
  expect(says("Node.js, CI/CD", "CI/CD")).toBe(true);
});
