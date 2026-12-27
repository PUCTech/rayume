import { expect, test } from "vitest";
import type { ExperienceData } from "@/lib/experiences";
import { sameProject } from "./same";

const entry = (title: string, raw_text = "", url: string | null = null) => ({ raw_text, data: { title, url } as ExperienceData });
const repo = entry("fila-do-bandejao", "https://github.com/ana/fila-do-bandejao\nA live queue");

test("a project on a CV and on GitHub is one, by name or by address", () => {
  expect(sameProject(entry("Fila do Bandejão: a live queue"), repo)).toBe(true);
  expect(sameProject(entry("Cafeteria app", "", "github.com/ana/Fila-do-Bandejao/"), repo)).toBe(true);
  expect(sameProject(entry("Fila"), repo)).toBe(false);
  expect(sameProject(entry("Cafeteria app", "", "github.com/ana/fila-do-bandejao-2"), repo)).toBe(false);
  expect(sameProject(entry("!"), entry("?"))).toBe(false);
});
