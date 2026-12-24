import { describe, expect, it } from "vitest";
import { diffEdits, editsOf, lit, swap, type Content } from "./edits";

const names = { summary: "Summary", headline: "Headline" };
const job = { title: "Backend Intern", organization: "Lumen", start: "2025-02" };
const club = { title: "Chess club", organization: null, start: null, bullets: ["Ran a tournament"] };
const content = (more: Partial<Content> = {}): Content => ({
  profile: { profession: "Developer", summary: "New summary" },
  entries: [{ ...job, bullets: ["Built REST APIs in Go", "Kept as is"] }],
  rewrites: [
    { now: ["Built REST APIs in Go"], was: ["Did APIs", "Used Go"], why: "REST APIs" },
    { now: ["New summary"], was: ["Old summary"] },
    { now: ["Edited since"], was: ["Gone"] },
  ],
  left_out: [{ ...job, bullets: ["Made coffee"] }, club],
  ...more,
});

describe("editsOf", () => {
  it("lists what is still on the resume with its reason, then what was left out", () => {
    expect(editsOf(content(), names).map((e) => [e.title, e.now, e.was, e.why, !!e.whole])).toEqual([
      ["Summary", ["New summary"], ["Old summary"], undefined, false],
      ["Backend Intern, Lumen", ["Built REST APIs in Go"], ["Did APIs", "Used Go"], "REST APIs", false],
      ["Backend Intern, Lumen", [], ["Made coffee"], undefined, false],
      ["Chess club", [], ["Ran a tournament"], undefined, true],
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
      // it stays in the list, to be done again
      const listed = editsOf(undone, names).find((e) => e.title === edit.title && e.was.join() === edit.was.join())!;
      expect([listed.undone, swap(undone, listed, false)]).toEqual([true, now]);
    }
  });

  it("puts an entry back among its kind, newest first", () => {
    const at = (title: string, start: string, end: string | null) => ({ type: "professional", title, organization: null, start, end, bullets: [title] });
    const [now, old, back] = [at("Now", "2025-01", null), at("Old", "2020-01", "2021-01"), at("Back", "2022-01", "2023-01")];
    const c = { ...content(), entries: [now, old, { ...at("School", "2019-01", "2023-12"), type: "education" }], rewrites: [], left_out: [back] };
    expect(swap(c, editsOf(c, names)[0], true)!.entries.map((e) => e.title)).toEqual(["Now", "Back", "Old", "School"]);
  });

  it("puts the lines a rewrite joined back where it was", () => {
    const edit = editsOf(content(), names)[1];
    expect(swap(content(), edit, true)!.entries[0].bullets).toEqual(["Did APIs", "Used Go", "Kept as is"]);
  });

  it("moves both halves of a split line together, and not when one was edited", () => {
    const split = (bullets: string[], out: string[] = []) => content({ entries: [{ ...job, bullets }], rewrites: [{ now: ["One", "Two"], was: ["One and two"] }], left_out: out.length ? [{ ...job, bullets: out }] : [] });
    const [edit] = editsOf(split(["One", "Two", "Last"]), names);
    const undone = swap(split(["One", "Two", "Last"]), edit, true)!;
    expect(undone.entries[0].bullets).toEqual(["One and two", "Last"]);
    expect(swap(undone, edit, false)!.entries[0].bullets).toEqual(["One", "Two", "Last"]);
    expect(editsOf(split(["One", "Mine now"]), names)).toEqual([]);
    expect(editsOf(split(["One"], ["Two"]), names)[0].now).toEqual(["One"]);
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
    expect(edits.map((e) => [e.title, e.now, e.was])).toEqual([
      ["Summary", [], ["New summary"]],
      ["Backend Intern, Lumen", ["A2"], ["A"]],
      ["Backend Intern, Lumen", ["C"], []],
      ["Chess club", [], ["Ran a tournament"]],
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
