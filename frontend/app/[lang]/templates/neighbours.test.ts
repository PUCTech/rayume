import { expect, test } from "vitest";
import type { Template } from "./api";
import { neighbours } from "./neighbours";

const t = (slug: string, layout: string, color = "Color") => ({ slug, name: slug, language: "English", layout, color, density: "Compact" }) as Template;
const fills = (slug: string) => slug.startsWith("f");
const all = [...Array.from({ length: 6 }, (_, i) => t(`f${i}`, i % 2 ? "One column" : "Two column")), ...Array.from({ length: 30 }, (_, i) => t(`o${i}`, i % 3 ? "One column" : "Two column", i % 2 ? "Color" : "Black & white"))];

test("every template can be reached by links from the ones the gallery lists", () => {
  const seen = new Set(all.filter((x) => fills(x.slug)).map((x) => x.slug));
  for (const slug of seen) for (const x of neighbours(all, slug, fills).others) seen.add(x.slug);
  expect(seen.size).toBe(all.length);
});

test("it never offers the template itself, and the ones Rayume fills come closest in shape first", () => {
  for (const { slug } of all) {
    const { fillable, others } = neighbours(all, slug, fills);
    expect([...fillable, ...others].map((x) => x.slug)).not.toContain(slug);
    expect(others).toHaveLength(4);
  }
  expect(neighbours(all, "o0", fills, 3).fillable.map((x) => x.layout)).toEqual(["Two column", "Two column", "Two column"]);
});

test("an unknown slug still gets its links, once each", () => {
  const { fillable, others } = neighbours(all, "nope", fills);
  expect(new Set([...fillable, ...others].map((x) => x.slug)).size).toBe(8);
});
