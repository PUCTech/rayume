import { describe, expect, it } from "vitest";
import { diffEdits, editsOf, lit, swap, type Content } from "./state";

const names = { summary: "Summary", headline: "Headline" };
const job = { title: "Backend Intern", organization: "Lumen", start: "2025-02" };
const club = { title: "Chess club", organization: null, start: null, bullets: ["Ran a tournament"] };
const content = (more: Partial<Content> = {}): Content => ({
  profile: { profession: "Developer", summary: "New summary" },
  entries: [{ ...job, bullets: ["Built REST APIs in Go", "Kept as is"] }],
  rewrites: [
    { text: "Built REST APIs in Go", was: ["Did APIs", "Used Go"], why: "REST APIs" },
    { text: "New summary", was: ["Old summary"] },
    { text: "Edited since", was: ["Gone"] },
  ],
  left_out: [{ ...job, bullets: ["Made coffee", "Kept as is"] }, club],
  ...more,
});

describe("editsOf", () => {
  it("lists what is still on the resume with its reason, then what was left out", () => {
    expect(editsOf(content(), names).map((e) => [e.title, e.text, e.was, e.why, !!e.whole])).toEqual([
      ["Summary", "New summary", ["Old summary"], undefined, false],
      ["Backend Intern, Lumen", "Built REST APIs in Go", ["Did APIs", "Used Go"], "REST APIs", false],
      ["Backend Intern, Lumen", null, ["Made coffee"], undefined, false],
      ["Chess club", null, ["Ran a tournament"], undefined, true],
    ]);
  });

  it("says nothing about a resume from before it was recorded", () => {
    expect(editsOf(content({ rewrites: undefined, left_out: undefined }), names)).toEqual([]);
  });
});

describe("swap", () => {
  it("undoes each edit and does it again", () => {
    const now = content();
    for (const edit of editsOf(now, names)) {
      const undone = swap(now, edit, true)!;
      expect(undone).not.toEqual(now);
      expect(swap(undone, edit, false)).toEqual(now);
    }
  });

  it("puts the lines a rewrite joined back where it was", () => {
    const edit = editsOf(content(), names)[1];
    expect(swap(content(), edit, true)!.entries[0].bullets).toEqual(["Did APIs", "Used Go", "Kept as is"]);
  });

  it("touches nothing when the line was edited since, the LaTeX is hand-written, or the entry is full", () => {
    const [, edit, coffee] = editsOf(content(), names);
    expect(swap(content({ entries: [{ ...job, bullets: ["Mine now"] }] }), edit, true)).toBeNull();
    expect(swap(content({ tex: "x" }), edit, true)).toBeNull();
    expect(swap(content({ entries: [{ ...job, bullets: [..."abcdefgh"] }] }), coffee, true)).toBeNull();
  });
});

describe("diffEdits", () => {
  it("pairs each line a change replaced, matching entries by title, organization and start", () => {
    const before = content({ entries: [{ ...job, bullets: ["A", "B"] }, club] });
    const after = content({ profile: { profession: "Developer", summary: null }, entries: [{ ...job, bullets: ["A2", "B", "C"] }] });
    const edits = diffEdits(before, after, names);
    expect(edits.map((e) => [e.title, e.text, e.was])).toEqual([
      ["Summary", null, ["New summary"]],
      ["Backend Intern, Lumen", "A2", ["A"]],
      ["Backend Intern, Lumen", "C", []],
      ["Chess club", null, ["Ran a tournament"]],
    ]);
    expect(edits.reduce((c, e) => swap(c, e, true)!, after)).toEqual(before);
  });
});

it("lights only the words that are new", () => {
  expect(lit("Built REST APIs, in C++", ["built apis in c"])).toEqual([
    { text: "Built", hit: false },
    { text: "REST", hit: true },
    { text: "APIs, in", hit: false },
    { text: "C++", hit: true },
  ]);
  expect(lit("All new", [])).toEqual([{ text: "All new", hit: false }]);
});
