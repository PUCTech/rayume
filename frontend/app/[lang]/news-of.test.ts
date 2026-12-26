import { expect, it } from "vitest";
import type { CalendarEvent } from "../../lib/api";
import type { Posting } from "./app/data";
import { isNew, newsOf } from "./news-of";

const now = new Date("2026-12-24T12:00:00");
const job = (id: string, over: Partial<Posting> = {}): Posting => ({ id, title: "Intern", company: id, description: "", keywords: [], missing: [], saved: "2026-12-01T10:00:00Z", stage: "applied", ...over });
const event = (job: string, kind: CalendarEvent["kind"], day: string, over: Partial<CalendarEvent> = {}) =>
  ({ public_id: `${kind}-${job}`, job_posting_id: job, kind, day, starts_at: null, created_at: "2026-12-02T10:00:00Z", ...over }) as CalendarEvent;

it("shows interviews the day before, other dates on the day, and the jobs the API calls quiet", () => {
  const jobs = [job("a"), job("b"), job("quiet", { applied: "2026-12-16" }), job("fine", { applied: "2026-12-20" })];
  const events = [
    event("a", "interview", "", { day: null, starts_at: new Date("2026-12-25T14:00:00").toISOString() }),
    event("b", "interview", "2026-12-24"),
    event("a", "deadline", "2026-12-24"),
    event("b", "deadline", "2026-12-25"),
    event("deleted", "deadline", "2026-12-24"),
  ];
  expect(newsOf(jobs, { events, follow_ups: ["quiet", "deleted"] }, now).map((n) => n.id)).toEqual(["interview-a", "deadline-a", "quiet"]);
});

it("is new until the bell was opened after it came up", () => {
  const [quiet] = newsOf([job("q", { applied: "2026-12-16" })], { events: [], follow_ups: ["q"] }, now);
  expect(quiet.at).toBe(Date.parse("2026-12-23"));
  expect(isNew(quiet, null)).toBe(true);
  expect(isNew(quiet, "2026-12-22T10:00:00Z")).toBe(true);
  expect(isNew(quiet, "2026-12-23T10:00:00Z")).toBe(false);
  // a date added today for today is new, even if the bell was opened this morning
  const [added] = newsOf([job("a")], { events: [event("a", "deadline", "2026-12-24", { created_at: new Date("2026-12-24T11:00:00").toISOString() })], follow_ups: [] }, now);
  expect(isNew(added, new Date("2026-12-24T09:00:00").toISOString())).toBe(true);
});
