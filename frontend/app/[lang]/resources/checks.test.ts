import { expect, test, vi } from "vitest";
import { guides } from "./articles";
import { checks } from "./checks";

vi.mock("./parts", () => {
  const part = () => null;
  return { Checklist: () => null, Cite: part, DoDont: part, Example: part, Note: part, Steps: part, Takeaways: part };
});

test("every guide has a checklist, the same one in both languages", () => {
  guides.en.forEach((g, i) => {
    expect(checks(g).length, g.slug).toBeGreaterThan(0);
    expect(checks(guides["pt-BR"][i]), g.slug).toEqual(checks(g));
  });
});
