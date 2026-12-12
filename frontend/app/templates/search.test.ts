import { describe, expect, it } from "vitest";
import type { Template } from "./api";
import { matchesQuery } from "./search";

const t = {
  name: "Deedy CV",
  author: "Debarghya Das",
  source: "Overleaf",
  layout: "Two column",
  color: "Black & white",
  density: "Compact",
  language: "English",
  ats: false,
  abstract: "A one-page resume for software engineers.",
} as Template;

describe("matchesQuery", () => {
  it("matches every word anywhere, in any order, ignoring case", () => {
    expect(matchesQuery(t, "deedy")).toBe(true);
    expect(matchesQuery(t, "two column DEEDY")).toBe(true);
    expect(matchesQuery(t, "debarghya")).toBe(true);
    expect(matchesQuery(t, "software engineers")).toBe(true);
    expect(matchesQuery(t, "  ")).toBe(true);
    expect(matchesQuery(t, "english deedy")).toBe(true);
  });
  it("needs all the words", () => {
    expect(matchesQuery(t, "deedy roomy")).toBe(false);
    expect(matchesQuery(t, "ats")).toBe(false);
    expect(matchesQuery({ ...t, ats: true }, "ats")).toBe(true);
  });
});
