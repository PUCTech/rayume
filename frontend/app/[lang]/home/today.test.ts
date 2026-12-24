import { expect, it } from "vitest";
import type { CalendarEvent } from "../../../lib/api";
import type { Posting } from "../app/data";
import type { Saved } from "../resumes/data";
import { few, todos } from "./today";

const now = new Date("2026-12-24T12:00:00Z");
const job = (id: string, over: Partial<Posting> = {}): Posting => ({ id, title: "Intern", company: id, description: "", keywords: [], missing: [], saved: "2026-12-01", stage: "saved", ...over });
const event = (job: string, starts_at: string) => ({ public_id: `e-${job}`, job_posting_id: job, kind: "interview", day: null, starts_at, minutes: 60 }) as CalendarEvent;
const resume = (job: string) => ({ id: `r-${job}`, title: job, template: "classic", job, updated: "2026-12-20" }) as Saved;
const said = (x: ReturnType<typeof todos>) => x.map((t) => `${t.kind} ${t.j.id}`);

it("puts dates first, then what to send, who to write to and what to tailor", () => {
  const jobs = [job("new", { saved: "2026-12-20" }), job("old"), job("ready"), job("quiet", { applied: "2026-12-10", stage: "applied" }), job("met", { applied: "2026-12-02", stage: "interviewing" }), job("no", { stage: "rejected" })];
  const events = [event("met", "2026-12-26T17:00:00Z"), event("quiet", "2026-12-01T17:00:00Z"), event("gone", "2026-12-26T17:00:00Z")];
  expect(said(todos(jobs, [resume("ready")], events, ["quiet"], now))).toEqual(["event met", "send ready", "follow quiet", "tailor old", "tailor new"]);
});

it("names a job once when it has a date", () => {
  expect(said(todos([job("a")], [], [event("a", "2026-12-26T17:00:00Z")], [], now))).toEqual(["event a"]);
});

it("keeps some of each kind when there are many", () => {
  const jobs = [...Array.from({ length: 9 }, (_, i) => job(`t${i}`)), job("q", { applied: "2026-12-10", stage: "applied" })];
  const all = todos(jobs, [], [], ["q"], now);
  expect(said(few(all, 4))).toEqual(["follow q", "tailor t0", "tailor t1", "tailor t2"]);
  expect(few(all, 50)).toHaveLength(10);
});
