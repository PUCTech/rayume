import { describe, expect, it } from "vitest";
import { diffResume } from "./state";

const job = { title: "Backend Intern", organization: "Lumen", start: "2025-02" };

describe("diffResume", () => {
  it("puts each replaced bullet right before what replaced it, per entry", () => {
    const before = { summary: "Old summary", entries: [{ ...job, bullets: ["Built APIs", "Wrote tests", "Kept as is"] }] };
    const after = { summary: "New summary", entries: [{ ...job, bullets: ["Built FastAPI services", "Kept as is", "Wrote pytest suites", "Shipped with Docker"] }] };
    expect(diffResume(before, after)).toEqual([
      { title: "Summary", lines: [{ kind: "removed", text: "Old summary" }, { kind: "added", text: "New summary" }] },
      {
        title: "Backend Intern, Lumen",
        lines: [
          { kind: "removed", text: "Built APIs" },
          { kind: "added", text: "Built FastAPI services" },
          { kind: "removed", text: "Wrote tests" },
          { kind: "added", text: "Wrote pytest suites" },
          { kind: "added", text: "Shipped with Docker" },
        ],
      },
    ]);
  });

  it("lists nothing for unchanged entries, or entries on one side only", () => {
    const kept = { ...job, bullets: ["Same"] };
    const other = { title: "Volunteer", organization: null, start: null, bullets: ["Only in the master"] };
    expect(diffResume({ summary: "S", entries: [kept, other] }, { summary: "S", entries: [kept] })).toEqual([]);
  });

  it("matches entries by title, organization and start, not by position", () => {
    const a = { ...job, bullets: ["A"] };
    const b = { title: "Mapari", organization: "Mapari", start: "2024-01", bullets: ["B"] };
    expect(diffResume({ entries: [a, b] }, { entries: [b, { ...a, bullets: ["A2"] }] })).toEqual([
      { title: "Backend Intern, Lumen", lines: [{ kind: "removed", text: "A" }, { kind: "added", text: "A2" }] },
    ]);
  });
});
