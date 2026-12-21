import { describe, expect, it } from "vitest";
import type { Experience } from "@/lib/experiences";
import { asks, withAnswers } from "./ask";

const entry = (type: Experience["type"], data: Partial<Experience["data"]>, raw_text = ""): Experience =>
  ({
    public_id: type + (data.title ?? ""),
    type,
    raw_text,
    data: { title: "T", organization: null, start: null, end: null, location: null, bullets: [], hard_skills: [], soft_skills: [], ...data },
  }) as Experience;

describe("asks", () => {
  it("asks only for what each entry is missing", () => {
    const got = asks([
      entry("professional", { title: "Intern", start: "2025-03", bullets: ["Built a service, 2 million rows a day"] }),
      entry("professional", { title: "Dev", start: "2024", bullets: ["Built the API"] }),
      entry("education", { title: "B.Sc." }),
      entry("project", { title: "App", start: "2023" }),
    ]).map((a) => `${a.entry.data.title}:${a.gap}`);
    expect(got).toEqual(["Dev:number", "B.Sc.:when", "App:what"]);
  });

  it("stops at eight", () => {
    expect(asks(Array.from({ length: 10 }, (_, i) => entry("professional", { title: `J${i}` })))).toHaveLength(8);
  });
});

describe("withAnswers", () => {
  it("adds the answers under the entry's lines, or its title when it has none", () => {
    expect(withAnswers(entry("professional", {}, "Intern, Acme"), ["When: 2024"], 5000)).toBe("Intern, Acme\n\nWhen: 2024");
    expect(withAnswers(entry("professional", { title: "Intern", organization: "Acme" }), ["When: 2024"], 5000)).toBe("Intern, Acme\n\nWhen: 2024");
  });

  it("cuts the old text, never the answers, to fit", () => {
    expect(withAnswers(entry("professional", {}, "x".repeat(50)), ["When: 2024"], 20)).toBe("xxxxxxxx\n\nWhen: 2024");
  });
});

describe("a figure in a bullet", () => {
  it.each([
    ["Built an archive on S3 and OAuth2", true],
    ["Wrote prompts for GPT-4 and S30 sensors", true],
    ["Served 3 clinics", false],
    ["Cut load time by 40%", false],
    ["Handled 80,000 daily requests", false],
  ])("%s asks for a number: %s", (bullet, asked) => {
    const entry = { public_id: "x", type: "project", raw_text: "", data: { title: "App", organization: "", start: "2024", end: "2024", bullets: [bullet] } } as unknown as Experience;
    expect(asks([entry]).some((a) => a.gap === "number")).toBe(asked);
  });
});

it("doesn't ask when a certification was earned", () => {
  expect(asks([entry("certification", { title: "Security+", start: null, bullets: [] })])).toEqual([]);
});
